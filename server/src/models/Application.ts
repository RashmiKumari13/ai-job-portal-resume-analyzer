import mongoose, { Schema, Document } from 'mongoose';
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  ApplicationStatusHistoryEntry,
} from '@careerpilot/shared';

export interface IApplication extends Document {
  _id: mongoose.Types.ObjectId;
  jobId: mongoose.Types.ObjectId;
  applicantId: mongoose.Types.ObjectId;
  resumeId?: mongoose.Types.ObjectId | null;
  coverLetter?: string;
  matchScore: number;
  status: ApplicationStatus;
  interviewDate?: Date;
  interviewNote?: string;
  recruiterNotes?: string;
  statusHistory: ApplicationStatusHistoryEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: APPLICATION_STATUSES, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: String },
    timestamp: { type: String, required: true },
  },
  { _id: false },
);

const applicationSchema = new Schema<IApplication>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', required: true, index: true },
    applicantId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', default: null },
    coverLetter: { type: String, default: '', maxlength: 4000 },
    matchScore: { type: Number, default: 0, min: 0, max: 100 },
    status: { type: String, enum: APPLICATION_STATUSES, default: 'applied', index: true },
    interviewDate: { type: Date },
    interviewNote: { type: String, default: '', maxlength: 1000 },
    recruiterNotes: { type: String, default: '', maxlength: 2000 },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true },
);

applicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true });

export const Application = mongoose.model<IApplication>('Application', applicationSchema);
