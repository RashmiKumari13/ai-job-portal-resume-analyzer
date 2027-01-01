import { Request, Response } from 'express';
import { Application } from '../models/Application';
import { Job, IJob } from '../models/Job';
import { Resume } from '../models/Resume';
import { AppError } from '../middleware/errorHandler';
import { computeJobMatch } from '../services/matchingService';
import { createNotification } from '../services/notificationService';

export async function createApplication(req: Request, res: Response): Promise<void> {
  const { jobId, resumeId, coverLetter } = req.body as {
    jobId: string;
    resumeId?: string | null;
    coverLetter?: string;
  };

  const job = await Job.findById(jobId);
  if (!job || job.status !== 'active') {
    throw new AppError('This job listing is not currently accepting applications.', 400);
  }

  const existing = await Application.findOne({ jobId: job._id, applicantId: req.user!._id });
  if (existing) {
    throw new AppError('You have already applied for this position.', 409);
  }

  let resume = null;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, userId: req.user!._id }).lean();
    if (!resume) throw new AppError('Selected resume not found.', 404);
  } else {
    resume = await Resume.findOne({ userId: req.user!._id })
      .sort({ isPrimary: -1, createdAt: -1 })
      .lean();
  }

  const match = computeJobMatch(
    {
      skills: Array.from(
        new Set([...(req.user!.skills || []), ...(resume?.parsedData?.skills || [])]),
      ),
      rawText: resume?.rawText || '',
      experienceYears: req.user!.experienceYears || 0,
      location: req.user!.location || '',
    },
    job as IJob,
  );

  const application = await Application.create({
    jobId: job._id,
    applicantId: req.user!._id,
    resumeId: resume?._id || null,
    coverLetter: coverLetter || '',
    matchScore: match.matchScore,
    status: 'applied',
    statusHistory: [
      {
        status: 'applied',
        note: 'Application submitted',
        updatedBy: req.user!.name,
        timestamp: new Date().toISOString(),
      },
    ],
  });

  await Job.findByIdAndUpdate(job._id, { $inc: { applicantsCount: 1 } });

  await Promise.all([
    createNotification({
      userId: job.recruiterId,
      type: 'application_submitted',
      title: 'New Candidate Application',
      message: `${req.user!.name} applied for ${job.title} (${match.matchScore}% match).`,
      link: '/recruiter/applicants',
    }),
    createNotification({
      userId: req.user!._id,
      type: 'application_submitted',
      title: 'Application Submitted',
      message: `Your application for ${job.title} at ${job.company} has been received.`,
      link: '/applications',
    }),
  ]);

  res.status(201).json({
    success: true,
    application,
  });
}

export async function listMyApplications(req: Request, res: Response): Promise<void> {
  const { status } = req.query as { status?: string };
  const filter: Record<string, unknown> = { applicantId: req.user!._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const applications = await Application.find(filter)
    .populate({
      path: 'jobId',
      select: 'title company location workMode employmentType salaryMin salaryMax currency status skills',
    })
    .populate('resumeId', 'fileName parsedData.skills')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    items: applications,
  });
}

export async function withdrawApplication(req: Request, res: Response): Promise<void> {
  const application = await Application.findOne({
    _id: req.params.id,
    applicantId: req.user!._id,
  });
  if (!application) throw new AppError('Application not found.', 404);

  if (application.status === 'withdrawn') {
    throw new AppError('Application is already withdrawn.', 400);
  }

  application.status = 'withdrawn';
  application.statusHistory.push({
    status: 'withdrawn',
    note: 'Withdrawn by candidate',
    updatedBy: req.user!.name,
    timestamp: new Date().toISOString(),
  });
  await application.save();

  res.json({
    success: true,
    application,
  });
}
