import mongoose, { Schema, Document } from 'mongoose';
import { AtsBreakdown, AtsSuggestion } from '@careerpilot/shared';

export interface IResumeAnalysis extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  resumeId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId | null;
  overallScore: number;
  breakdown: AtsBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  detectedSections: string[];
  missingSections: string[];
  suggestions: AtsSuggestion[];
  aiSummary?: string;
  aiEnhanced: boolean;
  engine: 'deterministic' | 'deterministic+gemini';
  createdAt: Date;
}

const suggestionSchema = new Schema(
  {
    category: {
      type: String,
      enum: ['skills', 'keywords', 'sections', 'formatting', 'impact'],
      required: true,
    },
    priority: { type: String, enum: ['high', 'medium', 'low'], required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
  },
  { _id: false },
);

const resumeAnalysisSchema = new Schema<IResumeAnalysis>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: 'Job', default: null },
    overallScore: { type: Number, required: true, min: 0, max: 100 },
    breakdown: {
      keywordScore: { type: Number, required: true },
      skillsScore: { type: Number, required: true },
      sectionScore: { type: Number, required: true },
      formattingScore: { type: Number, required: true },
      impactScore: { type: Number, required: true },
    },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    matchedKeywords: { type: [String], default: [] },
    missingKeywords: { type: [String], default: [] },
    detectedSections: { type: [String], default: [] },
    missingSections: { type: [String], default: [] },
    suggestions: { type: [suggestionSchema], default: [] },
    aiSummary: { type: String, default: '' },
    aiEnhanced: { type: Boolean, default: false },
    engine: {
      type: String,
      enum: ['deterministic', 'deterministic+gemini'],
      default: 'deterministic',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const ResumeAnalysis = mongoose.model<IResumeAnalysis>('ResumeAnalysis', resumeAnalysisSchema);
