import { ExperienceLevel, JobDTO, JobMatchDTO } from '@careerpilot/shared';
import { IJob } from '../models/Job';
import { extractSkillsFromText } from './resumeParser';

const LEVEL_YEAR_RANGES: Record<ExperienceLevel, [number, number]> = {
  entry: [0, 2],
  mid: [2, 5],
  senior: [5, 10],
  lead: [7, 20],
};

export interface CandidateProfileForMatch {
  skills: string[];
  rawText?: string;
  experienceYears?: number;
  location?: string;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3),
  );
}

export function computeJobMatch(
  candidate: CandidateProfileForMatch,
  job: IJob | JobDTO,
): Omit<JobMatchDTO, 'job'> {
  const combinedCandidateSkills = new Set<string>(
    [
      ...candidate.skills,
      ...(candidate.rawText ? extractSkillsFromText(candidate.rawText) : []),
    ].map((s) => s.trim().toLowerCase()),
  );

  const lowerResumeText = (candidate.rawText || '').toLowerCase();

  // Deduplicate job skills
  const jobSkillsMap = new Map<string, string>();
  for (const s of job.skills || []) {
    const clean = s.trim();
    if (clean) jobSkillsMap.set(clean.toLowerCase(), clean);
  }
  if (jobSkillsMap.size === 0) {
    for (const s of extractSkillsFromText(`${job.title} ${job.description}`)) {
      jobSkillsMap.set(s.toLowerCase(), s);
    }
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  for (const [lowerSkill, displaySkill] of jobSkillsMap.entries()) {
    if (combinedCandidateSkills.has(lowerSkill) || (lowerResumeText && lowerResumeText.includes(lowerSkill))) {
      matchedSkills.push(displaySkill);
    } else {
      missingSkills.push(displaySkill);
    }
  }

  const skillsMatchScore =
    jobSkillsMap.size > 0
      ? Math.round((matchedSkills.length / jobSkillsMap.size) * 100)
      : 50;

  // Keyword overlap between title/description and resume/skills
  const candidateTokens = tokenize(`${candidate.skills.join(' ')} ${candidate.rawText || ''}`);
  const jobTitleTokens = tokenize(job.title);
  const titleHits = Array.from(jobTitleTokens).filter((t) => candidateTokens.has(t)).length;
  const keywordMatchScore =
    jobTitleTokens.size > 0
      ? Math.min(100, Math.round((titleHits / jobTitleTokens.size) * 80 + skillsMatchScore * 0.2))
      : skillsMatchScore;

  // Experience level fit
  const years = candidate.experienceYears ?? 0;
  const [minY, maxY] = LEVEL_YEAR_RANGES[job.experienceLevel] || [0, 5];
  let experienceMatchScore = 70;
  if (years >= minY && years <= maxY + 2) {
    experienceMatchScore = 100;
  } else if (years < minY) {
    const gap = minY - years;
    experienceMatchScore = Math.max(30, 100 - gap * 20);
  } else {
    experienceMatchScore = 85;
  }

  // Location / work mode bonus
  let locationBonus = 0;
  if (job.workMode === 'remote') {
    locationBonus = 100;
  } else if (
    candidate.location &&
    job.location.toLowerCase().includes(candidate.location.toLowerCase().split(',')[0].trim())
  ) {
    locationBonus = 100;
  } else if (job.workMode === 'hybrid') {
    locationBonus = 60;
  } else {
    locationBonus = 40;
  }

  const matchScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        skillsMatchScore * 0.62 +
          keywordMatchScore * 0.18 +
          experienceMatchScore * 0.12 +
          locationBonus * 0.08,
      ),
    ),
  );

  const reasons: string[] = [];
  if (matchedSkills.length > 0) {
    reasons.push(`Matches ${matchedSkills.length}/${jobSkillsMap.size} required skills`);
  }
  if (job.workMode === 'remote') {
    reasons.push('Remote-friendly position');
  } else if (locationBonus === 100) {
    reasons.push('Located in your preferred area');
  }
  if (experienceMatchScore === 100) {
    reasons.push(`Great fit for ${job.experienceLevel} level`);
  }
  if (missingSkills.length > 0 && missingSkills.length <= 2) {
    reasons.push(`Only missing ${missingSkills.join(' and ')}`);
  }

  return {
    matchScore,
    skillsMatchScore,
    keywordMatchScore,
    experienceMatchScore,
    locationBonus,
    matchedSkills,
    missingSkills,
    reasons,
  };
}
