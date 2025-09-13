import { PrismaClient } from '@prisma/client';
import { PrismaLibSQL } from '@prisma/adapter-libsql';
import { createClient } from '@libsql/client';
import 'dotenv/config';

// Use Turso if credentials are provided, otherwise fall back to a local file.
const url = process.env.TURSO_DATABASE_URL && process.env.TURSO_DATABASE_URL !== 'YOUR_TURSO_DATABASE_URL' 
  ? process.env.TURSO_DATABASE_URL 
  : 'file:./dev.db';

const authToken = url.startsWith('file:') ? undefined : process.env.TURSO_AUTH_TOKEN;

const libsql = createClient({
  url: url!,
  authToken: authToken,
});

const adapter = new PrismaLibSQL(libsql);

const prismaClientSingleton = () => {
  return new PrismaClient({ adapter });
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma;
