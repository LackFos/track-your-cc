import type { ChannelProvider } from '@/channels/channel-provider';
import { TelegramChannelProvider } from '@/channels/telegram-channel-provider';
import { database } from '@/connect-to-database';
import { transactionTable } from '@/db/schema';
import { extractAmount, recursiveDecode } from '@/libs/utils';
import { GoogleApiService } from '@/services/google-api-service';
import { TransactionService } from '@/services/transaction-service';
import { LibsqlError } from '@libsql/client';
import { DrizzleQueryError } from 'drizzle-orm';
import { DateTime } from 'luxon';
import { ulid } from 'ulid';

export class ChannelManager {
  // ==========================================
  // INIT
  // ==========================================

  private readonly provider: ChannelProvider;

  constructor(
    private readonly driver: string,
    private readonly googleApi: GoogleApiService,
    private readonly transactionService: TransactionService,
  ) {
    this.provider = this.resolve(this.driver);
  }

  private resolve(driver: string): ChannelProvider {
    switch (driver) {
      case 'telegram':
        return new TelegramChannelProvider();
      default:
        throw new Error(`Unsupported channel driver: ${driver}`);
    }
  }

  // ==========================================
  // METHODS
  // ==========================================

  start(): void {
    this.provider.command('start', (ctx) => this.startCommand(ctx));
    this.provider.command('current', (ctx) => this.currentCommand(ctx));
    this.provider.command('total', (ctx) => this.totalCommand(ctx));
    this.provider.command('import', (ctx) => this.importCommand(ctx));

    this.provider.run();
  }

  // ==========================================
  // COMMANDS
  // ==========================================

  private async startCommand(ctx: any): Promise<void> {
    await ctx.reply('Hello!');
  }

  private async currentCommand(ctx: any): Promise<void> {
    const startOfCurrentMonth = DateTime.now().startOf('month');
    const totalInCents = await this.transactionService.getTotalSpent(startOfCurrentMonth.toISO());

    const formatter = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const formattedTotal = formatter.format(totalInCents / 100);

    await ctx.reply(`Total spent: ${formattedTotal}`);
  }

  private async totalCommand(ctx: any): Promise<void> {
    const totalInCents = await this.transactionService.getTotalSpent();

    const formatter = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    const formattedTotal = formatter.format(totalInCents / 100);

    await ctx.reply(`Total spent: ${formattedTotal}`);
  }

  private async importCommand(ctx: any): Promise<void> {
    await ctx.reply('Importing from email...');

    const threads = await this.googleApi.getAllMessage({
      params: {
        q: '(from:bca@bca.co.id "BCA KKI") OR (from:kartukreditbca@bca.co.id subject:"Credit Card Transaction Notification") ',
      },
    });

    const decoded = await Promise.all(
      threads.messages.map(async (message) => {
        const body = await this.googleApi.getMessage(message.threadId);
        const decoded = recursiveDecode(body.payload);
        return { id: message.id, body: decoded };
      }),
    );

    for (const message of decoded) {
      const amount = extractAmount(message.body);

      try {
        await database
          .insert(transactionTable)
          .values({
            id: ulid(),
            threadId: message.id,
            amount,
            date: new Date().toISOString(),
          })
          .run();
      } catch (error) {
        if (error instanceof DrizzleQueryError) {
          if (error.cause instanceof LibsqlError) {
            if (error.cause.extendedCode === 'SQLITE_CONSTRAINT_UNIQUE') {
              await ctx.reply(`[SKIPPED] Duplicate entry for threadId: ${message.id}`);
            }
          }
        }
      }
    }

    await ctx.reply('Import completed.');
  }
}
