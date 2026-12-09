import { z } from 'zod';
import { shippingAddressSchema } from '@/features/shipping';
import { MAX_QUANTITY } from '@/lib/config/product';

export const emailSchema = z.email();
export const whatsappSchema = z.string().trim().min(1, 'whatsapp number is required');

export const contactSchema = z.object({
  email: emailSchema,
  whatsapp: whatsappSchema,
});
export type ContactInput = z.infer<typeof contactSchema>;

// Strict: a client-supplied amount (or any other unexpected field) fails
// validation rather than being silently accepted or stripped — the payable
// amount is server-authoritative (FR-015) and never read from this request.
// Only the `quantity` is accepted; the server looks up the bundle price
// (`computeAmount`) so the total is always derived, never trusted. The customer
// picks the quantity on the single pay screen before the intent is created, so
// there is no post-creation re-price. The shipping address is validated +
// normalized server-side and stored as a per-order snapshot (feature 005,
// FR-006/FR-007).
export const createIntentRequestSchema = z
  .object({
    email: emailSchema,
    whatsapp: whatsappSchema,
    shippingAddress: shippingAddressSchema,
    quantity: z.number().int().min(1).max(MAX_QUANTITY),
    // A code only; the server looks up what it is worth.
    voucherCode: z.string().max(30).optional(),
    marketingOptIn: z.boolean().optional(),
  })
  .strict();
export type CreateIntentRequestInput = z.infer<typeof createIntentRequestSchema>;
