import { REMINDER_AFTER_HOURS, REMINDER_EXPIRY_HOURS } from '@/lib/config/emails';

const HOUR = 60 * 60 * 1000;

export type ReminderAction = 1 | 2 | 'expire' | null;

export function nextReminder(
  contact: { checkoutAt: Date; reminderCount: number; lastReminderAt: Date | null },
  now: Date
): ReminderAction {
  const age = (now.getTime() - contact.checkoutAt.getTime()) / HOUR;
  if (age >= REMINDER_EXPIRY_HOURS) return 'expire';
  const [first, second] = REMINDER_AFTER_HOURS;
  if (contact.reminderCount === 0) return age >= first ? 1 : null;
  if (contact.reminderCount === 1) {
    // A late timer must not send both reminders back to back.
    const gap = contact.lastReminderAt ? (now.getTime() - contact.lastReminderAt.getTime()) / HOUR : 0;
    return age >= second && gap >= 12 ? 2 : null;
  }
  return 'expire';
}
