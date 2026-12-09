import 'server-only';

import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { emailContacts } from '@/lib/db/schema';
import { REMINDER_COOLDOWN_DAYS } from '@/lib/config/emails';

const normalise = (email: string) => email.trim().toLowerCase();

// Records that this address is at checkout. `marketing` is only passed when the
// customer touched the offers box. `confirmed` (the Pay click) may undo an
// earlier unsubscribe; typing an address into the page may not.
export async function recordCheckoutContact(input: {
  email: string;
  quantity: number;
  marketing?: boolean;
  confirmed?: boolean;
}): Promise<void> {
  const email = normalise(input.email);
  const cooling = sql`${emailContacts.lastReminderAt} > now() - make_interval(days => ${REMINDER_COOLDOWN_DAYS}::int)`;
  const consent =
    input.marketing === undefined
      ? {}
      : { marketingOptInAt: input.marketing ? sql`coalesce(${emailContacts.marketingOptInAt}, now())` : null };
  await db
    .insert(emailContacts)
    .values({
      email,
      quantity: input.quantity,
      checkoutAt: new Date(),
      marketingOptInAt: input.marketing ? new Date() : null,
    })
    .onConflictDoUpdate({
      target: emailContacts.email,
      set: {
        quantity: input.quantity,
        checkoutAt: sql`case when ${cooling} then ${emailContacts.checkoutAt} else now() end`,
        reminderCount: sql`case when ${cooling} then ${emailContacts.reminderCount} else 0 end`,
        ...consent,
        ...(input.marketing && input.confirmed ? { unsubscribedAt: null } : {}),
      },
    });
}

export async function ensureContact(email: string) {
  const address = normalise(email);
  await db.insert(emailContacts).values({ email: address }).onConflictDoNothing();
  const [row] = await db.select().from(emailContacts).where(eq(emailContacts.email, address)).limit(1);
  return row;
}

export async function unsubscribe(id: string): Promise<void> {
  await db
    .update(emailContacts)
    .set({ unsubscribedAt: new Date(), checkoutAt: null })
    .where(eq(emailContacts.id, id));
}

export async function listSubscribers() {
  return db
    .select({ id: emailContacts.id, email: emailContacts.email })
    .from(emailContacts)
    .where(and(isNotNull(emailContacts.marketingOptInAt), isNull(emailContacts.unsubscribedAt)));
}
