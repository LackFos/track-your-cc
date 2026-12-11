import { drizzle } from 'drizzle-orm/libsql';

function connectToDatabase(): ReturnType<typeof drizzle> {
  const DB_FILE_NAME = process.env.DB_FILE_NAME;

  if (!DB_FILE_NAME) {
    throw new Error('DB_FILE_NAME environment variable is not set.');
  }

  return drizzle(DB_FILE_NAME);
}

export const database = connectToDatabase();
