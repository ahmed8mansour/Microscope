import { describe, expect, it, vi } from 'vitest';

// Local databases only: the timer run would mark real customers' emails as sent.
const hasDb = /@(127.0.0.1|localhost)[:/]/.test(process.env.DATABASE_URL ?? '');
const send = vi.fn();
vi.mock('@/lib/email/sendgrid', () => ({ sendEmail: send }));

describe.skipIf(!hasDb)('scheduled and campaign emails', () => {
  const stamp = Date.now();
  const hours = (n: number) => new Date(Date.now() + n * 3_600_000);
  const subjects = () => send.mock.calls.map((c) => `${c[0]}: ${c[1].subject}`);

  it('runs reminders, shipping, follow-up, unsubscribe and campaigns', async () => {
    const { eq } = await import('drizzle-orm');
    const { db } = await import('@/lib/db');
    const { emailContacts } = await import('@/lib/db/schema');
    const data = await import('@/features/marketing/data');
    const { runScheduledEmails, sendShippedOnce, sendCampaign } = await import('@/features/marketing/service');
    const { createOrFindUser, anonymizePii } = await import('@/features/checkout/data/user.repository');
    const { createOrder, updatePaymentStatus, markFulfilled } = await import('@/features/orders');
    const mine = (list: string[]) => list.filter((s) => s.includes(String(stamp)));

    const left = `left-${stamp}@example.com`;
    const failed = `failed-${stamp}@example.com`;
    const buyer = `buyer-${stamp}@example.com`;
    await data.recordCheckoutContact({ email: left.toUpperCase(), quantity: 3, marketing: true });
    await data.recordCheckoutContact({ email: failed, quantity: 1 });
    const failedUser = await createOrFindUser(failed, '+61400000000');
    await createOrder({ userId: failedUser.id, amount: 5900, currency: 'AUD', quantity: 1 });

    await runScheduledEmails();
    expect(mine(subjects())).toEqual([]);
    await runScheduledEmails(hours(2));
    await runScheduledEmails(hours(2));
    expect(mine(subjects()).sort()).toEqual([
      `${failed}: Your payment did not go through`,
      `${left}: You were nearly there`,
    ]);

    // Coming back to checkout during the cooldown starts no second sequence.
    send.mockClear();
    await data.recordCheckoutContact({ email: left, quantity: 3 });
    await runScheduledEmails(hours(3));
    expect(mine(subjects())).toEqual([]);

    // A failed send is retried on the next run.
    // Only this test's addresses fail: the database may hold other rows.
    send.mockImplementation(async (to: string) => {
      if (to.includes(String(stamp))) throw new Error('down');
    });
    expect((await runScheduledEmails(hours(25))).failed).toBeGreaterThanOrEqual(2);
    send.mockReset();
    send.mockClear();
    await runScheduledEmails(hours(26));
    expect(mine(subjects())).toHaveLength(2);
    send.mockClear();
    await runScheduledEmails(hours(50));
    expect(mine(subjects())).toEqual([]);

    // Paying cancels reminders.
    await data.recordCheckoutContact({ email: buyer, quantity: 2 });
    const user = await createOrFindUser(buyer, '+61400000001');
    const order = await createOrder({ userId: user.id, amount: 9900, currency: 'AUD', quantity: 2 });
    await updatePaymentStatus(order.id, 'success');
    await runScheduledEmails(hours(2));
    expect(mine(subjects())).toEqual([]);

    // Shipping email once; follow-up after 14 days, once.
    expect(await sendShippedOnce(order.id)).toBe(false);
    await markFulfilled(order.id);
    expect(await sendShippedOnce(order.id)).toBe(true);
    expect(await sendShippedOnce(order.id)).toBe(false);
    send.mockClear();
    await runScheduledEmails(hours(13 * 24));
    expect(mine(subjects())).toEqual([]);
    await runScheduledEmails(hours(15 * 24));
    await runScheduledEmails(hours(15 * 24));
    expect(mine(subjects())).toEqual([`${buyer}: Has your Field Microscope arrived?`]);

    // Campaigns reach opted-in addresses until they unsubscribe.
    const campaign = { look: 'camp' as const, subject: 'Sale', heading: 'Sale', message: 'Hi', buttonLabel: 'Go', buttonUrl: 'https://x.test' };
    send.mockClear();
    await sendCampaign(campaign);
    expect(mine(subjects())).toEqual([`${left}: Sale`]);
    const [contact] = await db.select().from(emailContacts).where(eq(emailContacts.email, left));
    await data.unsubscribe(contact.id);
    await data.recordCheckoutContact({ email: left, quantity: 1, marketing: true });
    send.mockClear();
    await sendCampaign(campaign);
    expect(mine(subjects())).toEqual([]);

    await anonymizePii(user.id);
    expect(await db.select().from(emailContacts).where(eq(emailContacts.email, buyer))).toEqual([]);
  });
});
