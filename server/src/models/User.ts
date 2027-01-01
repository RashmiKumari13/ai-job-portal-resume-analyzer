import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole, USER_ROLES, UserLinks, UserCompany } from '@careerpilot/shared';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  avatarUrl?: string;
  headline?: string;
  location?: string;
  bio?: string;
  phone?: string;
  skills: string[];
  experienceYears: number;
  links?: UserLinks;
  company?: UserCompany;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
  toPublic(): Record<string, unknown>;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'job_seeker', index: true },
    avatarUrl: { type: String, default: '' },
    headline: { type: String, trim: true, maxlength: 160, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    bio: { type: String, trim: true, maxlength: 1200, default: '' },
    phone: { type: String, trim: true, maxlength: 40, default: '' },
    skills: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0, min: 0, max: 60 },
    links: {
      linkedin: { type: String, default: '' },
      github: { type: String, default: '' },
      portfolio: { type: String, default: '' },
    },
    company: {
      name: { type: String, default: '' },
      website: { type: String, default: '' },
      size: { type: String, default: '' },
      industry: { type: String, default: '' },
      description: { type: String, default: '' },
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

userSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.passwordHash);
};

userSchema.methods.toPublic = function () {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

export const User = mongoose.model<IUser>('User', userSchema);
