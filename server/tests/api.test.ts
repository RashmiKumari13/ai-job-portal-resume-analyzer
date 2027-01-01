import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { connectDB, disconnectDB } from '../src/config/db';
import { seedDemoData } from '../src/seeds/seedData';
import { User } from '../src/models/User';
import { Resume } from '../src/models/Resume';

const app = createApp();

let seekerToken = '';
let recruiterToken = '';
let adminToken = '';
let createdJobId = '';
let createdApplicationId = '';

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await connectDB();
  await seedDemoData();
});

afterAll(async () => {
  await disconnectDB();
});

describe('CareerPilot AI API Integration', () => {
  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('in-memory-mongodb');
  });

  it('registers a job seeker and blocks self-registration as admin', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test Candidate',
      email: 'candidate.test@example.com',
      password: 'Password123!',
      role: 'admin', // should be rejected by schema
    });
    expect(res.status).toBe(400);

    const okRes = await request(app).post('/api/auth/register').send({
      name: 'Test Candidate',
      email: 'candidate.test@example.com',
      password: 'Password123!',
      role: 'job_seeker',
      location: 'Austin, TX',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.user.role).toBe('job_seeker');
    expect(okRes.body.token).toBeTruthy();
    seekerToken = okRes.body.token;
  });

  it('logs in seeded recruiter and admin accounts', async () => {
    const recRes = await request(app).post('/api/auth/login').send({
      email: 'recruiter@careerpilot.ai',
      password: 'Password123!',
    });
    expect(recRes.status).toBe(200);
    expect(recRes.body.user.role).toBe('recruiter');
    recruiterToken = recRes.body.token;

    const admRes = await request(app).post('/api/auth/login').send({
      email: 'admin@careerpilot.ai',
      password: 'Password123!',
    });
    expect(admRes.status).toBe(200);
    expect(admRes.body.user.role).toBe('admin');
    adminToken = admRes.body.token;
  });

  it('enforces server-side RBAC restrictions across roles', async () => {
    // Unauthenticated blocked
    const noAuth = await request(app).get('/api/applications/my');
    expect(noAuth.status).toBe(401);

    // Job seeker cannot create jobs
    const seekerCreateJob = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        title: 'Unauthorized Job',
        company: 'FakeCorp',
        location: 'Remote',
        description: 'This request should be denied by server-side RBAC.',
      });
    expect(seekerCreateJob.status).toBe(403);

    // Job seeker cannot access admin analytics
    const seekerAdmin = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(seekerAdmin.status).toBe(403);

    // Recruiter cannot access admin analytics
    const recAdmin = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(recAdmin.status).toBe(403);
  });

  it('allows recruiter to create a job and searches it publicly', async () => {
    const createRes = await request(app)
      .post('/api/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        title: 'Vitest Full-Stack Engineer',
        company: 'Northstar Cloud',
        location: 'Remote',
        workMode: 'remote',
        employmentType: 'full-time',
        experienceLevel: 'mid',
        salaryMin: 115000,
        salaryMax: 145000,
        description:
          'Build resilient full-stack applications using React, TypeScript, Node.js, Express.js, and MongoDB with automated Vitest suites.',
        skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Vitest'],
      });

    expect(createRes.status).toBe(201);
    createdJobId = createRes.body.job._id;

    const searchRes = await request(app).get('/api/jobs?search=Vitest');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.items.some((j: { _id: string }) => j._id === createdJobId)).toBe(true);
  });

  it('supports profile update, ATS resume analysis, matching, applying, and shortlisting', async () => {
    // Update seeker skills
    const profileRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        headline: 'Full-Stack Developer',
        skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Vitest'],
        experienceYears: 3,
      });
    expect(profileRes.status).toBe(200);

    // Create a resume record for the test user and analyze it against the created job
    const testUser = await User.findOne({ email: 'candidate.test@example.com' });
    const resume = await Resume.create({
      userId: testUser!._id,
      fileName: 'Test_Candidate_Resume.pdf',
      mimeType: 'application/pdf',
      fileSize: 12000,
      rawText:
        'Summary\nFull-Stack Developer\nExperience\n- Built React, TypeScript, Node.js, MongoDB, and Vitest apps serving 10,000+ users and improved speed by 35%.\nSkills\nReact, TypeScript, Node.js, MongoDB, Vitest\nEducation\nB.S. CS',
      parsedData: {
        email: 'candidate.test@example.com',
        links: [],
        skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Vitest'],
        sections: ['summary', 'experience', 'skills', 'education'],
        education: ['B.S. CS'],
        experience: ['Built React, TypeScript, Node.js apps'],
        wordCount: 30,
        bulletCount: 1,
        quantifiedAchievements: 2,
      },
      isPrimary: true,
    });

    const analyzeRes = await request(app)
      .post(`/api/resumes/analyze/${resume._id}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ jobId: createdJobId });
    expect(analyzeRes.status).toBe(201);
    expect(analyzeRes.body.analysis.overallScore).toBeGreaterThan(50);
    expect(analyzeRes.body.analysis.engine).toBe('deterministic');

    // Smart job matches
    const matchesRes = await request(app)
      .get('/api/matches')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(matchesRes.status).toBe(200);
    expect(matchesRes.body.items.length).toBeGreaterThan(0);

    // Apply for the job
    const applyRes = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        jobId: createdJobId,
        resumeId: resume._id.toString(),
        coverLetter: 'Excited to apply for the Vitest Full-Stack Engineer role!',
      });
    expect(applyRes.status).toBe(201);
    createdApplicationId = applyRes.body.application._id;

    // Duplicate apply rejected
    const dupApply = await request(app)
      .post('/api/applications')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ jobId: createdJobId });
    expect(dupApply.status).toBe(409);

    // Recruiter views applicants and shortlists
    const applicantsRes = await request(app)
      .get(`/api/recruiter/applicants?jobId=${createdJobId}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(applicantsRes.status).toBe(200);
    expect(applicantsRes.body.items).toHaveLength(1);

    const shortlistRes = await request(app)
      .patch(`/api/recruiter/applications/${createdApplicationId}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({
        status: 'shortlisted',
        note: 'Strong MERN & testing match',
      });
    expect(shortlistRes.status).toBe(200);
    expect(shortlistRes.body.application.status).toBe('shortlisted');

    // Seeker sees updated status
    const myAppsRes = await request(app)
      .get('/api/applications/my')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(myAppsRes.status).toBe(200);
    expect(myAppsRes.body.items[0].status).toBe('shortlisted');
  });

  it('rejects unsupported resume file extensions on upload', async () => {
    const res = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${seekerToken}`)
      .attach('resume', Buffer.from('hello world'), 'malware.exe');
    expect(res.status).toBe(400);
  });

  it('allows admin to fetch analytics and moderate jobs', async () => {
    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.totalUsers).toBeGreaterThanOrEqual(6);
    expect(analyticsRes.body.analytics.totalJobs).toBeGreaterThanOrEqual(9);

    const modRes = await request(app)
      .patch(`/api/admin/jobs/${createdJobId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'paused', reason: 'Routine review' });
    expect(modRes.status).toBe(200);
    expect(modRes.body.job.status).toBe('paused');
  });
});
