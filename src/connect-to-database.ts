import { Env } from '@/env';
import { drizzle } from 'drizzle-orm/libsql';

export const database = drizzle(Env.instance.dbFileName);
