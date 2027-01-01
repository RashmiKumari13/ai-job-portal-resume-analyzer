import express, { Request, Response, NextFunction } from 'express';
import { connectDB } from './config/db';
import { createApp } from './app';
import { env } from './config/env';
import { User } from './models/User';
import { seedDemoData } from './seeds/seedData';

const expressApp = createApp();
const wrapper = express();

let initPromise: Promise<void> | null = null;

async function ensureInitialized(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDB();
      if (env.SEED_DEMO_DATA) {
        const count = await User.countDocuments();
        if (count === 0) {
          await seedDemoData();
        }
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

wrapper.use(async (req: Request, _res: Response, next: NextFunction) => {
  if (req.path === '/api/health') {
    return next();
  }
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    next(err);
  }
});

wrapper.use(expressApp);

export default wrapper;
