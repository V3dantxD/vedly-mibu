import mongoose from 'mongoose';

import { getEnv } from '@/lib/env';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
   
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/**
 * Returns the shared Mongoose connection, opening it on first use.
 *
 * The connection is cached on `globalThis` because Next.js reloads modules on
 * every edit in development and reuses warm lambdas in production; without the
 * cache each one would open its own pool and exhaust the Atlas connection
 * limit.
 *
 * The URI comes from `getEnv()`, which throws when it is missing. The previous
 * version fell back to `mongodb://localhost:27017/expense-tracker`, so a
 * production deploy with an unset `MONGODB_URI` would quietly try to reach a
 * database on the serverless host itself and fail with a confusing timeout
 * instead of a configuration error.
 */
export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const env = getEnv();

    cached.promise = mongoose.connect(env.MONGODB_URI, {
      bufferCommands: false,
      maxPoolSize: 10, // Avoid connection exhaustion in serverless environments
      connectTimeoutMS: 10000,
      serverSelectionTimeoutMS: 10000, // Fail fast instead of hanging the request
      dbName: env.MONGODB_DB_NAME,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    // Clear the rejected promise so the next request retries rather than
    // replaying the same failure forever.
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default connectDB;
