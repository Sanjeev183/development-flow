import { describe, expect, it } from 'vitest';
import { isOverdue, slaLabel, titleCase } from './format';

describe('format helpers', () => {
  it('detects overdue active incidents', () => {
    expect(
      isOverdue({
        status: 'open',
        slaDeadline: new Date(Date.now() - 60_000).toISOString(),
      })
    ).toBe(true);
  });

  it('does not mark resolved incidents overdue', () => {
    expect(
      isOverdue({
        status: 'resolved',
        slaDeadline: new Date(Date.now() - 60_000).toISOString(),
      })
    ).toBe(false);
  });

  it('returns overdue label for past deadlines', () => {
    expect(
      slaLabel({
        status: 'investigating',
        slaDeadline: new Date(Date.now() - 60_000).toISOString(),
      })
    ).toBe('Overdue');
  });

  it('titleCases strings', () => {
    expect(titleCase('critical')).toBe('Critical');
  });
});
