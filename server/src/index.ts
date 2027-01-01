import { connectDB, disconnectDB, isUsingInMemoryDb } from './config/db';
import { env } from './config/env';
import { createApp } from './app';
import { User } from './models/User';
import { seedDemoData } from './seeds/seedData';

async function bootstrap() {
  await connectDB();

  // Auto-seed realistic demo data when database is empty and seeding is enabled
  const userCount = await User.countDocuments();
  if (userCount === 0 && (env.SEED_DEMO_DATA || isUsingInMemoryDb())) {
    console.log('→ Empty database detected. Seeding CareerPilot AI demo data...');
    await seedDemoData();
    console.log('✓ Demo data ready (login with demo@careerpilot.ai / Password123!)');
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`🚀 CareerPilot AI API listening on http://localhost:${env.PORT}`);
    console.log(`   Database: ${isUsingInMemoryDb() ? 'In-Memory MongoDB (demo-ready)' : 'MongoDB URI'}`);
    console.log(`   ATS Engine: Deterministic${env.GEMINI_API_KEY ? ' + Gemini AI' : ' (no API key needed)'}`);
  });

  const shutdown = async () => {
    console.log('\nShutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
