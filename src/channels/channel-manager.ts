import type { ChannelProvider } from '@/channels/channel-provider';
import { TelegramChannelProvider } from '@/channels/telegram-channel-provider';
import { database } from '@/connect-to-database';
import { transactions } from '@/db/schema/transactions';
import { Env } from '@/env';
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
    this.provider.command('current', (ctx) => this.currentCommand(ctx));
    this.provider.command('total', (ctx) => this.totalCommand(ctx));
    this.provider.command('import', (ctx) => this.importCommand(ctx));

    this.provider.run();
  }

  // ==========================================
  // COMMANDS
  // ==========================================

  private async currentCommand(ctx: any): Promise<void> {
    const billingCycleClosingDate = Env.instance.billingCycleClosingDate;

    const startOfCurrentMonth = DateTime.now().minus({ months: 1 }).set({ day: billingCycleClosingDate }).toJSDate();
    const totalInCents = await this.transactionService.getTotalSpent(startOfCurrentMonth);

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

    const { messages } = await this.googleApi.getAllMessage({
      q: '(from:bca@bca.co.id "BCA KKI") OR (from:kartukreditbca@bca.co.id subject:"Credit Card Transaction Notification") ',
    });

    if (!messages || messages.length === 0) {
      await ctx.reply('No credit card transactions found');
      return;
    }

    const decoded = await Promise.all(
      messages.map(async ({ id }) => {
        if (!id) {
          throw new Error('Message ID is missing in the response from Google API');
        }

        const message = await this.googleApi.getMessage(id);

        if (!message.payload) {
          throw new Error(`Message payload is missing for message ID: ${id}`);
        }

        const decoded = recursiveDecode(message.payload);
        return { id, body: decoded, received_at: new Date(Number(message.internalDate)) };
      }),
    );

    for (const message of decoded) {
      const amount = extractAmount(message.body);

      if (amount === null) throw new Error(`Failed to extract amount from message: ${message.body}`);

      try {
        await database
          .insert(transactions)
          .values({
            id: ulid(),
            messageId: message.id,
            amount,
            received_at: message.received_at,
          })
          .run();
      } catch (error) {
        if (error instanceof DrizzleQueryError) {
          if (error.cause instanceof LibsqlError) {
            if (error.cause.extendedCode === 'SQLITE_CONSTRAINT_UNIQUE') {
              await ctx.reply(`[SKIPPED] Duplicate entry for messageId: ${message.id}`);
            }
          }
        }
      }
    }

    await ctx.reply('Import completed.');
  }
}

// TODO:
// 1. Get email send at and insert it [DONE]
// 2. Find out how to connect google api longer [DONE]
// 3. Implement pub sub
