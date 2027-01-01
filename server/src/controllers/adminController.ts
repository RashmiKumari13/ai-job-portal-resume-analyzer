import { Request, Response } from 'express';
import { User } from '../models/User';
import { Job } from '../models/Job';
import { Application } from '../models/Application';
import { Resume } from '../models/Resume';
import { ResumeAnalysis } from '../models/ResumeAnalysis';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../services/notificationService';

export async function getAdminAnalytics(_req: Request, res: Response): Promise<void> {
  const [
    totalUsers,
    usersAgg,
    jobsAgg,
    appsAgg,
    totalResumes,
    totalAnalyses,
    avgScoreAgg,
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Resume.countDocuments(),
    ResumeAnalysis.countDocuments(),
    ResumeAnalysis.aggregate([{ $group: { _id: null, avg: { $avg: '$overallScore' } } }]),
  ]);

  const roleMap = new Map<string, number>(usersAgg.map((r) => [r._id, r.count]));
  const jobMap = new Map<string, number>(jobsAgg.map((j) => [j._id, j.count]));

  const totalJobs = jobsAgg.reduce((sum, j) => sum + j.count, 0);
  const totalApplications = appsAgg.reduce((sum, a) => sum + a.count, 0);

  // Build 7-day activity trend
  const days: Array<{ date: string; users: number; jobs: number; applications: number }> = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - i);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const [u, j, a] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: start, $lt: end } }),
      Job.countDocuments({ createdAt: { $gte: start, $lt: end } }),
      Application.countDocuments({ createdAt: { $gte: start, $lt: end } }),
    ]);

    days.push({
      date: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      users: u,
      jobs: j,
      applications: a,
    });
  }

  res.json({
    success: true,
    analytics: {
      totalUsers,
      totalJobSeekers: roleMap.get('job_seeker') || 0,
      totalRecruiters: roleMap.get('recruiter') || 0,
      totalAdmins: roleMap.get('admin') || 0,
      totalJobs,
      activeJobs: jobMap.get('active') || 0,
      pendingJobs: jobMap.get('pending') || 0,
      totalApplications,
      totalResumes,
      totalAnalyses,
      averageAtsScore: Math.round(avgScoreAgg[0]?.avg || 0),
      usersByRole: usersAgg.map((r) => ({ role: r._id, count: r.count })),
      jobsByStatus: jobsAgg.map((j) => ({ status: j._id, count: j.count })),
      applicationsByStatus: appsAgg.map((a) => ({ status: a._id, count: a.count })),
      recentActivity: days,
    },
  });
}

export async function listAllUsers(req: Request, res: Response): Promise<void> {
  const { search, role } = req.query as { search?: string; role?: string };
  const filter: Record<string, unknown> = {};

  if (role && role !== 'all') filter.role = role;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { location: regex }];
  }

  const users = await User.find(filter)
    .select('-passwordHash')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, items: users });
}

export async function updateUserByAdmin(req: Request, res: Response): Promise<void> {
  const { role, isActive } = req.body as { role?: 'job_seeker' | 'recruiter' | 'admin'; isActive?: boolean };
  const user = await User.findById(req.params.id).select('-passwordHash');
  if (!user) throw new AppError('User not found.', 404);

  if (user._id.toString() === req.user!._id.toString() && isActive === false) {
    throw new AppError('You cannot deactivate your own admin account.', 400);
  }

  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  await user.save();

  res.json({ success: true, user });
}

export async function listAllJobsForAdmin(req: Request, res: Response): Promise<void> {
  const { status, search } = req.query as { status?: string; search?: string };
  const filter: Record<string, unknown> = {};
  if (status && status !== 'all') filter.status = status;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { company: regex }, { location: regex }];
  }

  const jobs = await Job.find(filter)
    .populate('recruiterId', 'name email company')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, items: jobs });
}

export async function moderateJob(req: Request, res: Response): Promise<void> {
  const { status, reason } = req.body as { status: string; reason?: string };
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job listing not found.', 404);

  job.status = status as typeof job.status;
  await job.save();

  await createNotification({
    userId: job.recruiterId,
    type: 'job_moderated',
    title: `Job Moderation Update: ${job.title}`,
    message: `Your job listing "${job.title}" status is now "${status}".${reason ? ` Reason: ${reason}` : ''}`,
    link: '/recruiter/jobs',
  });

  res.json({ success: true, job });
}
