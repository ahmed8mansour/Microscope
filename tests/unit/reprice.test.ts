import { describe, expect, it } from 'vitest';
import { quantitySchema } from '@/features/orders/schemas/order.schema';

describe('quantitySchema', () => {
  it('accepts positive integers with no upper cap', () => {
    expect(quantitySchema.parse(1)).toBe(1);
    expect(quantitySchema.parse(9999)).toBe(9999);
  });

  it.each([0, -1, 2.5, Number.NaN])('rejects %p', (bad) => {
    expect(() => quantitySchema.parse(bad)).toThrow();
  });
});
