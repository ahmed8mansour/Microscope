import { describe, expect, it, vi } from 'vitest';

const run = vi.fn(async () => ({ shipped: 0 }));
vi.mock('@/features/marketing/service', () => ({ runScheduledEmails: run }));

const { nextReminder } = await import('@/features/marketing/domain');
const { buildCampaignEmail, buildReminderEmail, buildShippedEmail } = await import('@/lib/email/marketing');
const { POST } = await import('@/app/api/cron/emails/route');

const now = new Date('2026-12-09T12:00:00Z');
const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000);

describe('nextReminder', () => {
  const at = (age: number, count = 0, lastAgo: number | null = null) =>
    nextReminder({ checkoutAt: ago(age), reminderCount: count, lastReminderAt: lastAgo === null ? null : ago(lastAgo) }, now);

  it('sends at 1 hour and 24 hours, then stops', () => {
    expect(at(0.5)).toBeNull();
    expect(at(1)).toBe(1);
    expect(at(23, 1, 22)).toBeNull();
    expect(at(24, 1, 23)).toBe(2);
    expect(at(30, 2, 6)).toBe('expire');
    expect(at(72)).toBe('expire');
  });

  it('never sends both reminders back to back after a late timer', () => {
    expect(at(30, 1, 1)).toBeNull();
  });
});

describe('email content', () => {
  const links = { supportUrl: 'https://wa.me/1', unsubscribe: 'https://x.test/unsubscribe?id=1' };

  it('words a failed payment differently and links back to the same bundle', () => {
    const failed = buildReminderEmail({ step: 1, paymentFailed: true, quantity: 3, ...links });
    expect(failed.subject).toBe('Your payment did not go through');
    expect(failed.html).toContain('/checkout?qty=3');
    expect(failed.html).toContain(links.unsubscribe);
    expect(failed.text).toContain(links.unsubscribe);
    expect(buildReminderEmail({ step: 1, paymentFailed: false, quantity: 3, ...links }).subject).toBe('You were nearly there');
  });

  it('escapes admin and supplier text', () => {
    const evil = '<script>x</script>';
    const campaign = buildCampaignEmail(
      { look: 'summer', subject: evil, heading: evil, message: evil, buttonLabel: evil, buttonUrl: 'https://x.test' },
      links.supportUrl,
      links.unsubscribe
    );
    const shipped = buildShippedEmail({ name: evil, orderId: '1', quantity: 1, trackingRef: evil, supportUrl: links.supportUrl });
    expect(campaign.html).not.toContain(evil);
    expect(shipped.html).not.toContain(evil);
  });
});

describe('POST /api/cron/emails', () => {
  const call = (auth?: string) =>
    POST(new Request('http://localhost/api/cron/emails', { method: 'POST', headers: auth ? { authorization: auth } : {} }));

  it('runs only with the secret', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await call('Bearer ')).status).toBe(401);
    vi.stubEnv('CRON_SECRET', 'test-secret');
    expect((await call()).status).toBe(401);
    expect((await call('Bearer wrong')).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
    expect((await call('Bearer test-secret')).status).toBe(200);
    vi.unstubAllEnvs();
  });
});
