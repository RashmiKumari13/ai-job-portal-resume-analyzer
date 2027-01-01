import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import {
  ParsedResumeData,
  SKILL_TAXONOMY,
  RESUME_SECTION_PATTERNS,
} from '@careerpilot/shared';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  const matched = new Set<string>();

  for (const entry of SKILL_TAXONOMY) {
    for (const alias of entry.aliases) {
      const escaped = escapeRegex(alias);
      // Use non-alphanumeric boundary checks so symbols like C#, .NET, Next.js, Node.js, CI/CD work reliably
      const regex = new RegExp(`(^|[^a-z0-9+#.])${escaped}([^a-z0-9+#]|$)`, 'i');
      if (regex.test(lower)) {
        matched.add(entry.canonical);
        break;
      }
    }
  }

  return Array.from(matched).sort((a, b) => a.localeCompare(b));
}

export function detectSections(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const found = new Set<string>();

  for (const line of lines) {
    // Section headers are normally short lines without trailing periods
    if (line.length > 52) continue;
    const normalized = line
      .toLowerCase()
      .replace(/[:\-–—•|_*#]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    for (const [sectionKey, patterns] of Object.entries(RESUME_SECTION_PATTERNS)) {
      if (
        patterns.some(
          (pattern) =>
            normalized === pattern ||
            normalized.startsWith(`${pattern} `) ||
            normalized.endsWith(` ${pattern}`),
        )
      ) {
        found.add(sectionKey);
      }
    }
  }

  return Array.from(found);
}

function extractSectionLines(text: string, targetSection: string, maxLines = 8): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const patterns = RESUME_SECTION_PATTERNS[targetSection] || [];
  const allPatterns = Object.values(RESUME_SECTION_PATTERNS).flat();

  let capturing = false;
  const collected: string[] = [];

  for (const line of lines) {
    const normalized = line
      .toLowerCase()
      .replace(/[:\-–—•|_*#]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const isHeader = line.length <= 48 && allPatterns.some((p) => normalized === p);
    const isTargetHeader = line.length <= 48 && patterns.some((p) => normalized === p || normalized.startsWith(`${p} `));

    if (isTargetHeader) {
      capturing = true;
      continue;
    }
    if (capturing && isHeader) {
      break;
    }
    if (capturing) {
      collected.push(line);
      if (collected.length >= maxLines) break;
    }
  }

  return collected;
}

export function parseResumeText(rawText: string): ParsedResumeData {
  const cleaned = rawText.replace(/\u0000/g, '').trim();
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const emailMatch = cleaned.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = cleaned.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/);
  const linkMatches =
    cleaned.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com\/in\/[^\s,;)]+|github\.com\/[^\s,;)]+|gitlab\.com\/[^\s,;)]+|[a-zA-Z0-9-]+\.(?:dev|io|me|vercel\.app|netlify\.app)(?:\/[^\s,;)]*)?)/gi) ||
    [];

  const uniqueLinks = Array.from(
    new Set(
      linkMatches.map((l) =>
        l.replace(/[.,;)]+$/, '').startsWith('http')
          ? l.replace(/[.,;)]+$/, '')
          : `https://${l.replace(/[.,;)]+$/, '')}`,
      ),
    ),
  ).slice(0, 6);

  const words = cleaned.split(/\s+/).filter(Boolean);
  const bulletCount = lines.filter((l) => /^[•\-*▪◦▸→]/.test(l) || /^\d+[.)]\s/.test(l)).length;
  const quantifiedMatches = cleaned.match(
    /\b\d+(?:\.\d+)?%|\$\d[\d,.]*[kKmMbB]?|\b\d+\+?\s*(?:users|clients|requests|ms|x|times|projects|engineers|members|days|hours|months|years|percent|records|transactions|endpoints|apis|features)\b/gi,
  );

  return {
    email: emailMatch ? emailMatch[0] : undefined,
    phone: phoneMatch ? phoneMatch[0].trim() : undefined,
    links: uniqueLinks,
    skills: extractSkillsFromText(cleaned),
    sections: detectSections(cleaned),
    education: extractSectionLines(cleaned, 'education', 6),
    experience: extractSectionLines(cleaned, 'experience', 10),
    wordCount: words.length,
    bulletCount,
    quantifiedAchievements: quantifiedMatches ? quantifiedMatches.length : 0,
  };
}

export async function extractTextFromFile(filePath: string, originalName: string): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = await fs.promises.readFile(filePath);
  return extractTextFromBuffer(buffer, ext);
}

export async function extractTextFromBuffer(buffer: Buffer, ext: string): Promise<string> {
  const normalizedExt = ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`;

  if (normalizedExt === '.pdf') {
    const data = await pdfParse(buffer);
    return (data.text || '').trim();
  }

  if (normalizedExt === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').trim();
  }

  if (normalizedExt === '.txt') {
    return buffer.toString('utf-8').trim();
  }

  throw new Error(`Unsupported resume format: ${normalizedExt}`);
}
