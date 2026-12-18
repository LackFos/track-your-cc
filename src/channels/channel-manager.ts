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
    this.provider.command('ping', this.pingCommand.bind(this));
    this.provider.command('current', this.currentCommand.bind(this));
    this.provider.command('total', this.totalCommand.bind(this));
    this.provider.command('import', this.importCommand.bind(this));

    this.provider.run();
  }

  sendMessage(message: string): Promise<void> {
    return this.provider.sendMessage(message);
  }

  // ==========================================
  // COMMANDS
  // ==========================================

  private pingCommand(): Promise<void> {
    return this.sendMessage('Pong!');
  }

  private async currentCommand(): Promise<void> {
    const billingCycleClosingDate = Env.instance.billingCycleClosingDate;

    const startOfCurrentMonth = DateTime.now().minus({ months: 1 }).set({ day: billingCycleClosingDate }).toJSDate();

    const totalInCents = await this.transactionService.getTotalSpent(startOfCurrentMonth);
    const formattedTotal = currency(totalInCents);

    return this.sendMessage(`Total spent: ${formattedTotal}`);
  }

  private async totalCommand(): Promise<void> {
    const totalInCents = await this.transactionService.getTotalSpent();
    const formattedTotal = currency(totalInCents);

    return this.sendMessage(`Total spent: ${formattedTotal}`);
  }

  private async importCommand(): Promise<void> {
    await this.sendMessage('Importing from email...');

    const importer = new TransactionImporter(this.googleApi);
    const insertedTransactions = await importer.import();

    return this.sendMessage(`Import completed. ${insertedTransactions.length} transactions inserted.`);
  }
}
