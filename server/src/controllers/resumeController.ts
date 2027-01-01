import fs from 'fs';
import { Request, Response } from 'express';
import { Resume } from '../models/Resume';
import { ResumeAnalysis } from '../models/ResumeAnalysis';
import { Job } from '../models/Job';
import { User } from '../models/User';
import { AppError } from '../middleware/errorHandler';
import { extractTextFromFile, parseResumeText } from '../services/resumeParser';
import { analyzeResumeDeterministically, JobContextForAts } from '../services/atsEngine';
import { enhanceAtsWithGemini } from '../services/geminiService';
import { createNotification } from '../services/notificationService';

export async function uploadResume(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError('Please upload a PDF (.pdf) or Word (.docx) resume file.', 400);
  }

  let rawText = '';
  try {
    rawText = await extractTextFromFile(req.file.path, req.file.originalname);
  } catch (err) {
    await fs.promises.unlink(req.file.path).catch(() => undefined);
    throw new AppError(
      `Failed to parse resume file: ${(err as Error).message}. Please ensure it is a valid text-based PDF or DOCX file.`,
      400,
    );
  }

  if (!rawText || rawText.trim().length < 25) {
    await fs.promises.unlink(req.file.path).catch(() => undefined);
    throw new AppError(
      'Could not extract sufficient text from this file. Scanned image-only PDFs are not supported yet — please upload a text-based PDF or DOCX.',
      400,
    );
  }

  const parsedData = parseResumeText(rawText);
  const existingCount = await Resume.countDocuments({ userId: req.user!._id });
  const isPrimary = existingCount === 0;

  const resume = await Resume.create({
    userId: req.user!._id,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    fileSize: req.file.size,
    filePath: req.file.path,
    rawText,
    parsedData,
    isPrimary,
  });

  // Merge newly discovered skills into user's profile if helpful
  if (parsedData.skills.length > 0 && req.user!.skills.length === 0) {
    await User.findByIdAndUpdate(req.user!._id, {
      $addToSet: { skills: { $each: parsedData.skills.slice(0, 20) } },
    });
  }

  // Automatically create an initial general ATS analysis
  const deterministic = analyzeResumeDeterministically(rawText, parsedData, null);
  const ai = await enhanceAtsWithGemini(deterministic, null);
  const analysis = await ResumeAnalysis.create({
    userId: req.user!._id,
    resumeId: resume._id,
    jobId: null,
    overallScore: deterministic.overallScore,
    breakdown: deterministic.breakdown,
    matchedSkills: deterministic.matchedSkills,
    missingSkills: deterministic.missingSkills,
    matchedKeywords: deterministic.matchedKeywords,
    missingKeywords: deterministic.missingKeywords,
    detectedSections: deterministic.detectedSections,
    missingSections: deterministic.missingSections,
    suggestions: deterministic.suggestions,
    aiSummary: ai.summary,
    aiEnhanced: ai.enhanced,
    engine: ai.engine,
  });

  await createNotification({
    userId: req.user!._id,
    type: 'analysis_ready',
    title: 'Resume ATS Analysis Ready',
    message: `${resume.fileName} scored ${analysis.overallScore}/100 with ${analysis.suggestions.length} actionable recommendations.`,
    link: `/analyzer/${analysis._id}`,
  });

  res.status(201).json({
    success: true,
    resume: {
      ...resume.toObject(),
      filePath: undefined,
      latestScore: analysis.overallScore,
    },
    analysis: {
      ...analysis.toObject(),
      resumeFileName: resume.fileName,
    },
  });
}

export async function listMyResumes(req: Request, res: Response): Promise<void> {
  const resumes = await Resume.find({ userId: req.user!._id })
    .sort({ isPrimary: -1, createdAt: -1 })
    .lean();

  const resumeIds = resumes.map((r) => r._id);
  const analyses = await ResumeAnalysis.find({ resumeId: { $in: resumeIds } })
    .sort({ createdAt: -1 })
    .select('resumeId overallScore createdAt')
    .lean();

  const latestScoreMap = new Map<string, number>();
  for (const a of analyses) {
    const rid = a.resumeId.toString();
    if (!latestScoreMap.has(rid)) latestScoreMap.set(rid, a.overallScore);
  }

  res.json({
    success: true,
    items: resumes.map((r) => ({
      ...r,
      rawText: r.rawText.slice(0, 600),
      latestScore: latestScoreMap.get(r._id.toString()) ?? null,
    })),
  });
}

export async function getResumeById(req: Request, res: Response): Promise<void> {
  const resume = await Resume.findById(req.params.id).lean();
  if (!resume) throw new AppError('Resume not found.', 404);

  if (
    resume.userId.toString() !== req.user!._id.toString() &&
    req.user!.role === 'job_seeker'
  ) {
    throw new AppError('You do not have permission to view this resume.', 403);
  }

  res.json({ success: true, resume });
}

export async function setPrimaryResume(req: Request, res: Response): Promise<void> {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!resume) throw new AppError('Resume not found.', 404);

  await Resume.updateMany({ userId: req.user!._id }, { $set: { isPrimary: false } });
  resume.isPrimary = true;
  await resume.save();

  res.json({ success: true, resume });
}

export async function deleteResume(req: Request, res: Response): Promise<void> {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!._id }).select('+filePath');
  if (!resume) throw new AppError('Resume not found.', 404);

  if (resume.filePath) {
    await fs.promises.unlink(resume.filePath).catch(() => undefined);
  }

  const wasPrimary = resume.isPrimary;
  await Promise.all([
    Resume.deleteOne({ _id: resume._id }),
    ResumeAnalysis.deleteMany({ resumeId: resume._id }),
  ]);

  if (wasPrimary) {
    const next = await Resume.findOne({ userId: req.user!._id }).sort({ createdAt: -1 });
    if (next) {
      next.isPrimary = true;
      await next.save();
    }
  }

  res.json({ success: true, message: 'Resume deleted successfully.' });
}

export async function downloadResume(req: Request, res: Response): Promise<void> {
  const resume = await Resume.findById(req.params.id).select('+filePath');
  if (!resume) throw new AppError('Resume not found.', 404);

  if (
    resume.userId.toString() !== req.user!._id.toString() &&
    req.user!.role === 'job_seeker'
  ) {
    throw new AppError('You do not have permission to download this resume.', 403);
  }

  if (resume.filePath && fs.existsSync(resume.filePath)) {
    res.download(resume.filePath, resume.fileName);
    return;
  }

  // Fallback for seeded demo resumes without binary files on disk
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${resume.fileName.replace(/\.[^.]+$/, '')}.txt"`);
  res.send(resume.rawText);
}

export async function analyzeResume(req: Request, res: Response): Promise<void> {
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user!._id });
  if (!resume) throw new AppError('Resume not found.', 404);

  const { jobId, customJobDescription, customJobTitle } = req.body as {
    jobId?: string | null;
    customJobDescription?: string;
    customJobTitle?: string;
  };

  let jobContext: JobContextForAts | null = null;
  let linkedJobId: string | null = null;
  let jobMeta: { title?: string; company?: string } = {};

  if (jobId) {
    const job = await Job.findById(jobId).lean();
    if (!job) throw new AppError('Target job not found.', 404);
    linkedJobId = job._id.toString();
    jobMeta = { title: job.title, company: job.company };
    jobContext = {
      title: job.title,
      description: job.description,
      requirements: job.requirements,
      responsibilities: job.responsibilities,
      skills: job.skills,
    };
  } else if (customJobDescription && customJobDescription.trim().length >= 20) {
    jobMeta = { title: customJobTitle || 'Custom Job Description', company: 'Custom Target' };
    jobContext = {
      title: customJobTitle || 'Custom Role',
      description: customJobDescription.trim(),
    };
  }

  const deterministic = analyzeResumeDeterministically(resume.rawText, resume.parsedData, jobContext);
  const ai = await enhanceAtsWithGemini(deterministic, jobContext);

  const analysis = await ResumeAnalysis.create({
    userId: req.user!._id,
    resumeId: resume._id,
    jobId: linkedJobId,
    overallScore: deterministic.overallScore,
    breakdown: deterministic.breakdown,
    matchedSkills: deterministic.matchedSkills,
    missingSkills: deterministic.missingSkills,
    matchedKeywords: deterministic.matchedKeywords,
    missingKeywords: deterministic.missingKeywords,
    detectedSections: deterministic.detectedSections,
    missingSections: deterministic.missingSections,
    suggestions: deterministic.suggestions,
    aiSummary: ai.summary,
    aiEnhanced: ai.enhanced,
    engine: ai.engine,
  });

  res.status(201).json({
    success: true,
    analysis: {
      ...analysis.toObject(),
      resumeFileName: resume.fileName,
      jobTitle: jobMeta.title,
      jobCompany: jobMeta.company,
    },
  });
}

export async function listMyAnalyses(req: Request, res: Response): Promise<void> {
  const analyses = await ResumeAnalysis.find({ userId: req.user!._id })
    .populate('resumeId', 'fileName')
    .populate('jobId', 'title company')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const items = analyses.map((a) => {
    const resumeObj = a.resumeId as unknown as { _id: string; fileName: string } | null;
    const jobObj = a.jobId as unknown as { _id: string; title: string; company: string } | null;
    return {
      ...a,
      resumeId: resumeObj?._id?.toString() || '',
      resumeFileName: resumeObj?.fileName || 'Resume',
      jobId: jobObj?._id?.toString() || null,
      jobTitle: jobObj?.title,
      jobCompany: jobObj?.company,
    };
  });

  res.json({ success: true, items });
}

export async function getAnalysisById(req: Request, res: Response): Promise<void> {
  const analysis = await ResumeAnalysis.findById(req.params.analysisId)
    .populate('resumeId', 'fileName parsedData')
    .populate('jobId', 'title company')
    .lean();

  if (!analysis) throw new AppError('Analysis report not found.', 404);
  if (
    analysis.userId.toString() !== req.user!._id.toString() &&
    req.user!.role === 'job_seeker'
  ) {
    throw new AppError('You do not have permission to view this analysis.', 403);
  }

  const resumeObj = analysis.resumeId as unknown as { _id: string; fileName: string } | null;
  const jobObj = analysis.jobId as unknown as { _id: string; title: string; company: string } | null;

  res.json({
    success: true,
    analysis: {
      ...analysis,
      resumeId: resumeObj?._id?.toString() || '',
      resumeFileName: resumeObj?.fileName || 'Resume',
      jobId: jobObj?._id?.toString() || null,
      jobTitle: jobObj?.title,
      jobCompany: jobObj?.company,
    },
  });
}
