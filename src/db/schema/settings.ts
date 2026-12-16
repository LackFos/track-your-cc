import { primaryKey, sqliteTable } from 'drizzle-orm/sqlite-core';

export const settings = sqliteTable(
  'settings',
  (t) => ({
    id: t.text('id', { length: 26 }).unique().notNull(),
    key: t.text('key').unique().notNull(),
    value: t.text('value').notNull(),
  }),
  (table) => [primaryKey({ columns: [table.id] })],
);
