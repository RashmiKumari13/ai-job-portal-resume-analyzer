import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { signToken } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import { createNotification } from '../services/notificationService';

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password, role, companyName, headline, location } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  // Strictly block self-registration as admin
  const safeRole = role === 'recruiter' ? 'recruiter' : 'job_seeker';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: safeRole,
    headline: headline || (safeRole === 'recruiter' ? 'Talent Acquisition Lead' : 'Aspiring Professional'),
    location: location || '',
    company: safeRole === 'recruiter' && companyName ? { name: companyName } : {},
  });

  await createNotification({
    userId: user._id,
    type: 'system',
    title: 'Welcome to CareerPilot AI',
    message:
      safeRole === 'recruiter'
        ? 'Your recruiter workspace is ready. Post your first job to start matching with top candidates.'
        : 'Upload your PDF or DOCX resume to unlock instant ATS scoring and smart job matching.',
    link: safeRole === 'recruiter' ? '/recruiter/jobs' : '/resumes',
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    token,
    user: user.toPublic(),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);
  res.json({
    success: true,
    token,
    user: user.toPublic(),
  });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  res.json({
    success: true,
    user: req.user!.toPublic(),
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const updates = req.body;
  const user = await User.findById(req.user!._id);
  if (!user) throw new AppError('User not found.', 404);

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.headline !== undefined) user.headline = updates.headline;
  if (updates.location !== undefined) user.location = updates.location;
  if (updates.bio !== undefined) user.bio = updates.bio;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.skills !== undefined) {
    user.skills = Array.from(new Set(updates.skills.map((s: string) => s.trim()).filter(Boolean)));
  }
  if (updates.experienceYears !== undefined) user.experienceYears = updates.experienceYears;
  if (updates.links !== undefined) {
    user.links = { ...user.links, ...updates.links };
  }
  if (updates.company !== undefined && (user.role === 'recruiter' || user.role === 'admin')) {
    user.company = { ...user.company, ...updates.company };
  }

  await user.save();
  res.json({
    success: true,
    user: user.toPublic(),
  });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user!._id).select('+passwordHash');
  if (!user) throw new AppError('User not found.', 404);

  const valid = await user.comparePassword(currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
}
