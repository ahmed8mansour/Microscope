import 'server-only';

import { getUserById } from '@/features/checkout/data/user.repository';
import { getByOrderId } from '@/features/shipping/data/shipping-address.repository';
import { sendPurchaseEvent, type BrowserContext } from '@/lib/meta-capi';
import type { Order } from './types/order.types';

export async function reportPurchase(order: Order, browser: BrowserContext): Promise<void> {
  const user = await getUserById(order.userId);
  const address = await getByOrderId(order.id);
  await sendPurchaseEvent({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    quantity: order.quantity,
    paidAt: order.paidAt,
    email: user?.email ?? null,
    // The order's own phone first: a returning customer's record may be older.
    phone: address?.phone || user?.whatsapp || null,
    address,
    browser,
  });
}
