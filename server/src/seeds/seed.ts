import { connectDB, disconnectDB } from '../config/db';
import { seedDemoData } from './seedData';

async function run() {
  await connectDB();
  await seedDemoData();
  console.log('✓ CareerPilot AI demo data seeded successfully.');
  console.log('Demo Accounts (all use password: Password123!):');
  console.log('  Job Seeker: demo@careerpilot.ai');
  console.log('  Recruiter : recruiter@careerpilot.ai');
  console.log('  Admin     : admin@careerpilot.ai');
  await disconnectDB();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
