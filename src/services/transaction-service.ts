import { database } from '@/connect-to-database';
import { transactionTable } from '@/db/schema';
import { gte, sum } from 'drizzle-orm';

export class TransactionService {
  async getTotalSpent(startDate: string | undefined = undefined): Promise<number> {
    const query = database
      .select({
        total: sum(transactionTable.amount),
      })
      .from(transactionTable);

    if (startDate) {
      query.where(gte(transactionTable.date, startDate));
    }

    const result = await query.get();
    if (!result) return 0;

    return Number(result?.total) ?? 0;
  }
}
