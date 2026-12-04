import { DELIVERY_ESTIMATE, SHIPPING_LABEL } from '@/lib/config/shipping';

// Pure content builder for the order confirmation email.
export interface OrderConfirmation {
  orderId: string;
  quantity: number;
  amount: number; // minor units
  currency: string;
  address: {
    recipientName: string;
    line1: string;
    line2: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  } | null;
  supportUrl: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTotal(order: OrderConfirmation): string {
  return `${(order.amount / 100).toFixed(2)} ${order.currency}`;
}

function formatAddress(a: OrderConfirmation['address']): string[] {
  return a
    ? [a.recipientName, a.line1, a.line2 ?? '', `${a.city} ${a.state} ${a.postalCode}`, a.country]
        .map((line) => line.trim())
        .filter(Boolean)
    : [];
}

// Tells the shop owner what to send and where.
export function buildOwnerNotificationEmail(
  order: OrderConfirmation,
  customer: { email: string; whatsapp: string | null }
) {
  const addressLines = formatAddress(order.address);
  const text = [
    'New paid order',
    '',
    `Order: ${order.orderId}`,
    `Quantity: ${order.quantity}`,
    `Total paid: ${formatTotal(order)}`,
    `Customer email: ${customer.email}`,
    `Customer WhatsApp: ${customer.whatsapp ?? 'not given'}`,
    ...(addressLines.length ? ['', 'Ship to:', ...addressLines] : []),
  ].join('\n');

  return {
    subject: `New order: ${order.quantity} × microscope, ${formatTotal(order)}`,
    text,
    html: `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`,
  };
}

export function buildOrderConfirmationEmail(order: OrderConfirmation) {
  const total = formatTotal(order);
  const addressLines = formatAddress(order.address);

  const lines = [
    `Order: ${order.orderId}`,
    `The Field Microscope × ${order.quantity}`,
    `Total paid: ${total}`,
    `${SHIPPING_LABEL}`,
    `Estimated delivery: ${DELIVERY_ESTIMATE}`,
  ];

  const text = [
    'Thanks for your order!',
    '',
    ...lines,
    ...(addressLines.length ? ['', 'Shipping to:', ...addressLines] : []),
    '',
    `Questions? Message us on WhatsApp: ${order.supportUrl}`,
  ].join('\n');

  const html = [
    '<h2>Thanks for your order!</h2>',
    `<p>${lines.map(escapeHtml).join('<br>')}</p>`,
    addressLines.length
      ? `<p><strong>Shipping to:</strong><br>${addressLines.map(escapeHtml).join('<br>')}</p>`
      : '',
    `<p>Questions? <a href="${escapeHtml(order.supportUrl)}">Message us on WhatsApp</a>.</p>`,
  ].join('');

  return { subject: 'Your Field Microscope order', text, html };
}
