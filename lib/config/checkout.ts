// Order-creation rate limit, per client IP.
export const ORDER_RATE_LIMIT = {
  maxAttempts: 5,
  windowMinutes: 10,
} as const;

// Quantity selected when checkout opens.
export const DEFAULT_QUANTITY = 2;
