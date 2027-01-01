import mongoose from 'mongoose';
import { env } from './env';

interface MemoryServerLike {
  getUri(dbName?: string): string;
  stop(): Promise<boolean>;
}

let memoryServer: MemoryServerLike | null = null;
let usingInMemory = false;

export function isUsingInMemoryDb(): boolean {
  return usingInMemory;
}

export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  const hasValidUri =
    Boolean(env.MONGODB_URI) &&
    !env.MONGODB_URI.includes('YOUR_USER') &&
    !env.MONGODB_URI.includes('YOUR_CLUSTER');

  if (!env.isInMemoryDb && hasValidUri) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 8000,
      });
      usingInMemory = false;
      console.log('✓ Connected to MongoDB');
      return;
    } catch (err) {
      if (env.NODE_ENV === 'production' || env.isVercel) {
        throw err;
      }
      console.warn('⚠ Could not connect to MONGODB_URI, falling back to in-memory MongoDB for dev:', (err as Error).message);
    }
  }

  if (env.isVercel || (env.NODE_ENV === 'production' && !hasValidUri)) {
    throw new Error(
      'MONGODB_URI is required in production. Please configure a MongoDB Atlas connection string in your environment variables.',
    );
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri('careerpilot');
  await mongoose.connect(uri);
  usingInMemory = true;
  console.log('✓ Connected to embedded in-memory MongoDB (careerpilot)');
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
