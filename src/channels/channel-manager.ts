import type { ChannelProvider } from '@/channels/channel-provider';
import { TelegramChannelProvider } from '@/channels/telegram-channel-provider';
import { Env } from '@/env';
import { currency } from '@/libs/formatter';
import { TransactionImporter } from '@/libs/importer/transaction-importer';
import type { GoogleApiService } from '@/services/google-api-service';
import type { TransactionService } from '@/services/transaction-service';
import { DateTime } from 'luxon';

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
    this.provider.command('ping', (ctx) => this.pingCommand(ctx));
    this.provider.command('current', (ctx) => this.currentCommand(ctx));
    this.provider.command('total', (ctx) => this.totalCommand(ctx));
    this.provider.command('import', (ctx) => this.importCommand(ctx));

    this.provider.run();
  }

  sendMessage(message: string): void {
    this.provider.sendMessage(message);
  }

  // ==========================================
  // COMMANDS
  // ==========================================

  private async pingCommand(ctx: any): Promise<void> {
    await ctx.reply('Pong!');
  }

  private async currentCommand(ctx: any): Promise<void> {
    const billingCycleClosingDate = Env.instance.billingCycleClosingDate;

    const startOfCurrentMonth = DateTime.now().minus({ months: 1 }).set({ day: billingCycleClosingDate }).toJSDate();

    const totalInCents = await this.transactionService.getTotalSpent(startOfCurrentMonth);
    const formattedTotal = currency(totalInCents);

    await ctx.reply(`Total spent: ${formattedTotal}`);
  }

  private async totalCommand(ctx: any): Promise<void> {
    const totalInCents = await this.transactionService.getTotalSpent();
    const formattedTotal = currency(totalInCents);

    await ctx.reply(`Total spent: ${formattedTotal}`);
  }

  private async importCommand(ctx: any): Promise<void> {
    await ctx.reply('Importing from email...');

    const importer = new TransactionImporter(this.googleApi);
    const insertedTransactions = await importer.import();

    await ctx.reply(`Import completed. ${insertedTransactions.length} transactions inserted.`);
  }
}
