import mongoose, { Schema, Document } from 'mongoose';
import {
  WORK_MODES,
  WorkMode,
  EMPLOYMENT_TYPES,
  EmploymentType,
  EXPERIENCE_LEVELS,
  ExperienceLevel,
  JOB_STATUSES,
  JobStatus,
} from '@careerpilot/shared';

export interface IJob extends Document {
  _id: mongoose.Types.ObjectId;
  recruiterId: mongoose.Types.ObjectId;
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
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    recruiterId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, required: true, trim: true, maxlength: 120, index: true },
    workMode: { type: String, enum: WORK_MODES, default: 'hybrid', index: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, default: 'full-time', index: true },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS, default: 'mid', index: true },
    salaryMin: { type: Number, min: 0 },
    salaryMax: { type: Number, min: 0 },
    currency: { type: String, default: 'USD', maxlength: 10 },
    description: { type: String, required: true, maxlength: 8000 },
    requirements: { type: [String], default: [] },
    responsibilities: { type: [String], default: [] },
    skills: { type: [String], default: [], index: true },
    status: { type: String, enum: JOB_STATUSES, default: 'active', index: true },
    applicantsCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

jobSchema.index({ title: 'text', company: 'text', description: 'text', skills: 'text', location: 'text' });

export const Job = mongoose.model<IJob>('Job', jobSchema);
