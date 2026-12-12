import { primaryKey, sqliteTable } from 'drizzle-orm/sqlite-core';

export const transactionTable = sqliteTable(
  'transactions',
  (t) => ({
    id: t.text('id', { length: 26 }).unique().notNull(),
    messageId: t.text('message_id', { length: 16 }).unique().notNull(),
    amount: t.integer('amount').notNull(),
    received_at: t.integer({ mode: 'timestamp' }).notNull(),
  }),
  (table) => [primaryKey({ columns: [table.id] })],
);
