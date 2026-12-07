import 'server-only';

import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/lib/db';
import { orders } from '@/lib/db/schema';
import { getUserById } from '@/features/checkout/data/user.repository';
import { getByOrderId } from '@/features/shipping/data/shipping-address.repository';
import { sendOrderConfirmationEmail, sendOwnerNotificationEmail } from '@/lib/email/sendgrid';
import { getWhatsAppSupportUrl } from '@/lib/config/support';
import { issueVoucher } from '@/features/vouchers/service';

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
    // A voucher problem must not cost the customer their confirmation.
    let voucher = null;
    try {
      voucher = await issueVoucher(claimed);
    } catch (voucherErr) {
      console.error('[orders] voucher not issued (non-fatal):', voucherErr);
    }
    const details = {
      voucher,
      orderId: claimed.id,
      quantity: claimed.quantity,
      amount: claimed.amount,
      currency: claimed.currency,
      address: await getByOrderId(claimed.id),
      supportUrl: getWhatsAppSupportUrl(),
    };
    await sendOrderConfirmationEmail(user.email, details);
    // Own try: a failure here must not release the claim and re-email the customer.
    try {
      await sendOwnerNotificationEmail(details, { email: user.email, whatsapp: user.whatsapp });
    } catch (ownerErr) {
      console.error('[orders] owner notification failed (non-fatal):', ownerErr);
    }
  } catch (err) {
    await db.update(orders).set({ confirmationSentAt: null }).where(eq(orders.id, orderId));
    throw err;
  }
}
