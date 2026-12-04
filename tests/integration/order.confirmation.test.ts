import { afterAll, describe, expect, it, vi } from 'vitest';

const hasDb = Boolean(process.env.DATABASE_URL);

const send = vi.fn();
const notify = vi.fn().mockRejectedValue(new Error('owner mail down'));
vi.mock('@/lib/email/sendgrid', () => ({ sendOrderConfirmationEmail: send, sendOwnerNotificationEmail: notify }));

describe.skipIf(!hasDb)('sendConfirmationOnce', () => {
  const orderIds: string[] = [];
  const userIds: string[] = [];

  afterAll(async () => {
    if (!hasDb) return;
    const { db } = await import('@/lib/db');
    const { orders, users } = await import('@/lib/db/schema');
    const { inArray } = await import('drizzle-orm');
    if (orderIds.length) await db.delete(orders).where(inArray(orders.id, orderIds));
    if (userIds.length) await db.delete(users).where(inArray(users.id, userIds));
  });

  it('sends once when called twice, and retries after a failed send', async () => {
    const { createOrFindUser } = await import('@/features/checkout/data/user.repository');
    const { createOrder } = await import('@/features/orders');
    const { sendConfirmationOnce } = await import('@/features/orders/confirmation');

    const user = await createOrFindUser(`confirm-${Date.now()}@example.com`, '+15551234567');
    userIds.push(user.id);
    const order = await createOrder({ userId: user.id, amount: 5900, currency: 'AUD', quantity: 1 });
    orderIds.push(order.id);

    send.mockRejectedValueOnce(new Error('smtp down'));
    await expect(sendConfirmationOnce(order.id)).rejects.toThrow('smtp down');

    await Promise.all([sendConfirmationOnce(order.id), sendConfirmationOnce(order.id)]);
    expect(send).toHaveBeenCalledTimes(2); // the failed one + exactly one success
    expect(notify).toHaveBeenCalledTimes(1); // its failure did not release the claim
  });
});
