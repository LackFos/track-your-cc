import { database } from '@/connect-to-database';
import { transactions, type Transaction } from '@/db/schema/transactions';
import { TransactionQuery } from '@/libs/importer/transaction-query';
import { extractAmount, recursiveDecode } from '@/libs/utils';
import type { GoogleApiService } from '@/services/google-api-service';
import { eq } from 'drizzle-orm';
import type { DateTime } from 'luxon';
import { ulid } from 'ulid';

export class TransactionImporter {
  constructor(private readonly googleApi: GoogleApiService) {}

  async getTransactionMessages(date: DateTime | undefined) {
    const query = new TransactionQuery().target('BCA');
    if (date) query.date(date);

    const { messages } = await this.googleApi.getAllMessage({ q: query.build() });

    if (!messages || messages.length === 0) {
      throw new Error('No credit card transactions found');
    }

    return messages;
  }

  async import(date?: DateTime): Promise<Transaction[]> {
    const messages = await this.getTransactionMessages(date);

    const decoded = (
      await Promise.all(
        messages.map(async ({ id }) => {
          if (!id) throw new Error('Message ID is missing in the response from Google API');

          const isImported = await database.select().from(transactions).where(eq(transactions.messageId, id)).get();

          if (isImported) {
            console.warn(`Message with ID ${id} has already been imported. Skipping.`);
            return null;
          }

          const message = await this.googleApi.getMessage(id);
          if (!message.payload) throw new Error(`Message payload is missing for message ID: ${id}`);

          const decoded = recursiveDecode(message.payload);
          return { id, body: decoded, received_at: new Date(Number(message.internalDate)) };
        }),
      )
    ).filter((message) => message !== null);

    const imported = await Promise.all(
      decoded.map(async (message) => {
        const amount = extractAmount(message.body);

        if (amount === null) {
          console.warn(`Failed to extract amount from message ID: ${message.id}`);
          return null;
        }

        const transaction = await database
          .insert(transactions)
          .values({
            id: ulid(),
            messageId: message.id,
            amount,
            receivedAt: message.received_at,
          })
          .onConflictDoNothing({ target: transactions.messageId })
          .returning()
          .get();

        return transaction;
      }),
    );

    return imported.filter((transaction) => transaction !== null && transaction !== undefined);
  }
}
