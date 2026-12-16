import { database } from '@/connect-to-database';
import { transactions } from '@/db/schema/transactions';
import { gte, sum } from 'drizzle-orm';

export class TransactionService {
  async getTotalSpent(startDate: Date | undefined = undefined): Promise<number> {
    const query = database
      .select({
        total: sum(transactions.amount),
      })
      .from(transactions);

    if (startDate) {
      query.where(gte(transactions.received_at, startDate));
    }

    const result = await query.get();
    if (!result) return 0;

    return Number(result?.total) ?? 0;
  }
}
