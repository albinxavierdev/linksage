import { MongoClient, Db } from 'mongodb';

if (!process.env.MONGODB_URI) {
  throw new Error('Please define the MONGODB_URI environment variable inside .env');
}

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections from exploding during local development.
 */
// @ts-ignore
let cached: { conn: { client: MongoClient, db: Db } | null, promise: Promise<{ client: MongoClient, db: Db }> | null } = global.mongo;

if (!cached) {
  // @ts-ignore
  cached = global.mongo = { conn: null, promise: null };
}

async function connectToDatabase(): Promise<{ client: MongoClient, db: Db }> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = MongoClient.connect(MONGODB_URI, {}).then((client) => {
      // Note: You can change the database name to whatever you want.
      const db = client.db('Cluster0');
      return { client, db };
    });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

export async function getLinksCollection() {
    const { db } = await connectToDatabase();
    // Note: You can change the collection name to whatever you want.
    return db.collection('linksage');
}
