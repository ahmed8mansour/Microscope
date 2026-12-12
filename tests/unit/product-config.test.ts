import { describe, expect, it } from 'vitest';
import {
  PRODUCT,
  computeAmount,
  computeDiscount,
  computeSubtotal,
  formatAmountShort,
} from '@/lib/config/product';

describe('product config (feature 005 unit price × quantity)', () => {
  it('exposes a unit amount (not a per-order total)', () => {
    expect(PRODUCT.unitAmount).toBe(5900);
    expect(PRODUCT.currency).toBe('AUD');
  });

  it('charges the bundle price for 1, 2 and 3 microscopes', () => {
    expect([1, 2, 3].map(computeAmount)).toEqual([5900, 9900, 14900]);
    expect([1, 2, 3].map(computeDiscount)).toEqual([0, 1900, 2800]);
    expect(computeSubtotal(3)).toBe(17700);
  });

  it.each([0, 4, 100, 2.5])('has no price for quantity %p', (bad) => {
    expect(() => computeAmount(bad)).toThrow(RangeError);
  });

  it('formats a whole-dollar total without decimals', () => {
    expect(formatAmountShort(17700)).toBe('$177');
  });

  it('formats a fractional amount with two decimals', () => {
    expect(formatAmountShort(26750)).toBe('$267.50');
  });
});
