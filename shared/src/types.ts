export const USER_ROLES = ['job_seeker', 'recruiter', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const WORK_MODES = ['remote', 'hybrid', 'onsite'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EMPLOYMENT_TYPES = ['full-time', 'part-time', 'contract', 'internship'] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EXPERIENCE_LEVELS = ['entry', 'mid', 'senior', 'lead'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const JOB_STATUSES = ['active', 'paused', 'closed', 'pending', 'rejected'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const APPLICATION_STATUSES = [
  'applied',
  'under_review',
  'shortlisted',
  'interview',
  'offered',
  'rejected',
  'withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'application_submitted',
  'application_status',
  'interview_invite',
  'job_posted',
  'job_moderated',
  'analysis_ready',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface UserLinks {
  linkedin?: string;
  github?: string;
  portfolio?: string;
}

export interface UserCompany {
  name?: string;
  website?: string;
  size?: string;
  industry?: string;
  description?: string;
}

export interface PublicUser {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  headline?: string;
  location?: string;
  bio?: string;
  phone?: string;
  skills: string[];
  experienceYears: number;
  links?: UserLinks;
  company?: UserCompany;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ResumeSectionInfo {
  name: string;
  detected: boolean;
  lineCount: number;
}

export interface ParsedResumeData {
  email?: string;
  phone?: string;
  links: string[];
  skills: string[];
  sections: string[];
  education: string[];
  experience: string[];
  wordCount: number;
  bulletCount: number;
  quantifiedAchievements: number;
}

export interface ResumeDTO {
  _id: string;
  userId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  isPrimary: boolean;
  parsedData: ParsedResumeData;
  latestScore?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AtsBreakdown {
  keywordScore: number;
  skillsScore: number;
  sectionScore: number;
  formattingScore: number;
  impactScore: number;
}

export interface AtsSuggestion {
  category: 'skills' | 'keywords' | 'sections' | 'formatting' | 'impact';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
}

export interface ResumeAnalysisDTO {
  _id: string;
  userId: string;
  resumeId: string;
  jobId?: string | null;
  jobTitle?: string;
  jobCompany?: string;
  resumeFileName?: string;
  overallScore: number;
  breakdown: AtsBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  detectedSections: string[];
  missingSections: string[];
  suggestions: AtsSuggestion[];
  aiSummary?: string;
  aiEnhanced: boolean;
  engine: 'deterministic' | 'deterministic+gemini';
  createdAt: string;
}

export interface JobDTO {
  _id: string;
  recruiterId: string | { _id: string; name: string; company?: UserCompany };
  title: string;
  company: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin?: number;
  salaryMax?: number;
  currency: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  skills: string[];
  status: JobStatus;
  applicantsCount: number;
  isSaved?: boolean;
  hasApplied?: boolean;
  matchScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface JobMatchDTO {
  job: JobDTO;
  matchScore: number;
  skillsMatchScore: number;
  keywordMatchScore: number;
  experienceMatchScore: number;
  locationBonus: number;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

export interface ApplicationStatusHistoryEntry {
  status: ApplicationStatus;
  note?: string;
  updatedBy?: string;
  timestamp: string;
}

export interface ApplicationDTO {
  _id: string;
  jobId: JobDTO | string;
  applicantId: PublicUser | string;
  resumeId?: ResumeDTO | string | null;
  coverLetter?: string;
  matchScore: number;
  status: ApplicationStatus;
  interviewDate?: string;
  interviewNote?: string;
  recruiterNotes?: string;
  statusHistory: ApplicationStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDTO {
  _id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RecruiterStatsDTO {
  activeJobs: number;
  totalJobs: number;
  totalApplicants: number;
  shortlisted: number;
  interviews: number;
  offered: number;
  statusBreakdown: Array<{ status: ApplicationStatus; count: number }>;
  jobsBreakdown: Array<{ jobId: string; title: string; applicants: number; shortlisted: number }>;
}

export interface AdminAnalyticsDTO {
  totalUsers: number;
  totalJobSeekers: number;
  totalRecruiters: number;
  totalAdmins: number;
  totalJobs: number;
  activeJobs: number;
  pendingJobs: number;
  totalApplications: number;
  totalResumes: number;
  totalAnalyses: number;
  averageAtsScore: number;
  usersByRole: Array<{ role: string; count: number }>;
  jobsByStatus: Array<{ status: string; count: number }>;
  applicationsByStatus: Array<{ status: string; count: number }>;
  recentActivity: Array<{ date: string; users: number; jobs: number; applications: number }>;
}
