import type { Transaction } from '@/db/schema/transactions';
import { Env } from '@/env';
import { TransactionImporter } from '@/libs/importer/transaction-importer';
import { type Message, PubSub } from '@google-cloud/pubsub';
import type { Credentials } from 'google-auth-library';
import { google } from 'googleapis';
import { DateTime } from 'luxon';

type EmailReceivedOptions = {
  onEmailReceived?: (message: Message) => void;
  onTransactionReceived?: (transactions: Transaction[]) => void;
};

export class GoogleApiService {
  // ==========================================
  // INIT
  // ==========================================

  private static _client = new google.auth.OAuth2(
    Env.instance.googleApiClientId,
    Env.instance.googleApiClientSecret,
    'http://localhost:3000/oauth',
  );

  #instace = GoogleApiService._client;

  // ==========================================
  // METHODS
  // ==========================================

  generateAuthUrl() {
    return this.#instace.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: ['https://www.googleapis.com/auth/gmail.readonly'],
    });
  }

  exchangeAuthToken(authToken: string) {
    return this.#instace.getToken(authToken);
  }

  setCredentials(credential: Credentials) {
    this.#instace.setCredentials(credential);
  }

  // ==========================================
  // EVENTS
  // ==========================================

  async gmailListener({ onEmailReceived, onTransactionReceived }: EmailReceivedOptions = {}) {
    const projectId = Env.instance.googleCloudProjectId;
    const gmail = google.gmail({ version: 'v1', auth: GoogleApiService._client });

    await gmail.users.watch({
      userId: 'me',
      requestBody: {
        topicName: `projects/${projectId}/topics/gmail-received-event`,
      },
    });

    const pubSub = new PubSub({ projectId });
    const subscription = pubSub.subscription('gmail-received-event-sub');

    subscription.on('message', async (message) => {
      console.log(`[Pub/Sub] Received message: ${message.id}`);
      onEmailReceived?.(message);

      try {
        const importer = new TransactionImporter(this);
        const transactions = await importer.import(DateTime.now());

        if (transactions.length >= 0) {
          console.log(`[Pub/Sub] Received ${transactions.length} transactions`);
          onTransactionReceived?.(transactions);
        }
      } catch (error) {
        console.log(`[Pub/Sub] Error processing message: ${error}`);
      }

      message.ack();
    });

    subscription.on('error', (error) => {
      console.error(`[Pub/Sub] Received error: ${error}`);
    });
  }

  async getAllMessage(options: Record<string, unknown>) {
    const gmail = google.gmail({ version: 'v1', auth: GoogleApiService._client });

    const response = await gmail.users.messages.list({
      userId: 'me',
      ...options,
    });

    return response.data;
  }

  async getMessage(threadId: string) {
    const gmail = google.gmail({ version: 'v1', auth: GoogleApiService._client });

    const response = await gmail.users.messages.get({
      userId: 'me',
      id: threadId,
    });

    return response.data;
  }
}
