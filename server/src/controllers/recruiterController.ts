import { Request, Response } from 'express';
import { ApplicationStatus, STATUS_LABELS } from '@careerpilot/shared';
import { Job } from '../models/Job';
import { Application } from '../models/Application';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../services/notificationService';

export async function getRecruiterStats(req: Request, res: Response): Promise<void> {
  const isAdmin = req.user!.role === 'admin';
  const jobFilter = isAdmin ? {} : { recruiterId: req.user!._id };
  const jobs = await Job.find(jobFilter).select('_id title status applicantsCount').lean();
  const jobIds = jobs.map((j) => j._id);

  const applications = await Application.find({ jobId: { $in: jobIds } })
    .select('jobId status')
    .lean();

  const statusCounts = new Map<ApplicationStatus, number>();
  const jobAppCounts = new Map<string, { applicants: number; shortlisted: number }>();

  for (const job of jobs) {
    jobAppCounts.set(job._id.toString(), { applicants: 0, shortlisted: 0 });
  }

  for (const app of applications) {
    statusCounts.set(app.status, (statusCounts.get(app.status) || 0) + 1);
    const jStat = jobAppCounts.get(app.jobId.toString());
    if (jStat) {
      jStat.applicants += 1;
      if (['shortlisted', 'interview', 'offered'].includes(app.status)) {
        jStat.shortlisted += 1;
      }
    }
  }

  const statuses: ApplicationStatus[] = [
    'applied',
    'under_review',
    'shortlisted',
    'interview',
    'offered',
    'rejected',
  ];

  res.json({
    success: true,
    stats: {
      activeJobs: jobs.filter((j) => j.status === 'active').length,
      totalJobs: jobs.length,
      totalApplicants: applications.length,
      shortlisted: statusCounts.get('shortlisted') || 0,
      interviews: statusCounts.get('interview') || 0,
      offered: statusCounts.get('offered') || 0,
      statusBreakdown: statuses.map((s) => ({ status: s, count: statusCounts.get(s) || 0 })),
      jobsBreakdown: jobs.slice(0, 8).map((j) => ({
        jobId: j._id.toString(),
        title: j.title,
        applicants: jobAppCounts.get(j._id.toString())?.applicants || 0,
        shortlisted: jobAppCounts.get(j._id.toString())?.shortlisted || 0,
      })),
    },
  });
}

export async function listRecruiterJobs(req: Request, res: Response): Promise<void> {
  const filter = req.user!.role === 'admin' ? {} : { recruiterId: req.user!._id };
  const jobs = await Job.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, items: jobs });
}

export async function listRecruiterApplicants(req: Request, res: Response): Promise<void> {
  const { jobId, status } = req.query as { jobId?: string; status?: string };

  const jobFilter = req.user!.role === 'admin' ? {} : { recruiterId: req.user!._id };
  const recruiterJobs = await Job.find(jobFilter).select('_id').lean();
  const allowedJobIds = recruiterJobs.map((j) => j._id.toString());

  const appFilter: Record<string, unknown> = {};
  if (jobId && jobId !== 'all') {
    if (!allowedJobIds.includes(jobId) && req.user!.role !== 'admin') {
      throw new AppError('You do not have permission to view applicants for this job.', 403);
    }
    appFilter.jobId = jobId;
  } else {
    appFilter.jobId = { $in: allowedJobIds };
  }

  if (status && status !== 'all') {
    appFilter.status = status;
  }

  const applications = await Application.find(appFilter)
    .populate('jobId', 'title company location workMode')
    .populate('applicantId', 'name email headline location skills experienceYears links phone')
    .populate('resumeId', 'fileName parsedData mimeType fileSize')
    .sort({ matchScore: -1, createdAt: -1 })
    .lean();

  res.json({
    success: true,
    items: applications,
  });
}

export async function updateApplicationStatus(req: Request, res: Response): Promise<void> {
  const { status, recruiterNotes, interviewDate, interviewNote, note } = req.body as {
    status: ApplicationStatus;
    recruiterNotes?: string;
    interviewDate?: string | null;
    interviewNote?: string;
    note?: string;
  };

  const application = await Application.findById(req.params.id).populate('jobId');
  if (!application) throw new AppError('Application not found.', 404);

  const job = application.jobId as unknown as { _id: string; title: string; company: string; recruiterId: { toString(): string } };
  if (job.recruiterId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to update this application.', 403);
  }

  application.status = status;
  if (recruiterNotes !== undefined) application.recruiterNotes = recruiterNotes;
  if (interviewDate !== undefined) {
    application.interviewDate = interviewDate ? new Date(interviewDate) : undefined;
  }
  if (interviewNote !== undefined) application.interviewNote = interviewNote;

  application.statusHistory.push({
    status,
    note: note || `Status updated to ${STATUS_LABELS[status] || status}`,
    updatedBy: req.user!.name,
    timestamp: new Date().toISOString(),
  });

  await application.save();

  const isInterview = status === 'interview';
  await createNotification({
    userId: application.applicantId,
    type: isInterview ? 'interview_invite' : 'application_status',
    title: isInterview ? `Interview Invitation: ${job.title}` : `Application Update: ${job.title}`,
    message: isInterview
      ? `${job.company} invited you to an interview${interviewDate ? ` on ${new Date(interviewDate).toLocaleDateString()}` : ''}.${interviewNote ? ` ${interviewNote}` : ''}`
      : `Your application status at ${job.company} was updated to "${STATUS_LABELS[status] || status}".`,
    link: '/applications',
  });

  const populated = await Application.findById(application._id)
    .populate('jobId', 'title company location workMode')
    .populate('applicantId', 'name email headline location skills experienceYears links phone')
    .populate('resumeId', 'fileName parsedData mimeType fileSize')
    .lean();

  res.json({
    success: true,
    application: populated,
  });
}
