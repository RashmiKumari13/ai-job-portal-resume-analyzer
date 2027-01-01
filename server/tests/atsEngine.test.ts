import { describe, it, expect } from 'vitest';
import { extractSkillsFromText, parseResumeText } from '../src/services/resumeParser';
import { analyzeResumeDeterministically } from '../src/services/atsEngine';
import { computeJobMatch } from '../src/services/matchingService';
import type { JobDTO } from '@careerpilot/shared';

const STRONG_RESUME = `
Jordan Developer
jordan.dev@example.com | +1 415 555 0100 | San Francisco, CA
linkedin.com/in/jordandev | github.com/jordandev

SUMMARY
Full-Stack Software Engineer with 4 years of experience building scalable applications with React, TypeScript, Node.js, Express.js, and MongoDB.

EXPERIENCE
Software Engineer — Acme Tech (2022 - Present)
- Built REST API microservices in Node.js and Express.js serving 50,000+ monthly users.
- Reduced API latency by 45% using Redis caching and MongoDB indexing.
- Automated CI/CD deployment pipelines using Docker and GitHub Actions.
- Implemented JWT authentication and unit testing with Vitest and Playwright.

PROJECTS
CareerPilot Clone
- Developed a responsive React and Tailwind CSS dashboard with TypeScript and Zod validation.
- Delivered end-to-end tests improving release confidence by 60%.

SKILLS
JavaScript, TypeScript, React, Tailwind CSS, Node.js, Express.js, MongoDB, Redis, REST API, Docker, CI/CD, Git, Vitest, Playwright, JWT, Zod, Agile

EDUCATION
B.S. Computer Science — State University (2018 - 2022)

CERTIFICATIONS
AWS Certified Developer
`;

const WEAK_RESUME = `
Sam Student
Looking for a software job. I like computers and learned some HTML and CSS in school.
`;

describe('Resume Parser & Deterministic ATS Engine', () => {
  it('extracts canonical skills including symbol-heavy technologies', () => {
    const skills = extractSkillsFromText(
      'Built apps with React.js, Next.js, Node.js, TypeScript, C#, .NET, MongoDB, CI/CD, and Tailwind CSS.',
    );
    expect(skills).toContain('React');
    expect(skills).toContain('Next.js');
    expect(skills).toContain('Node.js');
    expect(skills).toContain('TypeScript');
    expect(skills).toContain('C#');
    expect(skills).toContain('MongoDB');
    expect(skills).toContain('CI/CD');
    expect(skills).toContain('Tailwind CSS');
  });

  it('parses contact info, links, sections, bullets, and quantified metrics', () => {
    const parsed = parseResumeText(STRONG_RESUME);
    expect(parsed.email).toBe('jordan.dev@example.com');
    expect(parsed.phone).toContain('415');
    expect(parsed.links.some((l) => l.includes('linkedin.com'))).toBe(true);
    expect(parsed.sections).toEqual(
      expect.arrayContaining(['summary', 'experience', 'projects', 'skills', 'education', 'certifications']),
    );
    expect(parsed.bulletCount).toBeGreaterThanOrEqual(5);
    expect(parsed.quantifiedAchievements).toBeGreaterThanOrEqual(3);
  });

  it('scores a strong targeted resume significantly higher than a weak resume', () => {
    const targetJob = {
      title: 'Full-Stack MERN Engineer',
      description: 'Build SaaS features using React, TypeScript, Node.js, Express.js, MongoDB, Docker, and Vitest.',
      requirements: ['Experience with JWT authentication, REST APIs, and CI/CD pipelines'],
      skills: ['React', 'TypeScript', 'Node.js', 'Express.js', 'MongoDB', 'Docker', 'Vitest', 'Kubernetes'],
    };

    const strongResult = analyzeResumeDeterministically(
      STRONG_RESUME,
      parseResumeText(STRONG_RESUME),
      targetJob,
    );
    const weakResult = analyzeResumeDeterministically(
      WEAK_RESUME,
      parseResumeText(WEAK_RESUME),
      targetJob,
    );

    expect(strongResult.overallScore).toBeGreaterThan(75);
    expect(strongResult.missingSkills).toContain('Kubernetes');
    expect(strongResult.matchedSkills).toEqual(
      expect.arrayContaining(['React', 'TypeScript', 'Node.js', 'MongoDB']),
    );
    expect(weakResult.overallScore).toBeLessThan(40);
    expect(weakResult.suggestions.length).toBeGreaterThanOrEqual(4);
  });

  it('computes job match compatibility scores deterministically', () => {
    const mockJob = {
      _id: 'job-1',
      recruiterId: 'rec-1',
      title: 'Senior React & Node.js Engineer',
      company: 'TestCo',
      location: 'Remote',
      workMode: 'remote',
      employmentType: 'full-time',
      experienceLevel: 'mid',
      currency: 'USD',
      description: 'Work with React, TypeScript, Node.js, MongoDB, and Kubernetes.',
      requirements: [],
      responsibilities: [],
      skills: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Kubernetes'],
      status: 'active',
      applicantsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as JobDTO;

    const match = computeJobMatch(
      {
        skills: ['React', 'TypeScript', 'Node.js', 'MongoDB'],
        experienceYears: 4,
        location: 'San Francisco, CA',
      },
      mockJob,
    );

    expect(match.matchScore).toBeGreaterThanOrEqual(80);
    expect(match.matchedSkills).toHaveLength(4);
    expect(match.missingSkills).toEqual(['Kubernetes']);
  });
});
