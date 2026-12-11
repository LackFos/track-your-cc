import axios, { type AxiosResponse } from 'axios';

export class GoogleApiService {
  // ==========================================
  // INIT
  // ==========================================

  private static _client = axios.create({
    baseURL: 'https://gmail.googleapis.com',
    headers: {
      Authorization: `Bearer ${process.env.GOOGLE_API_ACCESS_TOKEN}`,
    },
  });

  #instace = GoogleApiService._client;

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
