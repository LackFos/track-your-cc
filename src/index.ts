import { ChannelManager } from '@/channels/channel-manager';
import { GoogleApiService } from '@/services/google-api-service';
import { TransactionService } from '@/services/transaction-service';
import { eq } from 'drizzle-orm';
import { ulid } from 'ulid';
import { database } from './connect-to-database';
import { settings } from './db/schema/settings';

class App {
  static readonly instance = new App();

  private constructor(
    private readonly googleApiService = new GoogleApiService(),
    private readonly transactionService = new TransactionService(),
    private readonly channelManager = new ChannelManager('telegram', googleApiService, transactionService),
  ) {
    this.ensureRefreshTokenExists();
    this.startWebServer();
    this.channelManager.start();
  }

  private async ensureRefreshTokenExists() {
    const setting = await database.select().from(settings).where(eq(settings.key, 'refresh_token')).get();

    if (!setting) {
      const authUrl = this.googleApiService.generateAuthUrl();

      console.log(
        `\n👋 Hi, this app need access to read your Gmail messages to function properly, please follow the link to authorize:\n\n[Link]: ${authUrl}`,
      );

      return;
    }

    this.googleApiService.setCredentials({
      refresh_token: setting.value,
    });
  }

  private async startWebServer() {
    Bun.serve({
      routes: {
        '/oauth': async (req) => {
          const url = new URL(req.url);

          const authorizationCode = url.searchParams.get('code');
          if (authorizationCode === null) return new Response('Missing authorization code parameter', { status: 400 });

          const { tokens } = await this.googleApiService.exchangeAuthToken(authorizationCode);

          if (!tokens.access_token || !tokens.refresh_token) {
            console.error('[UNEXPECTED_ERROR] Missing access_token or refresh_token in the response from Google API');

            return new Response('Missing access_token or refresh_token', {
              status: 401,
            });
          }

          this.googleApiService.setCredentials(tokens);

          await database
            .insert(settings)
            .values({
              id: ulid(),
              key: 'refresh_token',
              value: tokens.refresh_token,
            })
            .onConflictDoUpdate({
              target: settings.key,
              set: {
                value: tokens.refresh_token,
              },
            })
            .run();

          return new Response('Your authorization code has been saved successfully. You can close this window now.');
        },
      },
    });
  }
}
