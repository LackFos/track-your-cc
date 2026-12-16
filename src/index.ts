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
    // TODO: check all enviroment when app started, converted to a type safe class in memory
    ensureRefreshTokenExists();
    this.channelManager.start();
  }
}

async function ensureRefreshTokenExists() {
  const refreshToken = await database.select().from(settings).where(eq(settings.key, 'refresh_token')).get();

  if (!refreshToken) {
    if (!process.env.GOOGLE_API_CLIENT_ID) {
      throw new Error('Missing GOOGLE_API_CLIENT_ID environment variable.');
    }

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_API_CLIENT_ID,
      redirect_uri: new URL('/oauth', server.url).href,
      response_type: 'code',
      scope: 'https://www.googleapis.com/auth/gmail.readonly',
      access_type: 'offline',
      prompt: 'consent',
    });

    const consentScreenUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    consentScreenUrl.search = params.toString();

    console.log(
      `\n👋 Hi, this app need access to read your Gmail messages to function properly, please follow the link to authorize:\n\n[Link]: ${consentScreenUrl.href}`,
    );
  }
}

const server = Bun.serve({
  routes: {
    '/': (req) => {
      return new Response('Hello World');
    },
    '/oauth': async (req) => {
      const url = new URL(req.url);

      const authorizationCode = url.searchParams.get('code');
      if (authorizationCode === null) return new Response('Missing authorization code parameter', { status: 400 });

      const response = await new GoogleApiService().exchangeAuthToken(authorizationCode);

      // TODO: hash before saving to database
      database
        .insert(settings)
        .values({
          id: ulid(),
          key: 'refresh_token',
          value: response.access_token,
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: response.access_token,
          },
        })
        .run();

      return new Response('Your authorization code has been saved successfully. You can close this window now.');
    },
  },
});
