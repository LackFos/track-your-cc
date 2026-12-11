import { string } from "drizzle-orm/cockroach-core";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const transactionTable = sqliteTable("transaction", {
  id: string("ulid", { length: 26 }).primaryKey(),
  threadId: string("thread_id", { length: 16 }).unique(),
  amount: integer("amount"),
  date: text("date"),
});
