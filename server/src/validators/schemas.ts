import { z } from 'zod';
import {
  USER_ROLES,
  WORK_MODES,
  EMPLOYMENT_TYPES,
  EXPERIENCE_LEVELS,
  JOB_STATUSES,
  APPLICATION_STATUSES,
} from '@careerpilot/shared';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
  role: z.enum(['job_seeker', 'recruiter']).default('job_seeker'),
  companyName: z.string().trim().max(120).optional(),
  headline: z.string().trim().max(160).optional(),
  location: z.string().trim().max(120).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  headline: z.string().trim().max(160).optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1200).optional(),
  phone: z.string().trim().max(40).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(50).optional(),
  experienceYears: z.coerce.number().min(0).max(60).optional(),
  links: z
    .object({
      linkedin: z.string().trim().max(250).optional(),
      github: z.string().trim().max(250).optional(),
      portfolio: z.string().trim().max(250).optional(),
    })
    .optional(),
  company: z
    .object({
      name: z.string().trim().max(120).optional(),
      website: z.string().trim().max(250).optional(),
      size: z.string().trim().max(60).optional(),
      industry: z.string().trim().max(80).optional(),
      description: z.string().trim().max(1000).optional(),
    })
    .optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const createJobSchema = z.object({
  title: z.string().trim().min(3).max(140),
  company: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(120),
  workMode: z.enum(WORK_MODES).default('hybrid'),
  employmentType: z.enum(EMPLOYMENT_TYPES).default('full-time'),
  experienceLevel: z.enum(EXPERIENCE_LEVELS).default('mid'),
  salaryMin: z.coerce.number().min(0).optional(),
  salaryMax: z.coerce.number().min(0).optional(),
  currency: z.string().trim().max(10).default('USD'),
  description: z.string().trim().min(20).max(8000),
  requirements: z.array(z.string().trim().min(1).max(400)).max(30).default([]),
  responsibilities: z.array(z.string().trim().min(1).max(400)).max(30).default([]),
  skills: z.array(z.string().trim().min(1).max(60)).max(40).default([]),
  status: z.enum(['active', 'paused', 'closed']).optional(),
});

export const updateJobSchema = createJobSchema.partial();

export const analyzeResumeSchema = z.object({
  jobId: z.string().trim().optional().nullable(),
  customJobDescription: z.string().trim().max(6000).optional(),
  customJobTitle: z.string().trim().max(140).optional(),
});

export const createApplicationSchema = z.object({
  jobId: z.string().trim().min(1, 'Job ID is required'),
  resumeId: z.string().trim().optional().nullable(),
  coverLetter: z.string().trim().max(4000).optional().default(''),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  recruiterNotes: z.string().trim().max(2000).optional(),
  interviewDate: z.string().trim().optional().nullable(),
  interviewNote: z.string().trim().max(1000).optional(),
  note: z.string().trim().max(500).optional(),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const adminModerateJobSchema = z.object({
  status: z.enum(JOB_STATUSES),
  reason: z.string().trim().max(500).optional(),
});
