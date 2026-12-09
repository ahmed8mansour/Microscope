import 'server-only';

import { and, eq, gt, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { emailContacts, orders, users } from '@/lib/db/schema';
import { FOLLOWUP_AFTER_DAYS, FOLLOWUP_EXPIRY_DAYS, REMINDER_AFTER_HOURS } from '@/lib/config/emails';
import { getWhatsAppSupportUrl } from '@/lib/config/support';
import { getUserById } from '@/features/checkout/data/user.repository';
import { getByOrderId } from '@/features/shipping/data/shipping-address.repository';
import {
  buildCampaignEmail,
  buildFollowupEmail,
  buildReminderEmail,
  buildShippedEmail,
  unsubscribeUrl,
  type Campaign,
} from '@/lib/email/marketing';
import { sendEmail } from '@/lib/email/sendgrid';
import { ensureContact, listSubscribers } from './data';
import { nextReminder } from './domain';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const firstName = async (orderId: string) =>
  (await getByOrderId(orderId))?.recipientName.trim().split(/\s+/)[0] ?? '';

// Each send claims its column first, so overlapping runs cannot email twice. A
// failed send releases the claim and the next timer run retries.
export async function sendShippedOnce(orderId: string): Promise<boolean> {
  const [order] = await db
    .update(orders)
    .set({ shippedEmailSentAt: new Date() })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.paymentStatus, 'success'),
        isNotNull(orders.fulfilledAt),
        isNull(orders.shippedEmailSentAt)
      )
    )
    .returning();
  if (!order) return false;
  try {
    const user = await getUserById(order.userId);
    if (!user?.email) return false;
    await sendEmail(
      user.email,
      buildShippedEmail({
        name: await firstName(order.id),
        orderId: order.id,
        quantity: order.quantity,
        trackingRef: order.supplierTrackingRef,
        supportUrl: getWhatsAppSupportUrl(),
      })
    );
    return true;
  } catch (err) {
    await db.update(orders).set({ shippedEmailSentAt: null }).where(eq(orders.id, orderId));
    throw err;
  }
}

async function sendFollowupOnce(orderId: string): Promise<boolean> {
  const [order] = await db
    .update(orders)
    .set({ followupEmailSentAt: new Date() })
    .where(and(eq(orders.id, orderId), isNull(orders.followupEmailSentAt)))
    .returning();
  if (!order) return false;
  try {
    const user = await getUserById(order.userId);
    if (!user?.email) return false;
    const contact = await ensureContact(user.email);
    if (contact.unsubscribedAt) return false;
    const unsubscribe = unsubscribeUrl(contact.id);
    await sendEmail(
      user.email,
      buildFollowupEmail({ name: await firstName(order.id), supportUrl: getWhatsAppSupportUrl(), unsubscribe }),
      unsubscribe
    );
    return true;
  } catch (err) {
    await db.update(orders).set({ followupEmailSentAt: null }).where(eq(orders.id, orderId));
    throw err;
  }
}

type Contact = typeof emailContacts.$inferSelect;

async function remind(contact: Contact & { checkoutAt: Date }, now: Date): Promise<boolean> {
  // An hour of slack: Pay can create the order just before the address is recorded.
  const since = new Date(contact.checkoutAt.getTime() - HOUR);
  const recent = await db
    .select({ status: orders.paymentStatus, paidAt: orders.paidAt, createdAt: orders.createdAt })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .where(sql`lower(${users.email}) = ${contact.email}`);
  const paid = recent.some((o) => o.paidAt && o.paidAt >= since);
  const step = paid ? 'expire' : nextReminder(contact, now);
  if (step === null) return false;
  if (step === 'expire') {
    await db.update(emailContacts).set({ checkoutAt: null }).where(eq(emailContacts.id, contact.id));
    return false;
  }

  const [claimed] = await db
    .update(emailContacts)
    .set({ reminderCount: step, lastReminderAt: now })
    .where(and(eq(emailContacts.id, contact.id), eq(emailContacts.reminderCount, contact.reminderCount)))
    .returning();
  if (!claimed) return false;
  try {
    const unsubscribe = unsubscribeUrl(contact.id);
    await sendEmail(
      contact.email,
      buildReminderEmail({
        step,
        paymentFailed: recent.some((o) => o.createdAt >= since && o.status !== 'success'),
        quantity: contact.quantity,
        supportUrl: getWhatsAppSupportUrl(),
        unsubscribe,
      }),
      unsubscribe
    );
    return true;
  } catch (err) {
    await db
      .update(emailContacts)
      .set({ reminderCount: contact.reminderCount, lastReminderAt: contact.lastReminderAt })
      .where(eq(emailContacts.id, contact.id));
    throw err;
  }
}

// One timer run: unsent shipping emails, follow-ups and checkout reminders.
// shortcut: 100 of each per run, queue them if an hourly run ever fills up.
export async function runScheduledEmails(now = new Date()) {
  const result = { shipped: 0, followups: 0, reminders: 0, failed: 0 };
  const attempt = async (key: 'shipped' | 'followups' | 'reminders', send: () => Promise<boolean>) => {
    try {
      if (await send()) result[key] += 1;
    } catch (err) {
      result.failed += 1;
      console.error(`[emails] ${key} send failed:`, err);
    }
  };
  const oldest = new Date(now.getTime() - FOLLOWUP_EXPIRY_DAYS * DAY);

  const unsent = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(eq(orders.paymentStatus, 'success'), isNull(orders.shippedEmailSentAt), gt(orders.fulfilledAt, oldest))
    )
    .limit(100);
  for (const o of unsent) await attempt('shipped', () => sendShippedOnce(o.id));

  const due = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.paymentStatus, 'success'),
        isNull(orders.followupEmailSentAt),
        gt(orders.fulfilledAt, oldest),
        lte(orders.fulfilledAt, new Date(now.getTime() - FOLLOWUP_AFTER_DAYS * DAY))
      )
    )
    .limit(100);
  for (const o of due) await attempt('followups', () => sendFollowupOnce(o.id));

  const waiting = await db
    .select()
    .from(emailContacts)
    .where(
      and(
        isNull(emailContacts.unsubscribedAt),
        lte(emailContacts.checkoutAt, new Date(now.getTime() - REMINDER_AFTER_HOURS[0] * HOUR))
      )
    )
    .orderBy(emailContacts.checkoutAt)
    .limit(100);
  for (const c of waiting) {
    await attempt('reminders', () => remind({ ...c, checkoutAt: c.checkoutAt as Date }, now));
  }

  return result;
}

// Sends the admin's campaign to every subscriber, or only to `testTo`.
// shortcut: sends in batches inside one request, move to a queue or SendGrid
// Marketing before the list passes about 1,000.
export async function sendCampaign(campaign: Campaign, testTo?: string) {
  const supportUrl = getWhatsAppSupportUrl();
  const recipients = testTo ? [{ id: 'test', email: testTo }] : await listSubscribers();
  let sent = 0;
  for (let i = 0; i < recipients.length; i += 10) {
    const results = await Promise.allSettled(
      recipients.slice(i, i + 10).map((r) => {
        const unsubscribe = unsubscribeUrl(r.id);
        return sendEmail(r.email, buildCampaignEmail(campaign, supportUrl, unsubscribe), unsubscribe);
      })
    );
    sent += results.filter((r) => r.status === 'fulfilled').length;
  }
  return { sent, failed: recipients.length - sent };
}
