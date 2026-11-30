import { describe, expect, it } from 'vitest';
import {
  PRODUCT,
  computeAmount,
  computeDiscount,
  computeSubtotal,
  formatAmountShort,
  formatPriceShort,
} from '@/lib/config/product';

describe('product config (feature 005 unit price × quantity)', () => {
  it('exposes a unit amount (not a per-order total)', () => {
    expect(PRODUCT.unitAmount).toBe(5900);
    expect(PRODUCT.currency).toBe('AUD');
  });

  it('charges full price for a single unit', () => {
    expect(computeDiscount(1)).toBe(0);
    expect(computeAmount(1)).toBe(5900);
  });

  it('takes 10% off the order from 2 units', () => {
    expect(computeSubtotal(2)).toBe(11800);
    expect(computeDiscount(2)).toBe(1180);
    expect(computeAmount(2)).toBe(10620);
    expect(computeAmount(3)).toBe(15930);
    expect(formatAmountShort(computeAmount(2))).toBe('$106.20');
  });

  it('formats a whole-dollar total without decimals', () => {
    expect(formatAmountShort(17700)).toBe('$177');
    expect(formatPriceShort()).toBe('$59');
  });

  it('formats a fractional amount with two decimals', () => {
    expect(formatAmountShort(26750)).toBe('$267.50');
  });
});
