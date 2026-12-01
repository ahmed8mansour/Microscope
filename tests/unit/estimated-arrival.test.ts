import { describe, expect, it } from 'vitest';
import { estimatedArrival } from '@/lib/config/shipping';

describe('estimatedArrival', () => {
  it('counts 7 business days and skips weekends', () => {
    // Tue 1 Dec 2026 -> Thu 10 Dec; Sat 5 Dec -> Tue 15 Dec
    expect(estimatedArrival(new Date(2026, 11, 1)).getDate()).toBe(10);
    expect(estimatedArrival(new Date(2026, 11, 5)).getDate()).toBe(15);
  });
});
