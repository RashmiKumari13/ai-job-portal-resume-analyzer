import { describe, it, expect } from 'vitest';
import { formatSalary, formatFileSize, getStatusVariant, prettyStatus } from './format';

describe('Client format utilities', () => {
  it('formats salary ranges cleanly', () => {
    expect(formatSalary(120000, 150000, 'USD')).toBe('$120k – $150k');
    expect(formatSalary(undefined, undefined)).toBe('Competitive');
  });

  it('formats file sizes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });

  it('maps statuses to badge variants and labels', () => {
    expect(getStatusVariant('shortlisted')).toBe('success');
    expect(getStatusVariant('interview')).toBe('info');
    expect(getStatusVariant('rejected')).toBe('danger');
    expect(prettyStatus('under_review')).toBe('Under Review');
  });
});
