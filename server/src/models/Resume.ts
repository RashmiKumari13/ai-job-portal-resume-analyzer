import mongoose, { Schema, Document } from 'mongoose';
import { ParsedResumeData } from '@careerpilot/shared';

export interface IResume extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  fileName: string;
  mimeType: string;
  fileSize: number;
  filePath?: string;
  rawText: string;
  parsedData: ParsedResumeData;
  isPrimary: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const resumeSchema = new Schema<IResume>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    filePath: { type: String, select: false },
    rawText: { type: String, required: true },
    parsedData: {
      email: { type: String },
      phone: { type: String },
      links: { type: [String], default: [] },
      skills: { type: [String], default: [] },
      sections: { type: [String], default: [] },
      education: { type: [String], default: [] },
      experience: { type: [String], default: [] },
      wordCount: { type: Number, default: 0 },
      bulletCount: { type: Number, default: 0 },
      quantifiedAchievements: { type: Number, default: 0 },
    },
    isPrimary: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export const Resume = mongoose.model<IResume>('Resume', resumeSchema);
