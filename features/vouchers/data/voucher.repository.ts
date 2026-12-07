import 'server-only';

import { and, eq, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { db } from '@/lib/db';
import { orders, vouchers } from '@/lib/db/schema';

export interface VoucherState {
  code: string;
  amount: number;
  targetQuantity: number;
  expiresAt: Date;
  sourceStatus: string;
  // The latest order that priced itself with this code. The voucher is spent
  // once that order is paid; nothing separate marks it used.
  heldOrderId: string | null;
  heldStatus: string | null;
  heldIntentId: string | null;
}

export async function findVoucher(code: string): Promise<VoucherState | null> {
  const held = alias(orders, 'held');
  const [row] = await db
    .select({
      code: vouchers.code,
      amount: vouchers.amount,
      targetQuantity: vouchers.targetQuantity,
      expiresAt: vouchers.expiresAt,
      sourceStatus: orders.paymentStatus,
      heldOrderId: vouchers.heldOrderId,
      heldStatus: held.paymentStatus,
      heldIntentId: held.stripePaymentIntentId,
    })
    .from(vouchers)
    .innerJoin(orders, eq(orders.id, vouchers.sourceOrderId))
    .leftJoin(held, eq(held.id, vouchers.heldOrderId))
    .where(eq(vouchers.code, code))
    .limit(1);
  return row ?? null;
}

export async function insertVoucher(values: typeof vouchers.$inferInsert) {
  const [created] = await db
    .insert(vouchers)
    .values(values)
    .onConflictDoNothing({ target: vouchers.sourceOrderId })
    .returning();
  if (created) return created;
  const [existing] = await db
    .select()
    .from(vouchers)
    .where(eq(vouchers.sourceOrderId, values.sourceOrderId));
  return existing;
}

// Compare-and-set, so two checkouts cannot both hold one code.
export async function swapHold(code: string, from: string | null, to: string): Promise<boolean> {
  const rows = await db
    .update(vouchers)
    .set({ heldOrderId: to })
    .where(
      and(eq(vouchers.code, code), from ? eq(vouchers.heldOrderId, from) : isNull(vouchers.heldOrderId))
    )
    .returning({ code: vouchers.code });
  return rows.length === 1;
}
