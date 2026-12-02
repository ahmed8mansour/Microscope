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
    expect(PRODUCT.unitAmount).toBe(6900);
    expect(PRODUCT.currency).toBe('AUD');
  });

  it('charges full price for a single unit', () => {
    expect(computeDiscount(1)).toBe(0);
    expect(computeAmount(1)).toBe(6900);
  });

  it('takes 20% off the order from 3 units, and nothing below', () => {
    expect(computeDiscount(2)).toBe(0);
    expect(computeAmount(2)).toBe(13800);
    expect(computeSubtotal(3)).toBe(20700);
    expect(computeDiscount(3)).toBe(4140);
    expect(computeAmount(3)).toBe(16560);
    expect(formatAmountShort(computeAmount(3))).toBe('$165.60');
  });

  it('formats a whole-dollar total without decimals', () => {
    expect(formatAmountShort(17700)).toBe('$177');
    expect(formatPriceShort()).toBe('$69');
  });

  it('formats a fractional amount with two decimals', () => {
    expect(formatAmountShort(26750)).toBe('$267.50');
  });
});
