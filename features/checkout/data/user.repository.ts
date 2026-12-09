import 'server-only';

import { eq, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { emailContacts, users } from '@/lib/db/schema';
import { contactSchema } from '../schemas/checkout.schema';
import type { User, UserRow } from '../types/checkout.types';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(userId: string) {
    super(`User not found: ${userId}`);
    this.name = 'NotFoundError';
  }
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    whatsapp: row.whatsapp,
    verified: row.verified,
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const UNIQUE_VIOLATION = '23505';

function pgCode(err: unknown): unknown {
  if (typeof err !== 'object' || err === null) return undefined;
  if ('code' in err) return (err as { code?: unknown }).code;
  // drizzle-orm wraps the raw postgres error in a DrizzleQueryError; the
  // pg error code lives on `.cause`, not the top-level object.
  if ('cause' in err) return pgCode((err as { cause?: unknown }).cause);
  return undefined;
}

function isUniqueViolation(err: unknown): boolean {
  return pgCode(err) === UNIQUE_VIOLATION;
}

async function findUserRowByEmail(email: string): Promise<UserRow | undefined> {
  const [row] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = lower(${email})`)
    .limit(1);
  return row;
}

async function requireUserRow(userId: string): Promise<UserRow> {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!row) throw new NotFoundError(userId);
  return row;
}

// FR-004. Reuses the existing record for the email (case-insensitive) or
// creates a new one with verified=false. Concurrency-safe: a race on the
// same email resolves to the single row via the unique index.
export async function createOrFindUser(email: string, whatsapp: string): Promise<User> {
  const parsed = contactSchema.safeParse({ email, whatsapp });
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues.map((i) => i.message).join('; '));
  }

  const existing = await findUserRowByEmail(parsed.data.email);
  if (existing) return toUser(existing);

  try {
    const [row] = await db
      .insert(users)
      .values({ email: parsed.data.email, whatsapp: parsed.data.whatsapp })
      .returning();
    return toUser(row);
  } catch (err) {
    if (isUniqueViolation(err)) {
      const row = await findUserRowByEmail(parsed.data.email);
      if (row) return toUser(row);
    }
    throw err;
  }
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const row = await findUserRowByEmail(email);
  return row ? toUser(row) : null;
}

export async function getUserById(userId: string): Promise<User | null> {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return row ? toUser(row) : null;
}

// FR-013 (relocated from 001), SC-007. Clears contact PII, leaves the
// (persistent, passwordless) record's identity and verified state intact.
export async function anonymizePii(userId: string): Promise<User> {
  const { email } = await requireUserRow(userId);
  if (email) await db.delete(emailContacts).where(eq(emailContacts.email, email.toLowerCase()));
  const [row] = await db
    .update(users)
    .set({ email: null, whatsapp: null })
    .where(eq(users.id, userId))
    .returning();
  return toUser(row);
}
