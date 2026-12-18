import { primaryKey, sqliteTable } from 'drizzle-orm/sqlite-core';

export const transactions = sqliteTable(
  'transactions',
  (t) => ({
    id: t.text('id', { length: 26 }).unique().notNull(),
    messageId: t.text('message_id', { length: 16 }).unique().notNull(),
    amount: t.integer('amount').notNull(),
    receivedAt: t.integer('received_at', { mode: 'timestamp' }).notNull(),
  }),
  (table) => [primaryKey({ columns: [table.id] })],
);

export type Transaction = typeof transactions.$inferSelect;
