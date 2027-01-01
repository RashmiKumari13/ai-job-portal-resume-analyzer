import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Job } from '../models/Job';
import { Resume } from '../models/Resume';
import { ResumeAnalysis } from '../models/ResumeAnalysis';
import { Application } from '../models/Application';
import { SavedJob } from '../models/SavedJob';
import { Notification } from '../models/Notification';
import { parseResumeText } from '../services/resumeParser';
import { analyzeResumeDeterministically } from '../services/atsEngine';
import { computeJobMatch } from '../services/matchingService';

const SAMPLE_SEEKER_RESUME = `Aarav Mehta
aarav.mehta@example.com | +1 (415) 555-0192 | San Francisco, CA
linkedin.com/in/aaravmehta | github.com/aaravmehta | aaravmehta.dev

SUMMARY
Results-driven Full-Stack Software Engineer with 4 years of experience building scalable SaaS web applications using React, TypeScript, Node.js, Express.js, and MongoDB. Passionate about clean architecture, performance optimization, and AI-enabled product workflows.

EXPERIENCE
Senior Frontend Engineer — FinStack Labs (2023 - Present)
- Architected a modular React, TypeScript, and Tailwind CSS dashboard serving 45,000+ monthly active users.
- Reduced initial bundle size by 42% and improved Lighthouse performance score from 68 to 96.
- Collaborated with backend engineers to design REST API contracts and integrate JWT authentication with RBAC.
- Mentored 3 junior engineers through code reviews, Agile sprints, and automated Vitest unit testing.

Software Engineer — CloudPulse Technologies (2021 - 2023)
- Built Node.js, Express.js, and MongoDB microservices processing 120,000+ daily analytics events.
- Implemented Redis caching that cut p95 API latency by 58% and saved $2,400/month in cloud costs.
- Automated CI/CD pipelines with GitHub Actions and Docker, cutting deployment time from 35 minutes to 4 minutes.

PROJECTS
CareerFlow Tracker — Open Source
- Developed a full-stack MERN job tracking application using Zod validation, Mongoose indexing, and Recharts visualizations.
- Delivered Playwright end-to-end tests covering authentication, search filters, and application pipelines.

SKILLS
JavaScript, TypeScript, React, Next.js, Tailwind CSS, Node.js, Express.js, MongoDB, PostgreSQL, Redis, REST API, GraphQL, JWT, Docker, CI/CD, Git, Vitest, Playwright, Agile, Performance Optimization, System Design

EDUCATION
B.S. in Computer Science — University of California, Davis (2017 - 2021)

CERTIFICATIONS
AWS Certified Cloud Practitioner
`;

const SAMPLE_DATA_RESUME = `Priya Nair
priya.nair@example.com | +1 (512) 555-0148 | Austin, TX
linkedin.com/in/priyanair | github.com/priyanair

SUMMARY
Data Analyst & Machine Learning Engineer with 3 years of experience turning complex product datasets into actionable insights using Python, SQL, Pandas, and Power BI.

EXPERIENCE
Data Analyst — MetricWave (2022 - Present)
- Built automated ETL pipelines in Python and SQL processing 2M+ records daily with 99.8% reliability.
- Created executive Power BI dashboards that improved customer retention forecasting accuracy by 24%.
- Partnered with product teams to run A/B experiments and optimize onboarding conversion by 17%.

Junior Data Scientist — InsightGrid (2021 - 2022)
- Developed NLP sentiment classifiers using Scikit-learn and Python, achieving 89% F1 score.

SKILLS
Python, SQL, PostgreSQL, Pandas, NumPy, Scikit-learn, Machine Learning, NLP, Data Analysis, Power BI, Tableau, ETL, Git, Agile, Communication

EDUCATION
M.S. in Data Science — University of Texas at Austin (2019 - 2021)
`;

export async function seedDemoData(): Promise<void> {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // Create Admin
  await User.findOneAndUpdate(
    { email: 'admin@careerpilot.ai' },
    {
      name: 'Maya Patel',
      email: 'admin@careerpilot.ai',
      passwordHash,
      role: 'admin',
      headline: 'Platform Administrator',
      location: 'New York, NY',
      bio: 'Overseeing platform quality, job moderation, and trust & safety across CareerPilot AI.',
      skills: ['Security', 'Product Management', 'Data Analysis'],
      experienceYears: 8,
      isActive: true,
    },
    { upsert: true, new: true },
  );

  // Create Recruiters
  const recruiter1 = await User.findOneAndUpdate(
    { email: 'recruiter@careerpilot.ai' },
    {
      name: 'Sarah Chen',
      email: 'recruiter@careerpilot.ai',
      passwordHash,
      role: 'recruiter',
      headline: 'Engineering Talent Partner @ Northstar Cloud',
      location: 'San Francisco, CA',
      bio: 'Hiring builders across full-stack, platform engineering, and applied AI.',
      skills: ['Leadership', 'Communication', 'Agile'],
      experienceYears: 6,
      company: {
        name: 'Northstar Cloud',
        website: 'https://northstarcloud.example.com',
        size: '250-500 employees',
        industry: 'Cloud Infrastructure & SaaS',
        description: 'Northstar Cloud builds developer-first observability and deployment platforms.',
      },
      isActive: true,
    },
    { upsert: true, new: true },
  );

  const recruiter2 = await User.findOneAndUpdate(
    { email: 'alex.rivera@apexai.example.com' },
    {
      name: 'Alex Rivera',
      email: 'alex.rivera@apexai.example.com',
      passwordHash,
      role: 'recruiter',
      headline: 'Head of Talent @ Apex AI Labs',
      location: 'Austin, TX',
      bio: 'Connecting top machine learning engineers and product designers with high-impact AI teams.',
      skills: ['Communication', 'Leadership'],
      experienceYears: 7,
      company: {
        name: 'Apex AI Labs',
        website: 'https://apexai.example.com',
        size: '50-200 employees',
        industry: 'Artificial Intelligence',
        description: 'Apex AI Labs builds enterprise workflow intelligence products.',
      },
      isActive: true,
    },
    { upsert: true, new: true },
  );

  // Create Job Seekers
  const seeker1 = await User.findOneAndUpdate(
    { email: 'demo@careerpilot.ai' },
    {
      name: 'Aarav Mehta',
      email: 'demo@careerpilot.ai',
      passwordHash,
      role: 'job_seeker',
      headline: 'Full-Stack Software Engineer (React · TypeScript · Node.js)',
      location: 'San Francisco, CA',
      phone: '+1 (415) 555-0192',
      bio: 'Full-stack engineer passionate about SaaS interfaces, distributed APIs, and practical AI tooling.',
      skills: [
        'JavaScript',
        'TypeScript',
        'React',
        'Node.js',
        'Express.js',
        'MongoDB',
        'Tailwind CSS',
        'REST API',
        'Docker',
        'Git',
        'Vitest',
      ],
      experienceYears: 4,
      links: {
        linkedin: 'https://linkedin.com/in/aaravmehta',
        github: 'https://github.com/aaravmehta',
        portfolio: 'https://aaravmehta.dev',
      },
      isActive: true,
    },
    { upsert: true, new: true },
  );

  const seeker2 = await User.findOneAndUpdate(
    { email: 'priya.nair@example.com' },
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      passwordHash,
      role: 'job_seeker',
      headline: 'Data Analyst & ML Engineer',
      location: 'Austin, TX',
      bio: 'Turning raw behavioral data into clear product decisions and predictive models.',
      skills: ['Python', 'SQL', 'PostgreSQL', 'Pandas', 'Machine Learning', 'NLP', 'Power BI', 'ETL'],
      experienceYears: 3,
      isActive: true,
    },
    { upsert: true, new: true },
  );

  const seeker3 = await User.findOneAndUpdate(
    { email: 'jordan.lee@example.com' },
    {
      name: 'Jordan Lee',
      email: 'jordan.lee@example.com',
      passwordHash,
      role: 'job_seeker',
      headline: 'Frontend Engineer & Design Systems Specialist',
      location: 'Seattle, WA',
      bio: 'Crafting accessible, fast, and delightful React interfaces.',
      skills: ['React', 'TypeScript', 'CSS', 'Tailwind CSS', 'Figma', 'UI/UX', 'Accessibility', 'Vitest'],
      experienceYears: 3,
      isActive: true,
    },
    { upsert: true, new: true },
  );

  // Seed Jobs
  const existingJobs = await Job.countDocuments();
  if (existingJobs > 0) return;

  const jobSeeds = [
    {
      recruiterId: recruiter1._id,
      title: 'Senior Full-Stack Engineer (MERN)',
      company: 'Northstar Cloud',
      location: 'San Francisco, CA',
      workMode: 'hybrid' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'senior' as const,
      salaryMin: 145000,
      salaryMax: 185000,
      currency: 'USD',
      description:
        'Join Northstar Cloud to architect and scale our core customer platform built with React, TypeScript, Node.js, Express.js, and MongoDB. You will own features end-to-end from UI components and REST APIs to database performance and automated testing.',
      requirements: [
        '4+ years of production experience with React, TypeScript, and Node.js',
        'Deep understanding of MongoDB schema design, indexing, and Express.js APIs',
        'Hands-on experience with Docker, CI/CD pipelines, and automated testing (Vitest/Playwright)',
        'Strong focus on security, JWT authentication, and performance optimization',
      ],
      responsibilities: [
        'Design and ship responsive SaaS dashboards used by thousands of engineers daily',
        'Lead API architecture reviews and mentor mid-level developers',
        'Collaborate with product and design on roadmap prioritization',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'Tailwind CSS', 'Docker', 'CI/CD', 'REST API', 'Vitest', 'JWT'],
      status: 'active' as const,
      daysAgo: 1,
    },
    {
      recruiterId: recruiter1._id,
      title: 'Frontend Engineer — Design Systems',
      company: 'Northstar Cloud',
      location: 'Remote, US',
      workMode: 'remote' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'mid' as const,
      salaryMin: 120000,
      salaryMax: 150000,
      currency: 'USD',
      description:
        'Help craft Northstar’s accessible, high-performance component library and customer-facing analytics views using React, TypeScript, Tailwind CSS, and shadcn/ui patterns.',
      requirements: [
        '2+ years building complex React & TypeScript interfaces',
        'Strong grasp of Tailwind CSS, WCAG accessibility, and responsive design',
        'Familiarity with Figma handoffs and component testing',
      ],
      responsibilities: [
        'Maintain reusable UI primitives and design tokens',
        'Improve Core Web Vitals and interaction responsiveness',
        'Partner closely with product designers on intuitive SaaS workflows',
      ],
      skills: ['React', 'TypeScript', 'Tailwind CSS', 'CSS', 'Figma', 'UI/UX', 'Accessibility', 'Responsive Design', 'Vitest', 'Vite'],
      status: 'active' as const,
      daysAgo: 2,
    },
    {
      recruiterId: recruiter2._id,
      title: 'Applied AI Software Engineer',
      company: 'Apex AI Labs',
      location: 'Austin, TX',
      workMode: 'hybrid' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'mid' as const,
      salaryMin: 135000,
      salaryMax: 175000,
      currency: 'USD',
      description:
        'Build practical LLM-powered automation features inside our enterprise SaaS product. You will combine Node.js/TypeScript or Python backends with prompt engineering, evaluation harnesses, and crisp React UIs.',
      requirements: [
        'Strong proficiency in TypeScript, Node.js, or Python',
        'Experience integrating LLMs, NLP pipelines, or semantic search',
        'Comfort with MongoDB or PostgreSQL and REST API development',
      ],
      responsibilities: [
        'Develop reliable hybrid deterministic + AI scoring engines',
        'Build evaluation metrics and guardrails for latency and accuracy',
        'Ship transparent, user-trustworthy AI features',
      ],
      skills: ['TypeScript', 'Node.js', 'Python', 'React', 'LLMs', 'NLP', 'REST API', 'MongoDB', 'PostgreSQL', 'AWS'],
      status: 'active' as const,
      daysAgo: 3,
    },
    {
      recruiterId: recruiter2._id,
      title: 'Data Analyst — Product Growth',
      company: 'Apex AI Labs',
      location: 'Remote',
      workMode: 'remote' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'mid' as const,
      salaryMin: 98000,
      salaryMax: 128000,
      currency: 'USD',
      description:
        'Own product analytics, funnel experimentation, and executive reporting for Apex AI’s fastest-growing B2B product suite.',
      requirements: [
        '3+ years using SQL, Python, and Pandas for product analysis',
        'Experience creating stakeholder dashboards in Power BI or Tableau',
        'Strong communication skills and ETL familiarity',
      ],
      responsibilities: [
        'Design KPI dashboards for leadership and growth squads',
        'Maintain reliable SQL and Python ETL pipelines',
        'Synthesize A/B test findings into clear recommendations',
      ],
      skills: ['Python', 'SQL', 'PostgreSQL', 'Pandas', 'Data Analysis', 'Power BI', 'Tableau', 'ETL', 'Communication'],
      status: 'active' as const,
      daysAgo: 4,
    },
    {
      recruiterId: recruiter1._id,
      title: 'Backend Node.js Platform Engineer',
      company: 'Northstar Cloud',
      location: 'Seattle, WA',
      workMode: 'hybrid' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'senior' as const,
      salaryMin: 150000,
      salaryMax: 190000,
      currency: 'USD',
      description:
        'Scale high-throughput ingestion and notification APIs using Node.js, TypeScript, Express.js, Redis, and MongoDB on Kubernetes.',
      requirements: [
        '5+ years designing resilient backend services and microservices',
        'Production expertise in Redis caching, MongoDB, and Kubernetes',
        'Strong observability, security, and RBAC instincts',
      ],
      responsibilities: [
        'Reduce API p95 latency and harden multi-tenant isolation',
        'Lead incident response and post-mortem improvements',
      ],
      skills: ['Node.js', 'TypeScript', 'Express.js', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'Microservices', 'System Design', 'Security'],
      status: 'active' as const,
      daysAgo: 5,
    },
    {
      recruiterId: recruiter2._id,
      title: 'Junior Full-Stack Developer',
      company: 'Apex AI Labs',
      location: 'Bengaluru, India',
      workMode: 'hybrid' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'entry' as const,
      salaryMin: 24000,
      salaryMax: 38000,
      currency: 'USD',
      description:
        'Great opportunity for an ambitious early-career developer excited to build MERN stack features with strong mentorship and modern engineering practices.',
      requirements: [
        'Solid fundamentals in JavaScript, React, Node.js, and Git',
        'Portfolio projects demonstrating REST API and database integration',
        'Curiosity about automated testing and clean UI design',
      ],
      responsibilities: [
        'Implement UI features and bug fixes across React and Express',
        'Write unit tests and participate in peer code reviews',
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'MongoDB', 'HTML', 'CSS', 'Git', 'REST API'],
      status: 'active' as const,
      daysAgo: 2,
    },
    {
      recruiterId: recruiter1._id,
      title: 'QA Automation Engineer (Playwright)',
      company: 'Northstar Cloud',
      location: 'Remote',
      workMode: 'remote' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'mid' as const,
      salaryMin: 105000,
      salaryMax: 132000,
      currency: 'USD',
      description:
        'Own our end-to-end automated quality gate across API integration tests and browser suites using Playwright, Vitest, Supertest, and GitHub Actions.',
      requirements: [
        '2+ years writing automated E2E tests in Playwright or Cypress',
        'Comfort with TypeScript, CI/CD, and REST API testing',
      ],
      responsibilities: [
        'Build deterministic smoke and regression suites for every release',
        'Partner with developers to catch regressions before merge',
      ],
      skills: ['Playwright', 'Vitest', 'Supertest', 'TypeScript', 'CI/CD', 'Integration Testing', 'Postman', 'Git'],
      status: 'active' as const,
      daysAgo: 6,
    },
    {
      recruiterId: recruiter2._id,
      title: 'Cloud DevOps Engineer (AWS & Terraform)',
      company: 'Apex AI Labs',
      location: 'New York, NY',
      workMode: 'onsite' as const,
      employmentType: 'full-time' as const,
      experienceLevel: 'senior' as const,
      salaryMin: 155000,
      salaryMax: 195000,
      currency: 'USD',
      description:
        'Architect reproducible cloud infrastructure, secure deployment pipelines, and automated scaling across AWS using Terraform, Docker, and Kubernetes.',
      requirements: [
        '4+ years operating AWS production infrastructure',
        'Strong Terraform, Docker, Linux, and Kubernetes experience',
      ],
      responsibilities: [
        'Manage infrastructure-as-code modules and secrets rotation',
        'Optimize compute spend and deployment reliability',
      ],
      skills: ['AWS', 'Terraform', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Security', 'Nginx'],
      status: 'pending' as const,
      daysAgo: 0,
    },
    {
      recruiterId: recruiter1._id,
      title: 'Product Engineering Intern (Summer)',
      company: 'Northstar Cloud',
      location: 'Remote',
      workMode: 'remote' as const,
      employmentType: 'internship' as const,
      experienceLevel: 'entry' as const,
      salaryMin: 40000,
      salaryMax: 55000,
      currency: 'USD',
      description:
        'Work directly with a mentor on real customer-facing React and Node.js features during a 12-week paid engineering internship.',
      requirements: [
        'Currently pursuing a degree in Computer Science or equivalent experience',
        'Familiarity with JavaScript, React, and Git',
      ],
      responsibilities: [
        'Ship a capstone feature to production with mentor feedback',
        'Participate in design critiques and sprint demos',
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'Git', 'Tailwind CSS', 'Problem Solving'],
      status: 'active' as const,
      daysAgo: 1,
    },
  ];

  const createdJobs = [];
  for (const j of jobSeeds) {
    const createdAt = new Date(Date.now() - j.daysAgo * 86400000);
    const job = await Job.create({
      recruiterId: j.recruiterId,
      title: j.title,
      company: j.company,
      location: j.location,
      workMode: j.workMode,
      employmentType: j.employmentType,
      experienceLevel: j.experienceLevel,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      currency: j.currency,
      description: j.description,
      requirements: j.requirements,
      responsibilities: j.responsibilities,
      skills: j.skills,
      status: j.status,
      applicantsCount: 0,
      createdAt,
    });
    createdJobs.push(job);
  }

  // Seed Resumes & Analyses
  const parsedAarav = parseResumeText(SAMPLE_SEEKER_RESUME);
  const aaravResume = await Resume.create({
    userId: seeker1._id,
    fileName: 'Aarav_Mehta_FullStack_Resume.pdf',
    mimeType: 'application/pdf',
    fileSize: 184320,
    rawText: SAMPLE_SEEKER_RESUME,
    parsedData: parsedAarav,
    isPrimary: true,
  });

  const generalAnalysis = analyzeResumeDeterministically(SAMPLE_SEEKER_RESUME, parsedAarav, null);
  await ResumeAnalysis.create({
    userId: seeker1._id,
    resumeId: aaravResume._id,
    jobId: null,
    overallScore: generalAnalysis.overallScore,
    breakdown: generalAnalysis.breakdown,
    matchedSkills: generalAnalysis.matchedSkills,
    missingSkills: generalAnalysis.missingSkills,
    matchedKeywords: generalAnalysis.matchedKeywords,
    missingKeywords: generalAnalysis.missingKeywords,
    detectedSections: generalAnalysis.detectedSections,
    missingSections: generalAnalysis.missingSections,
    suggestions: generalAnalysis.suggestions,
    aiSummary: generalAnalysis.summaryText,
    aiEnhanced: false,
    engine: 'deterministic',
  });

  const targetJob = createdJobs[0];
  const targetedAnalysis = analyzeResumeDeterministically(SAMPLE_SEEKER_RESUME, parsedAarav, {
    title: targetJob.title,
    description: targetJob.description,
    requirements: targetJob.requirements,
    responsibilities: targetJob.responsibilities,
    skills: targetJob.skills,
  });
  await ResumeAnalysis.create({
    userId: seeker1._id,
    resumeId: aaravResume._id,
    jobId: targetJob._id,
    overallScore: targetedAnalysis.overallScore,
    breakdown: targetedAnalysis.breakdown,
    matchedSkills: targetedAnalysis.matchedSkills,
    missingSkills: targetedAnalysis.missingSkills,
    matchedKeywords: targetedAnalysis.matchedKeywords,
    missingKeywords: targetedAnalysis.missingKeywords,
    detectedSections: targetedAnalysis.detectedSections,
    missingSections: targetedAnalysis.missingSections,
    suggestions: targetedAnalysis.suggestions,
    aiSummary: targetedAnalysis.summaryText,
    aiEnhanced: false,
    engine: 'deterministic',
  });

  const parsedPriya = parseResumeText(SAMPLE_DATA_RESUME);
  const priyaResume = await Resume.create({
    userId: seeker2._id,
    fileName: 'Priya_Nair_Data_Analytics.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSize: 92160,
    rawText: SAMPLE_DATA_RESUME,
    parsedData: parsedPriya,
    isPrimary: true,
  });

  // Seed Applications
  const seedApplications = [
    {
      job: createdJobs[0],
      applicant: seeker1,
      resume: aaravResume,
      status: 'shortlisted' as const,
      coverLetter: 'Excited to bring 4 years of React, TypeScript, Node.js, and MongoDB experience to Northstar Cloud.',
      daysAgo: 2,
    },
    {
      job: createdJobs[2],
      applicant: seeker1,
      resume: aaravResume,
      status: 'interview' as const,
      coverLetter: 'I love building deterministic + AI-assisted workflows that feel fast and trustworthy.',
      interviewDate: new Date(Date.now() + 3 * 86400000),
      interviewNote: '45-minute technical & system design chat with the Applied AI team.',
      daysAgo: 4,
    },
    {
      job: createdJobs[1],
      applicant: seeker1,
      resume: aaravResume,
      status: 'applied' as const,
      coverLetter: 'Passionate about design systems, performance optimization, and accessible UI.',
      daysAgo: 0,
    },
    {
      job: createdJobs[3],
      applicant: seeker2,
      resume: priyaResume,
      status: 'shortlisted' as const,
      coverLetter: 'Built ETL pipelines and executive BI dashboards for high-growth SaaS products.',
      daysAgo: 3,
    },
    {
      job: createdJobs[1],
      applicant: seeker3,
      resume: null,
      status: 'under_review' as const,
      coverLetter: 'Three years focused on accessible React components and Tailwind design systems.',
      daysAgo: 1,
    },
    {
      job: createdJobs[0],
      applicant: seeker3,
      resume: null,
      status: 'applied' as const,
      coverLetter: 'Would love to contribute on the frontend side of your MERN platform.',
      daysAgo: 2,
    },
  ];

  for (const item of seedApplications) {
    const match = computeJobMatch(
      {
        skills: Array.from(
          new Set([...(item.applicant.skills || []), ...(item.resume?.parsedData?.skills || [])]),
        ),
        rawText: item.resume?.rawText || '',
        experienceYears: item.applicant.experienceYears,
        location: item.applicant.location,
      },
      item.job,
    );

    const createdAt = new Date(Date.now() - item.daysAgo * 86400000);
    await Application.create({
      jobId: item.job._id,
      applicantId: item.applicant._id,
      resumeId: item.resume?._id || null,
      coverLetter: item.coverLetter,
      matchScore: match.matchScore,
      status: item.status,
      interviewDate: item.interviewDate,
      interviewNote: item.interviewNote || '',
      statusHistory: [
        {
          status: 'applied',
          note: 'Application submitted',
          updatedBy: item.applicant.name,
          timestamp: createdAt.toISOString(),
        },
        ...(item.status !== 'applied'
          ? [
              {
                status: item.status,
                note: `Moved to ${item.status}`,
                updatedBy: 'Hiring Team',
                timestamp: new Date(createdAt.getTime() + 18 * 3600000).toISOString(),
              },
            ]
          : []),
      ],
      createdAt,
    });

    await Job.findByIdAndUpdate(item.job._id, { $inc: { applicantsCount: 1 } });
  }

  // Saved Jobs
  await SavedJob.create([
    { userId: seeker1._id, jobId: createdJobs[4]._id },
    { userId: seeker1._id, jobId: createdJobs[6]._id },
  ]);

  // Notifications
  await Notification.create([
    {
      userId: seeker1._id,
      type: 'interview_invite',
      title: 'Interview Invitation: Applied AI Software Engineer',
      message: 'Apex AI Labs invited you to a 45-minute technical chat in 3 days.',
      link: '/applications',
      read: false,
    },
    {
      userId: seeker1._id,
      type: 'application_status',
      title: 'Shortlisted: Senior Full-Stack Engineer (MERN)',
      message: 'Northstar Cloud moved your application to Shortlisted!',
      link: '/applications',
      read: false,
    },
    {
      userId: recruiter1._id,
      type: 'application_submitted',
      title: 'New High-Match Applicant',
      message: 'Aarav Mehta applied for Senior Full-Stack Engineer (MERN).',
      link: '/recruiter/applicants',
      read: false,
    },
  ]);
}
