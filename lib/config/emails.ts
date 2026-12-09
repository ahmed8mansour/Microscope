// When the automatic emails fire. Change the timings here.

// Unfinished checkout: first and second reminder, hours after the customer left.
export const REMINDER_AFTER_HOURS = [1, 24] as const;
// Older than this, an unfinished checkout is dropped without further email.
export const REMINDER_EXPIRY_HOURS = 72;
// After a reminder, the same address starts no new sequence for this long.
export const REMINDER_COOLDOWN_DAYS = 7;

// Follow-up check-in, days after the order is marked fulfilled.
export const FOLLOWUP_AFTER_DAYS = 14;
// Never send a follow-up for an order fulfilled longer ago than this.
export const FOLLOWUP_EXPIRY_DAYS = 30;
