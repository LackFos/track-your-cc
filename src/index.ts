import { ChannelManager } from '@/channels/channel-manager';
import { GoogleApiService } from '@/services/google-api-service';
import { TransactionService } from '@/services/transaction-service';

class App {
  static readonly instance = new App();

  private constructor(
    private readonly googleApiService = new GoogleApiService(),
    private readonly transactionService = new TransactionService(),
    private readonly channelManager = new ChannelManager('telegram', googleApiService, transactionService),
  ) {
    this.channelManager.start();
  }
}
