import { env } from '../config/env';
import { DeterministicAtsResult, JobContextForAts } from './atsEngine';

interface GeminiEnhanceResponse {
  summary: string;
  enhanced: boolean;
  engine: 'deterministic' | 'deterministic+gemini';
}

export async function enhanceAtsWithGemini(
  deterministic: DeterministicAtsResult,
  job?: JobContextForAts | null,
): Promise<GeminiEnhanceResponse> {
  if (!env.GEMINI_API_KEY) {
    return {
      summary: deterministic.summaryText,
      enhanced: false,
      engine: 'deterministic',
    };
  }

  try {
    const prompt = [
      'You are an expert technical recruiter and ATS resume coach.',
      'Write a concise, encouraging, high-signal 3-4 sentence executive review of this resume analysis.',
      'Highlight the strongest signal, the single biggest gap, and one concrete rewrite tip.',
      `Overall ATS Score: ${deterministic.overallScore}/100`,
      `Target Job: ${job ? job.title : 'General ATS readiness'}`,
      `Matched Skills: ${deterministic.matchedSkills.slice(0, 12).join(', ') || 'None'}`,
      `Missing Skills: ${deterministic.missingSkills.slice(0, 10).join(', ') || 'None'}`,
      `Missing Sections: ${deterministic.missingSections.join(', ') || 'None'}`,
      `Breakdown: Skills ${deterministic.breakdown.skillsScore}, Keywords ${deterministic.breakdown.keywordScore}, Sections ${deterministic.breakdown.sectionScore}, Formatting ${deterministic.breakdown.formattingScore}, Impact ${deterministic.breakdown.impactScore}.`,
      'Return plain text only (no markdown headings).',
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 250 },
        }),
      });

      if (!response.ok) {
        return {
          summary: deterministic.summaryText,
          enhanced: false,
          engine: 'deterministic',
        };
      }

      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) {
        return {
          summary: deterministic.summaryText,
          enhanced: false,
          engine: 'deterministic',
        };
      }

      return {
        summary: text,
        enhanced: true,
        engine: 'deterministic+gemini',
      };
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return {
      summary: deterministic.summaryText,
      enhanced: false,
      engine: 'deterministic',
    };
  }
}
