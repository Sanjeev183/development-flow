import { describe, expect, it } from 'vitest';

/** Mirror of backend SEVERITY_RANK for UI expectations */
const SEVERITY_RANK = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

describe('severity display order contract', () => {
  it('ranks Critical above High, Medium, and Low', () => {
    expect(SEVERITY_RANK.critical).toBeGreaterThan(SEVERITY_RANK.high);
    expect(SEVERITY_RANK.high).toBeGreaterThan(SEVERITY_RANK.medium);
    expect(SEVERITY_RANK.medium).toBeGreaterThan(SEVERITY_RANK.low);
  });
});
