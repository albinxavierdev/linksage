import 'dotenv/config';
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;

let client;

if (tursoUrl && tursoUrl !== 'YOUR_TURSO_DATABASE_URL' && tursoAuthToken) {
  client = createClient({
    url: tursoUrl,
    authToken: tursoAuthToken,
  });
} else {
  client = createClient({
    url: 'file:local.db',
  });
}


export const db = drizzle(client, { schema, logger: true });
