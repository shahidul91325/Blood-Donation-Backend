import { MongoClient, type Db } from "mongodb";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

/**
 * Reusable MongoDB connection (official driver — no ODM).
 *
 * - One client per process; `connectDatabase()` is idempotent.
 * - `getDatabase()` throws if used before `connectDatabase()` so a missing
 *   bootstrap call fails loudly instead of silently at runtime.
 * - The connection string is never logged.
 */

let client: MongoClient | null = null;
let database: Db | null = null;
let connecting: Promise<Db> | null = null;

export function connectDatabase(): Promise<Db> {
  if (database) return Promise.resolve(database);
  if (connecting) return connecting;

  connecting = (async () => {
    try {
      client = new MongoClient(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10_000,
        maxPoolSize: 10,
      });

      await client.connect();
      await client.db(env.DB_NAME).command({ ping: 1 });

      database = client.db(env.DB_NAME);
      logger.info("MongoDB connected", { database: env.DB_NAME });
      return database;
    } catch (error) {
      await client?.close().catch(() => undefined);
      client = null;
      database = null;
      throw error;
    } finally {
      connecting = null;
    }
  })();

  return connecting;
}

export function getDatabase(): Db {
  if (!database) {
    throw new Error("Database not initialised. Call connectDatabase() before getDatabase().");
  }
  return database;
}

/** Cheap liveness probe used by the health endpoint. Never throws. */
export async function pingDatabase(): Promise<boolean> {
  if (!database) return false;
  try {
    await database.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  if (!client) return;
  await client.close();
  client = null;
  database = null;
  logger.info("MongoDB connection closed");
}
