import { Env } from '@/env';
import type { Credentials } from 'google-auth-library';
import { google } from 'googleapis';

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
