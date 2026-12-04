import 'server-only';

import sgMail from '@sendgrid/mail';
import {
  buildOrderConfirmationEmail,
  buildOwnerNotificationEmail,
  type OrderConfirmation,
} from './order-confirmation';

export class EmailSendError extends Error {
  constructor(cause: unknown) {
    super('Failed to send email');
    this.name = 'EmailSendError';
    this.cause = cause;
  }
}

let configured = false;

function ensureConfigured(): { fromEmail: string } {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.SENDGRID_FROM_EMAIL;
  if (!apiKey || !fromEmail) {
    throw new Error(
      'SENDGRID_API_KEY and SENDGRID_FROM_EMAIL must be set (see .env.example).'
    );
  }
  if (!configured) {
    sgMail.setApiKey(apiKey);
    configured = true;
  }
  return { fromEmail };
}

// Success is measured at "send accepted by SendGrid" — inbox delivery (and
// bounces) are visible in SendGrid's activity log, not here.
export async function sendOrderConfirmationEmail(
  to: string,
  order: OrderConfirmation
): Promise<void> {
  const { fromEmail } = ensureConfigured();
  try {
    await sgMail.send({ to, from: fromEmail, ...buildOrderConfirmationEmail(order) });
  } catch (err) {
    throw new EmailSendError(err);
  }
}

// Does nothing until ORDER_NOTIFY_EMAIL is set.
export async function sendOwnerNotificationEmail(
  order: OrderConfirmation,
  customer: { email: string; whatsapp: string | null }
): Promise<void> {
  const to = process.env.ORDER_NOTIFY_EMAIL;
  if (!to) {
    console.warn('[email] ORDER_NOTIFY_EMAIL is not set; owner notification skipped');
    return;
  }
  const { fromEmail } = ensureConfigured();
  try {
    await sgMail.send({
      to,
      from: fromEmail,
      replyTo: customer.email,
      ...buildOwnerNotificationEmail(order, customer),
    });
  } catch (err) {
    throw new EmailSendError(err);
  }
}
