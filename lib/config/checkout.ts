// Order-creation rate limit, per client IP.
export const ORDER_RATE_LIMIT = {
  maxAttempts: 5,
  windowMinutes: 10,
} as const;

// Quantity selected when checkout opens.
export const DEFAULT_QUANTITY = 2;

// The `?qty=` a homepage buy link carries; anything else gets the default.
export function quantityFromParam(value: string | null): number {
  return value === '1' || value === '2' || value === '3' ? Number(value) : DEFAULT_QUANTITY;
}
