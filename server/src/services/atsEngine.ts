import {
  AtsBreakdown,
  AtsSuggestion,
  ParsedResumeData,
  ACTION_VERBS,
} from '@careerpilot/shared';
import { extractSkillsFromText } from './resumeParser';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'your',
  'about', 'into', 'more', 'other', 'than', 'then', 'them', 'been', 'were',
  'would', 'could', 'should', 'their', 'there', 'which', 'when', 'where',
  'while', 'what', 'also', 'such', 'over', 'both', 'each', 'some', 'very',
  'using', 'used', 'work', 'working', 'experience', 'team', 'teams', 'role',
  'strong', 'skills', 'ability', 'including', 'within', 'across', 'must',
  'plus', 'preferred', 'required', 'requirements', 'responsibilities', 'years',
  'year', 'company', 'looking', 'ideal', 'candidate', 'join', 'build', 'help',
  'make', 'good', 'great', 'high', 'well', 'best', 'you', 'our', 'are', 'not',
  'but', 'all', 'can', 'has', 'was', 'who', 'how', 'why', 'job', 'position',
  'opportunity', 'full', 'time', 'part', 'remote', 'hybrid', 'onsite',
]);

export interface JobContextForAts {
  title: string;
  description: string;
  requirements?: string[];
  responsibilities?: string[];
  skills?: string[];
}

export interface DeterministicAtsResult {
  overallScore: number;
  breakdown: AtsBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  detectedSections: string[];
  missingSections: string[];
  suggestions: AtsSuggestion[];
  summaryText: string;
}

const CORE_SECTIONS = ['summary', 'experience', 'education', 'skills', 'projects'];
const OPTIONAL_SECTIONS = ['certifications'];

const GENERAL_TECH_BENCHMARK_KEYWORDS = [
  'architecture', 'scalability', 'performance', 'testing', 'deployment',
  'api', 'database', 'security', 'collaboration', 'agile', 'cloud',
  'optimization', 'documentation', 'monitoring', 'debugging', 'automation',
];

function extractImportantKeywords(text: string, limit = 24): string[] {
  const counts = new Map<string, number>();
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\-\s]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9+#]+$/g, ''))
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  for (const token of tokens) {
    counts.set(token, (counts.get(token) || 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word);
}

function clamp(num: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function analyzeResumeDeterministically(
  rawText: string,
  parsed: ParsedResumeData,
  job?: JobContextForAts | null,
): DeterministicAtsResult {
  const lowerText = rawText.toLowerCase();
  const resumeSkills = parsed.skills.length > 0 ? parsed.skills : extractSkillsFromText(rawText);
  const resumeSkillSet = new Set(resumeSkills.map((s) => s.toLowerCase()));

  // 1. Skills Score
  let matchedSkills: string[] = [];
  let missingSkills: string[] = [];
  let skillsScore = 0;

  if (job) {
    const jobText = [
      job.title,
      job.description,
      ...(job.requirements || []),
      ...(job.responsibilities || []),
      ...(job.skills || []),
    ].join('\n');

    const targetSkillsSet = new Set<string>();
    for (const s of job.skills || []) {
      const normalized = s.trim();
      if (normalized) targetSkillsSet.add(normalized);
    }
    for (const detected of extractSkillsFromText(jobText)) {
      const alreadyHas = Array.from(targetSkillsSet).some(
        (existing) => existing.toLowerCase() === detected.toLowerCase(),
      );
      if (!alreadyHas) targetSkillsSet.add(detected);
    }

    const targetSkills = Array.from(targetSkillsSet);
    for (const skill of targetSkills) {
      if (resumeSkillSet.has(skill.toLowerCase()) || lowerText.includes(skill.toLowerCase())) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }

    skillsScore =
      targetSkills.length > 0
        ? clamp((matchedSkills.length / targetSkills.length) * 100)
        : clamp(Math.min(resumeSkills.length * 10, 100));
  } else {
    matchedSkills = resumeSkills;
    missingSkills = [];
    // General ATS evaluation rewards a broad, credible skill set (10+ skills -> ~90-100)
    if (resumeSkills.length >= 12) skillsScore = 96;
    else if (resumeSkills.length >= 9) skillsScore = 88;
    else if (resumeSkills.length >= 6) skillsScore = 76;
    else if (resumeSkills.length >= 3) skillsScore = 58;
    else skillsScore = resumeSkills.length * 18;
  }

  // 2. Keyword Score
  let targetKeywords: string[] = [];
  if (job) {
    const jobCombined = [
      job.title,
      job.description,
      ...(job.requirements || []),
      ...(job.responsibilities || []),
    ].join(' ');
    targetKeywords = extractImportantKeywords(jobCombined, 22);
  } else {
    targetKeywords = GENERAL_TECH_BENCHMARK_KEYWORDS;
  }

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];
  for (const kw of targetKeywords) {
    if (lowerText.includes(kw.toLowerCase())) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const keywordScore =
    targetKeywords.length > 0
      ? clamp(
          job
            ? (matchedKeywords.length / targetKeywords.length) * 100
            : Math.min(100, (matchedKeywords.length / Math.max(8, targetKeywords.length * 0.55)) * 100),
        )
      : 70;

  // 3. Section Completeness Score
  const detectedSet = new Set(parsed.sections.map((s) => s.toLowerCase()));
  const detectedSections = [...CORE_SECTIONS, ...OPTIONAL_SECTIONS].filter((s) => detectedSet.has(s));
  const missingSections = CORE_SECTIONS.filter((s) => !detectedSet.has(s));

  const coreMatchedCount = CORE_SECTIONS.length - missingSections.length;
  const bonusCert = detectedSet.has('certifications') ? 8 : 0;
  const sectionScore = clamp((coreMatchedCount / CORE_SECTIONS.length) * 92 + bonusCert);

  // 4. Formatting & Readability Score
  let formattingScore = 0;
  // Contact info (35 pts)
  if (parsed.email) formattingScore += 15;
  if (parsed.phone) formattingScore += 10;
  if (parsed.links.length > 0) formattingScore += 10;

  // Ideal length (35 pts): 250-950 words is sweet spot for 1-2 page resumes
  const wc = parsed.wordCount;
  if (wc >= 280 && wc <= 950) formattingScore += 35;
  else if ((wc >= 180 && wc < 280) || (wc > 950 && wc <= 1250)) formattingScore += 24;
  else if (wc >= 100) formattingScore += 14;
  else formattingScore += 5;

  // Bullet points & structure (30 pts)
  if (parsed.bulletCount >= 8) formattingScore += 30;
  else if (parsed.bulletCount >= 4) formattingScore += 22;
  else if (parsed.bulletCount >= 1) formattingScore += 12;
  else formattingScore += 4;

  formattingScore = clamp(formattingScore);

  // 5. Impact & Action Verbs Score
  const verbsFound = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${verb}\\b`, 'i').test(lowerText),
  );
  const verbScore = Math.min(50, verbsFound.length * 7);
  const metricScore = Math.min(50, parsed.quantifiedAchievements * 12);
  const impactScore = clamp(verbScore + metricScore);

  // Weighted Overall Score
  const weights = job
    ? { skills: 0.34, keyword: 0.24, section: 0.16, formatting: 0.13, impact: 0.13 }
    : { skills: 0.25, keyword: 0.17, section: 0.23, formatting: 0.18, impact: 0.17 };

  const overallScore = clamp(
    skillsScore * weights.skills +
      keywordScore * weights.keyword +
      sectionScore * weights.section +
      formattingScore * weights.formatting +
      impactScore * weights.impact,
  );

  // 6. Actionable Suggestions
  const suggestions: AtsSuggestion[] = [];

  if (job && missingSkills.length > 0) {
    suggestions.push({
      category: 'skills',
      priority: 'high',
      title: `Add ${Math.min(missingSkills.length, 5)} missing job-relevant skills`,
      description: `This role looks for: ${missingSkills.slice(0, 6).join(', ')}. Include the ones you genuinely have in your Skills section and work experience bullets.`,
    });
  } else if (!job && resumeSkills.length < 8) {
    suggestions.push({
      category: 'skills',
      priority: 'high',
      title: 'Expand your technical & core skills section',
      description: `Only ${resumeSkills.length} recognized skills were detected. Group relevant languages, frameworks, tools, and methodologies clearly so ATS scanners index them accurately.`,
    });
  }

  if (missingKeywords.length > 0) {
    suggestions.push({
      category: 'keywords',
      priority: keywordScore < 55 ? 'high' : 'medium',
      title: 'Improve keyword alignment',
      description: `Consider naturally weaving in high-value keywords such as: ${missingKeywords.slice(0, 8).join(', ')}.`,
    });
  }

  if (missingSections.length > 0) {
    suggestions.push({
      category: 'sections',
      priority: 'high',
      title: `Add missing standard section${missingSections.length > 1 ? 's' : ''}`,
      description: `Standard ATS parsers expect clearly titled sections. Missing: ${missingSections
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join(', ')}.`,
    });
  }

  if (parsed.quantifiedAchievements < 3) {
    suggestions.push({
      category: 'impact',
      priority: 'high',
      title: 'Quantify your achievements with metrics',
      description:
        'Only ' +
        parsed.quantifiedAchievements +
        ' measurable metrics were detected. Add concrete outcomes (e.g., "reduced API latency by 38%", "served 12,000+ monthly users", "saved 10 hours/week").',
    });
  }

  if (verbsFound.length < 5) {
    suggestions.push({
      category: 'impact',
      priority: 'medium',
      title: 'Start bullets with strong action verbs',
      description:
        'Lead each accomplishment with high-impact verbs like Architected, Automated, Built, Delivered, Optimized, Reduced, or Scaled.',
    });
  }

  if (!parsed.email || !parsed.phone || parsed.links.length === 0) {
    const missingContact: string[] = [];
    if (!parsed.email) missingContact.push('email address');
    if (!parsed.phone) missingContact.push('phone number');
    if (parsed.links.length === 0) missingContact.push('LinkedIn/GitHub/portfolio link');
    suggestions.push({
      category: 'formatting',
      priority: 'medium',
      title: 'Complete your contact header',
      description: `Ensure your header includes your ${missingContact.join(', ')} in plain text (avoid placing contact info inside images or text boxes).`,
    });
  }

  if (parsed.wordCount < 250) {
    suggestions.push({
      category: 'formatting',
      priority: 'medium',
      title: 'Add more detail to your experience and projects',
      description: `Your resume is ${parsed.wordCount} words. Most strong 1-page technical resumes fall between 350 and 750 words.`,
    });
  } else if (parsed.wordCount > 1050) {
    suggestions.push({
      category: 'formatting',
      priority: 'low',
      title: 'Tighten resume length for faster scanning',
      description: `Your resume is ${parsed.wordCount} words. Trim outdated or redundant bullets so recruiters can scan your top impact within 10 seconds.`,
    });
  }

  if (parsed.bulletCount < 5) {
    suggestions.push({
      category: 'formatting',
      priority: 'medium',
      title: 'Use concise bullet points instead of dense paragraphs',
      description:
        'Bullet points make responsibilities and outcomes much easier for both ATS parsers and hiring managers to scan.',
    });
  }

  if (!detectedSet.has('certifications')) {
    suggestions.push({
      category: 'sections',
      priority: 'low',
      title: 'Optionally include certifications or awards',
      description:
        'Adding relevant cloud, security, or technical certifications can strengthen credibility and break ties between similar candidates.',
    });
  }

  const grade =
    overallScore >= 85
      ? 'strong'
      : overallScore >= 70
        ? 'solid'
        : overallScore >= 50
          ? 'developing'
          : 'needs focused improvement';

  const summaryText = job
    ? `Your resume achieved a ${overallScore}/100 ATS compatibility score (${grade}) against "${job.title}". It matched ${matchedSkills.length} of ${matchedSkills.length + missingSkills.length} detected job skills and ${matchedKeywords.length} key terms. ${suggestions[0] ? `Top priority: ${suggestions[0].title}.` : 'Keep tailoring bullet metrics to each application.'}`
    : `Your resume achieved a ${overallScore}/100 general ATS readiness score (${grade}). We detected ${resumeSkills.length} recognized skills, ${detectedSections.length} standard sections, and ${parsed.quantifiedAchievements} quantified impact metrics. ${suggestions[0] ? `Top priority: ${suggestions[0].title}.` : 'Try analyzing it against a specific job posting for targeted feedback.'}`;

  return {
    overallScore,
    breakdown: {
      keywordScore,
      skillsScore,
      sectionScore,
      formattingScore,
      impactScore,
    },
    matchedSkills,
    missingSkills: missingSkills.slice(0, 20),
    matchedKeywords: matchedKeywords.slice(0, 20),
    missingKeywords: missingKeywords.slice(0, 20),
    detectedSections,
    missingSections,
    suggestions: suggestions.slice(0, 8),
    summaryText,
  };
}
