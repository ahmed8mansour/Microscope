import 'server-only';

import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { getUserById } from '@/features/checkout/data/user.repository';
import { getByOrderId } from '@/features/shipping/data/shipping-address.repository';
import { sendOrderConfirmationEmail } from '@/lib/email/sendgrid';
import { getWhatsAppSupportUrl } from '@/lib/config/support';

// Sends the confirmation email for a paid order at most once. The webhook and
// the confirm route both reconcile the same payment, so the send is claimed
// with a conditional update first. A failed send releases the claim so a later
// reconcile can retry.
export async function sendConfirmationOnce(orderId: string): Promise<void> {
  const [claimed] = await db
    .update(orders)
    .set({ confirmationSentAt: new Date() })
    .where(and(eq(orders.id, orderId), isNull(orders.confirmationSentAt)))
    .returning();
  if (!claimed) return;

  try {
    const user = await getUserById(claimed.userId);
    if (!user?.email) return; // anonymized — nothing to send to
    await sendOrderConfirmationEmail(user.email, {
      orderId: claimed.id,
      quantity: claimed.quantity,
      amount: claimed.amount,
      currency: claimed.currency,
      address: await getByOrderId(claimed.id),
      supportUrl: getWhatsAppSupportUrl(),
    });
  } catch (err) {
    await db.update(orders).set({ confirmationSentAt: null }).where(eq(orders.id, orderId));
    throw err;
  }
}
