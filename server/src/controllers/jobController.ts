import { Request, Response } from 'express';
import { FilterQuery } from 'mongoose';
import { Job, IJob } from '../models/Job';
import { SavedJob } from '../models/SavedJob';
import { Application } from '../models/Application';
import { Resume } from '../models/Resume';
import { AppError } from '../middleware/errorHandler';
import { computeJobMatch } from '../services/matchingService';
import { extractSkillsFromText } from '../services/resumeParser';

export async function listJobs(req: Request, res: Response): Promise<void> {
  const {
    search,
    location,
    workMode,
    employmentType,
    experienceLevel,
    skill,
    minSalary,
    sort = 'newest',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string | undefined>;

  const filter: FilterQuery<IJob> = { status: 'active' };

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { title: regex },
      { company: regex },
      { description: regex },
      { skills: regex },
      { location: regex },
    ];
  }

  if (location && location.trim()) {
    filter.location = new RegExp(location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }

  if (workMode && workMode !== 'all') filter.workMode = workMode;
  if (employmentType && employmentType !== 'all') filter.employmentType = employmentType;
  if (experienceLevel && experienceLevel !== 'all') filter.experienceLevel = experienceLevel;

  if (skill && skill.trim()) {
    const skills = skill
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (skills.length > 0) {
      filter.skills = {
        $in: skills.map((s) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')),
      };
    }
  }

  if (minSalary) {
    const parsedMin = Number(minSalary);
    if (!Number.isNaN(parsedMin) && parsedMin > 0) {
      filter.salaryMax = { $gte: parsedMin };
    }
  }

  const pageNum = Math.max(1, parseInt(page || '1', 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit || '12', 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
  if (sort === 'salary') sortObj = { salaryMax: -1, createdAt: -1 };
  if (sort === 'popular') sortObj = { applicantsCount: -1, createdAt: -1 };

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .populate('recruiterId', 'name company')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Job.countDocuments(filter),
  ]);

  // Enrich with saved/applied status and matchScore for logged-in job seekers
  let savedSet = new Set<string>();
  let appliedSet = new Set<string>();
  let candidateProfile: { skills: string[]; rawText?: string; experienceYears?: number; location?: string } | null = null;

  if (req.user) {
    const jobIds = jobs.map((j) => j._id);
    const [savedDocs, appliedDocs] = await Promise.all([
      SavedJob.find({ userId: req.user._id, jobId: { $in: jobIds } }).select('jobId').lean(),
      Application.find({ applicantId: req.user._id, jobId: { $in: jobIds } }).select('jobId').lean(),
    ]);
    savedSet = new Set(savedDocs.map((d) => d.jobId.toString()));
    appliedSet = new Set(appliedDocs.map((d) => d.jobId.toString()));

    if (req.user.role === 'job_seeker') {
      const primaryResume = await Resume.findOne({ userId: req.user._id })
        .sort({ isPrimary: -1, createdAt: -1 })
        .lean();
      candidateProfile = {
        skills: Array.from(
          new Set([...(req.user.skills || []), ...(primaryResume?.parsedData?.skills || [])]),
        ),
        rawText: primaryResume?.rawText || '',
        experienceYears: req.user.experienceYears || 0,
        location: req.user.location || '',
      };
    }
  }

  const enriched = jobs.map((job) => {
    const id = job._id.toString();
    const matchScore = candidateProfile
      ? computeJobMatch(candidateProfile, job as unknown as IJob).matchScore
      : undefined;
    return {
      ...job,
      _id: id,
      isSaved: savedSet.has(id),
      hasApplied: appliedSet.has(id),
      ...(matchScore !== undefined ? { matchScore } : {}),
    };
  });

  if (sort === 'match' && candidateProfile) {
    enriched.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));
  }

  res.json({
    success: true,
    items: enriched,
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
}

export async function getJobById(req: Request, res: Response): Promise<void> {
  const job = await Job.findById(req.params.id)
    .populate('recruiterId', 'name company headline')
    .lean();

  if (!job) {
    throw new AppError('Job listing not found.', 404);
  }

  let isSaved = false;
  let hasApplied = false;
  let matchDetails = null;

  if (req.user) {
    const [saved, applied] = await Promise.all([
      SavedJob.findOne({ userId: req.user._id, jobId: job._id }).lean(),
      Application.findOne({ applicantId: req.user._id, jobId: job._id }).lean(),
    ]);
    isSaved = Boolean(saved);
    hasApplied = Boolean(applied);

    if (req.user.role === 'job_seeker') {
      const primaryResume = await Resume.findOne({ userId: req.user._id })
        .sort({ isPrimary: -1, createdAt: -1 })
        .lean();
      matchDetails = computeJobMatch(
        {
          skills: Array.from(
            new Set([...(req.user.skills || []), ...(primaryResume?.parsedData?.skills || [])]),
          ),
          rawText: primaryResume?.rawText || '',
          experienceYears: req.user.experienceYears || 0,
          location: req.user.location || '',
        },
        job as unknown as IJob,
      );
    }
  }

  res.json({
    success: true,
    job: {
      ...job,
      _id: job._id.toString(),
      isSaved,
      hasApplied,
      ...(matchDetails ? { matchScore: matchDetails.matchScore } : {}),
    },
    matchDetails,
  });
}

export async function createJob(req: Request, res: Response): Promise<void> {
  const body = req.body;
  const detectedSkills = extractSkillsFromText(`${body.title} ${body.description} ${(body.requirements || []).join(' ')}`);
  const mergedSkills = Array.from(
    new Set([...(body.skills || []), ...detectedSkills].map((s: string) => s.trim()).filter(Boolean)),
  ).slice(0, 25);

  const job = await Job.create({
    ...body,
    skills: mergedSkills,
    recruiterId: req.user!._id,
    status: body.status || 'active',
  });

  res.status(201).json({
    success: true,
    job,
  });
}

export async function updateJob(req: Request, res: Response): Promise<void> {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job listing not found.', 404);

  if (job.recruiterId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to edit this job listing.', 403);
  }

  Object.assign(job, req.body);
  await job.save();

  res.json({
    success: true,
    job,
  });
}

export async function deleteJob(req: Request, res: Response): Promise<void> {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError('Job listing not found.', 404);

  if (job.recruiterId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to delete this job listing.', 403);
  }

  await Promise.all([
    Job.deleteOne({ _id: job._id }),
    SavedJob.deleteMany({ jobId: job._id }),
    Application.deleteMany({ jobId: job._id }),
  ]);

  res.json({
    success: true,
    message: 'Job listing deleted successfully.',
  });
}

export async function listSavedJobs(req: Request, res: Response): Promise<void> {
  const saved = await SavedJob.find({ userId: req.user!._id })
    .populate({
      path: 'jobId',
      populate: { path: 'recruiterId', select: 'name company' },
    })
    .sort({ createdAt: -1 })
    .lean();

  const items = saved
    .filter((entry) => entry.jobId)
    .map((entry) => ({
      ...(entry.jobId as unknown as Record<string, unknown>),
      isSaved: true,
      savedAt: entry.createdAt,
    }));

  res.json({ success: true, items });
}

export async function saveJob(req: Request, res: Response): Promise<void> {
  const job = await Job.findById(req.params.jobId);
  if (!job) throw new AppError('Job listing not found.', 404);

  await SavedJob.findOneAndUpdate(
    { userId: req.user!._id, jobId: job._id },
    { userId: req.user!._id, jobId: job._id },
    { upsert: true, new: true },
  );

  res.status(201).json({ success: true, message: 'Job saved to bookmarks.' });
}

export async function unsaveJob(req: Request, res: Response): Promise<void> {
  await SavedJob.deleteOne({ userId: req.user!._id, jobId: req.params.jobId });
  res.json({ success: true, message: 'Job removed from bookmarks.' });
}

export async function getMatches(req: Request, res: Response): Promise<void> {
  const { resumeId, limit = '20' } = req.query as { resumeId?: string; limit?: string };

  let resume = null;
  if (resumeId) {
    resume = await Resume.findOne({ _id: resumeId, userId: req.user!._id }).lean();
    if (!resume) throw new AppError('Selected resume not found.', 404);
  } else {
    resume = await Resume.findOne({ userId: req.user!._id })
      .sort({ isPrimary: -1, createdAt: -1 })
      .lean();
  }

  const jobs = await Job.find({ status: 'active' })
    .populate('recruiterId', 'name company')
    .lean();

  const [savedDocs, appliedDocs] = await Promise.all([
    SavedJob.find({ userId: req.user!._id }).select('jobId').lean(),
    Application.find({ applicantId: req.user!._id }).select('jobId').lean(),
  ]);
  const savedSet = new Set(savedDocs.map((d) => d.jobId.toString()));
  const appliedSet = new Set(appliedDocs.map((d) => d.jobId.toString()));

  const candidateProfile = {
    skills: Array.from(
      new Set([...(req.user!.skills || []), ...(resume?.parsedData?.skills || [])]),
    ),
    rawText: resume?.rawText || '',
    experienceYears: req.user!.experienceYears || 0,
    location: req.user!.location || '',
  };

  const maxResults = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const matches = jobs
    .map((job) => {
      const id = job._id.toString();
      const score = computeJobMatch(candidateProfile, job as unknown as IJob);
      return {
        job: {
          ...job,
          _id: id,
          isSaved: savedSet.has(id),
          hasApplied: appliedSet.has(id),
          matchScore: score.matchScore,
        },
        ...score,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, maxResults);

  res.json({
    success: true,
    hasResume: Boolean(resume),
    resumeUsed: resume
      ? { _id: resume._id, fileName: resume.fileName, skillsCount: resume.parsedData.skills.length }
      : null,
    items: matches,
  });
}
