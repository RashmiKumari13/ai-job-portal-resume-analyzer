import { Router } from 'express';
import { requireAuth, optionalAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { uploadResumeMiddleware } from '../middleware/upload';
import { asyncHandler } from '../middleware/errorHandler';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
  createJobSchema,
  updateJobSchema,
  analyzeResumeSchema,
  createApplicationSchema,
  updateApplicationStatusSchema,
  adminUpdateUserSchema,
  adminModerateJobSchema,
} from '../validators/schemas';
import * as authCtrl from '../controllers/authController';
import * as jobCtrl from '../controllers/jobController';
import * as resumeCtrl from '../controllers/resumeController';
import * as appCtrl from '../controllers/applicationController';
import * as recruiterCtrl from '../controllers/recruiterController';
import * as adminCtrl from '../controllers/adminController';
import * as notifCtrl from '../controllers/notificationController';
import { isUsingInMemoryDb } from '../config/db';
import { env } from '../config/env';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'CareerPilot AI API',
    status: 'ok',
    database: isUsingInMemoryDb() ? 'in-memory-mongodb' : 'mongodb',
    aiEnhancementEnabled: Boolean(env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Auth
router.post('/auth/register', validate(registerSchema), asyncHandler(authCtrl.register));
router.post('/auth/login', validate(loginSchema), asyncHandler(authCtrl.login));
router.get('/auth/me', requireAuth, asyncHandler(authCtrl.getMe));
router.patch('/auth/profile', requireAuth, validate(updateProfileSchema), asyncHandler(authCtrl.updateProfile));
router.patch('/auth/password', requireAuth, validate(changePasswordSchema), asyncHandler(authCtrl.changePassword));

// Jobs (public read with optional auth enrichment; write restricted to recruiter/admin)
router.get('/jobs', optionalAuth, asyncHandler(jobCtrl.listJobs));
router.get('/jobs/:id', optionalAuth, asyncHandler(jobCtrl.getJobById));
router.post('/jobs', requireAuth, requireRole('recruiter', 'admin'), validate(createJobSchema), asyncHandler(jobCtrl.createJob));
router.patch('/jobs/:id', requireAuth, requireRole('recruiter', 'admin'), validate(updateJobSchema), asyncHandler(jobCtrl.updateJob));
router.delete('/jobs/:id', requireAuth, requireRole('recruiter', 'admin'), asyncHandler(jobCtrl.deleteJob));

// Saved jobs
router.get('/saved-jobs', requireAuth, asyncHandler(jobCtrl.listSavedJobs));
router.post('/saved-jobs/:jobId', requireAuth, asyncHandler(jobCtrl.saveJob));
router.delete('/saved-jobs/:jobId', requireAuth, asyncHandler(jobCtrl.unsaveJob));

// Smart Job Matching
router.get('/matches', requireAuth, requireRole('job_seeker'), asyncHandler(jobCtrl.getMatches));

// Resumes & ATS Analysis
router.post(
  '/resumes/upload',
  requireAuth,
  requireRole('job_seeker'),
  uploadResumeMiddleware.single('resume'),
  asyncHandler(resumeCtrl.uploadResume),
);
router.get('/resumes', requireAuth, requireRole('job_seeker'), asyncHandler(resumeCtrl.listMyResumes));
router.get('/resumes/analyses/my', requireAuth, requireRole('job_seeker'), asyncHandler(resumeCtrl.listMyAnalyses));
router.get('/resumes/analyses/:analysisId', requireAuth, asyncHandler(resumeCtrl.getAnalysisById));
router.post(
  '/resumes/analyze/:id',
  requireAuth,
  requireRole('job_seeker'),
  validate(analyzeResumeSchema),
  asyncHandler(resumeCtrl.analyzeResume),
);
router.get('/resumes/:id/download', requireAuth, asyncHandler(resumeCtrl.downloadResume));
router.patch('/resumes/:id/primary', requireAuth, requireRole('job_seeker'), asyncHandler(resumeCtrl.setPrimaryResume));
router.get('/resumes/:id', requireAuth, asyncHandler(resumeCtrl.getResumeById));
router.delete('/resumes/:id', requireAuth, requireRole('job_seeker'), asyncHandler(resumeCtrl.deleteResume));

// Applications (job seeker)
router.post(
  '/applications',
  requireAuth,
  requireRole('job_seeker'),
  validate(createApplicationSchema),
  asyncHandler(appCtrl.createApplication),
);
router.get('/applications/my', requireAuth, requireRole('job_seeker'), asyncHandler(appCtrl.listMyApplications));
router.patch('/applications/:id/withdraw', requireAuth, requireRole('job_seeker'), asyncHandler(appCtrl.withdrawApplication));

// Recruiter endpoints
router.get('/recruiter/stats', requireAuth, requireRole('recruiter', 'admin'), asyncHandler(recruiterCtrl.getRecruiterStats));
router.get('/recruiter/jobs', requireAuth, requireRole('recruiter', 'admin'), asyncHandler(recruiterCtrl.listRecruiterJobs));
router.get('/recruiter/applicants', requireAuth, requireRole('recruiter', 'admin'), asyncHandler(recruiterCtrl.listRecruiterApplicants));
router.patch(
  '/recruiter/applications/:id/status',
  requireAuth,
  requireRole('recruiter', 'admin'),
  validate(updateApplicationStatusSchema),
  asyncHandler(recruiterCtrl.updateApplicationStatus),
);

// Admin endpoints
router.get('/admin/analytics', requireAuth, requireRole('admin'), asyncHandler(adminCtrl.getAdminAnalytics));
router.get('/admin/users', requireAuth, requireRole('admin'), asyncHandler(adminCtrl.listAllUsers));
router.patch(
  '/admin/users/:id',
  requireAuth,
  requireRole('admin'),
  validate(adminUpdateUserSchema),
  asyncHandler(adminCtrl.updateUserByAdmin),
);
router.get('/admin/jobs', requireAuth, requireRole('admin'), asyncHandler(adminCtrl.listAllJobsForAdmin));
router.patch(
  '/admin/jobs/:id/moderate',
  requireAuth,
  requireRole('admin'),
  validate(adminModerateJobSchema),
  asyncHandler(adminCtrl.moderateJob),
);

// Notifications
router.get('/notifications', requireAuth, asyncHandler(notifCtrl.listNotifications));
router.patch('/notifications/:id/read', requireAuth, asyncHandler(notifCtrl.markNotificationRead));
router.patch('/notifications/read-all', requireAuth, asyncHandler(notifCtrl.markAllNotificationsRead));

export default router;
