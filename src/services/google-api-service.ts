import { database } from '@/connect-to-database';
import { settings } from '@/db/schema/settings';
import axios, { AxiosError, type AxiosResponse } from 'axios';
import { eq } from 'drizzle-orm';

export class GoogleApiService {
  // ==========================================
  // PROPERTIES
  // ==========================================

  private static accessToken: string | null = null;

  // ==========================================
  // INIT
  // ==========================================

  private static _client = axios.create({
    baseURL: 'https://gmail.googleapis.com',
    headers: {
      Authorization: `Bearer ${GoogleApiService.accessToken}`,
    },
  });

  #instace = GoogleApiService._client;

  static {
    this._client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.status === 401) {
          const setting = await database.select().from(settings).where(eq(settings.key, 'refresh_token')).get();
          const refreshToken = setting?.value;

          if (!refreshToken) {
            throw new Error('Missing refresh token in the database.');
          }

          try {
            // TODO: add better type safe and handle retry limit
            const response = await GoogleApiService.refreshAccessToken(refreshToken);
            GoogleApiService.accessToken = response.access_token;

            error.config.headers.set('Authorization', `Bearer ${response.access_token}`);

            return this._client(error.config);
          } catch (error) {
            console.error('Error refreshing access token:', error);
          }
        }

        return Promise.reject(error);
      },
    );
  }

  // ==========================================
  // METHODS
  // ==========================================

  async getAllMessage(options: Record<string, unknown>): Promise<GetAllMessageResponse> {
    const response: AxiosResponse<GetAllMessageResponse> = await this.#instace.get('/gmail/v1/users/me/messages', options);
    return response.data;
  }

  async getMessage(threadId: string): Promise<GetMessageResponse> {
    const response = await this.#instace.get<GetMessageResponse>(`/gmail/v1/users/me/messages/${threadId}`);
    return response.data;
  }

  async exchangeAuthToken(authToken: string): Promise<RefreshTokenResponse> {
    const clientId = process.env.GOOGLE_API_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_API_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('Missing required environment variables for Google API authentication.');
    }

    const response = await axios.post(
      'https://oauth2.googleapis.com/token',
      {
        code: authToken,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: 'http://localhost:3000/oauth',
        grant_type: 'authorization_code',
      },
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      },
    );

    return response.data;
  }

  static async refreshAccessToken(refreshToken: string): Promise<RefreshTokenResponse> {
    const clientId = process.env.GOOGLE_API_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_API_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error('Missing required environment variables for Google API authentication.');
    }

    const response = await axios.post('https://oauth2.googleapis.com/token', {
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
    });

    return response.data;
  }
}

interface GetAllMessageResponse {
  messages: {
    id: string;
    threadId: string;
  }[];
  nextPageToken: string;
  resultSizeEstimate: number;
}

interface GetMessageResponse {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  historyId?: string;
  internalDate?: string;
  sizeEstimate?: number;
  payload: GmailMessagePart;
}

export interface GmailMessagePart {
  partId: string;
  mimeType: string;
  filename: string;
  headers: { name: string; value: string }[];
  body: {
    size?: number;
    data?: string;
    attachmentId?: string;
  };
  parts?: GmailMessagePart[];
}

interface RefreshTokenResponse {
  access_token: string;
  expires_in: number;
  scope: string;
  token_type: string;
  refresh_token_expires_in: number;
}
