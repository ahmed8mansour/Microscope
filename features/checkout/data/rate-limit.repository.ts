import 'server-only';

import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { checkoutRateLimits } from '@/lib/db/schema';
import { ORDER_RATE_LIMIT } from '@/lib/config/checkout';

// Counts one order attempt for this IP and reports whether it is still within
// the limit. A single upsert, so concurrent requests cannot both slip under the
// cap. An expired window restarts at 1.
export async function consumeOrderAttempt(ip: string): Promise<boolean> {
  const expired = sql`${checkoutRateLimits.windowStart} <= now() - make_interval(mins => ${ORDER_RATE_LIMIT.windowMinutes}::int)`;
  const [row] = await db
    .insert(checkoutRateLimits)
    .values({ ip, attemptCount: 1 })
    .onConflictDoUpdate({
      target: checkoutRateLimits.ip,
      set: {
        attemptCount: sql`case when ${expired} then 1 else ${checkoutRateLimits.attemptCount} + 1 end`,
        windowStart: sql`case when ${expired} then now() else ${checkoutRateLimits.windowStart} end`,
      },
    })
    .returning({ attemptCount: checkoutRateLimits.attemptCount });
  return row.attemptCount <= ORDER_RATE_LIMIT.maxAttempts;
}
