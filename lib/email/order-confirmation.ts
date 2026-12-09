import { SHIPPING_LABEL } from '@/lib/config/shipping';
import { BUNDLE_TIERS } from '@/lib/config/bundles';
import { computeAmount, formatAmountShort } from '@/lib/config/product';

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
  voucher?: { code: string; amount: number; targetQuantity: number; expiresAt: Date } | null;
}

export function escapeHtml(value: string): string {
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

// Public web address used for images and links inside emails. Set SITE_URL to
// the custom domain once it is live.
export const SITE_URL = (process.env.SITE_URL ?? 'https://microscope-pi.vercel.app').replace(/\/$/, '');

const DELIVERY_NOTE = 'We will keep you updated about your delivery.';

export const GREEN = '#2D4A3A';
export const INK = '#1B1B1B';
export const PAPER = '#EFEAD8';
export const CARD = '#FBF8EF';
export const LINE = '#DDD7C3';
export const HEAD = "Georgia,'Times New Roman',serif";
export const BODY = "'Helvetica Neue',Arial,sans-serif";

function firstName(address: OrderConfirmation['address']): string {
  return address?.recipientName.trim().split(/\s+/)[0] ?? '';
}

export function adventure(file: string, title: string, idea: string): string {
  return `<td width="33%" valign="top" style="padding:0 6px;font:13px/1.4 ${BODY};color:${INK}">
    <img src="${SITE_URL}/images/email/${file}.jpg" width="170" alt="" style="display:block;width:100%;height:auto;border-radius:10px;margin-bottom:6px">
    <b>${title}</b><br>${idea}</td>`;
}

// Delivery steps, highlighted up to `step` (0 = order placed).
export function progressBar(step: number): string {
  const cells = ['Order placed', 'Shipped', 'On its way', 'Delivered']
    .map(
      (label, i) => `<td width="25%" align="center" valign="top" style="padding:0 3px;font:12px/1.3 ${BODY};color:${i <= step ? INK : '#777'};${i === step ? 'font-weight:600' : ''}">
        <div style="height:6px;border-radius:3px;background:${i <= step ? GREEN : LINE};margin-bottom:8px;font-size:0;line-height:0">&nbsp;</div>${label}</td>`
    )
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table>`;
}

export function buildOrderConfirmationEmail(order: OrderConfirmation) {
  const total = formatTotal(order);
  const addressLines = formatAddress(order.address);
  const name = firstName(order.address);
  const refundUrl = `${SITE_URL}/refund-request`;
  const v = order.voucher;
  const reward = v && {
    code: v.code,
    off: formatAmountShort(v.amount),
    bundle: BUNDLE_TIERS.find((t) => t.quantity === v.targetQuantity)?.name ?? '',
    quantity: v.targetQuantity,
    now: `${formatAmountShort(computeAmount(v.targetQuantity) - v.amount)} ${order.currency}`,
    was: `${formatAmountShort(computeAmount(v.targetQuantity))} ${order.currency}`,
    until: v.expiresAt.toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Australia/Melbourne',
    }),
    url: `${SITE_URL}/checkout?qty=${v.targetQuantity}&voucher=${v.code}`,
  };

  const text = [
    name ? `Thanks, ${name}. Your order is confirmed.` : 'Thanks for your order. It is confirmed.',
    '',
    `Order: ${order.orderId}`,
    `The Field Microscope × ${order.quantity}`,
    `Total paid: ${total}`,
    SHIPPING_LABEL,
    DELIVERY_NOTE,
    ...(addressLines.length ? ['', 'Shipping to:', ...addressLines] : []),
    '',
    'Your first three adventures: the garden (leaves and petals), the beach (sand and shells), the bush (moss and bark).',
    ...(reward
      ? [
          '',
          `Your voucher: ${reward.code}`,
          `${reward.off} off the ${reward.bundle}: pay ${reward.now} instead of ${reward.was}. One use, before ${reward.until}: ${reward.url}`,
        ]
      : []),
    '',
    `If it is faulty, damaged or not as described, request a refund within 14 days: ${refundUrl}`,
    `Questions? Message us on WhatsApp: ${order.supportUrl}`,
  ].join('\n');

  const row = (left: string, right: string, bold = false) =>
    `<tr><td style="padding:7px 0;border-bottom:1px dashed ${LINE};font:${bold ? '700 ' : ''}15px/1.4 ${BODY};color:${INK}">${left}</td>
     <td align="right" style="padding:7px 0 7px 12px;border-bottom:1px dashed ${LINE};font:${bold ? '700 ' : ''}15px/1.4 ${BODY};color:${INK}">${right}</td></tr>`;

  const offer = reward
    ? `<tr><td style="padding:0 32px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4E9C6;border:1px solid #E0C46A;border-radius:14px"><tr><td align="center" style="padding:18px 20px">
        <div style="font:12px/1.4 'Courier New',monospace;letter-spacing:.08em;text-transform:uppercase;color:#6b5a1f">A thank-you for next time</div>
        <div style="font:500 20px/1.3 ${HEAD};color:${INK};margin:6px 0">${reward.off} off the ${reward.bundle}</div>
        <div style="font:13px/1.5 ${BODY};color:#4a4a4a">${reward.quantity} microscopes for ${escapeHtml(reward.now)} instead of ${escapeHtml(reward.was)}.</div>
        <div style="margin:12px auto;display:inline-block;background:${CARD};border:1.5px dashed ${GREEN};border-radius:10px;padding:10px 18px;font:700 20px/1.2 'Courier New',monospace;letter-spacing:.08em;color:${INK}">${escapeHtml(reward.code)}</div>
        <div><a href="${escapeHtml(reward.url)}" style="display:inline-block;background:${GREEN};color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;font:600 14px ${BODY}">Use my voucher</a></div>
        <div style="font:12px/1.5 ${BODY};color:#6b5a1f;margin-top:10px">One use, on a new order, before ${reward.until}.</div>
      </td></tr></table></td></tr>`
    : '';

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Your Field Microscope order</title></head>
<body style="margin:0;padding:0;background:#E6E0CB">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">Order ${escapeHtml(order.orderId)} is confirmed. Here is what happens next.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E6E0CB"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${PAPER}">
  <tr><td align="center" style="background:${GREEN};padding:28px 32px 0">
    <div style="font:600 13px/1 'Courier New',monospace;letter-spacing:.14em;text-transform:uppercase;color:#CFE1D4">The Field Microscope</div>
    <h1 style="margin:22px 0 0;font:500 30px/1.2 ${HEAD};color:#FFFFFF">Order confirmed.<br>Welcome to the field.</h1>
    <p style="margin:12px 0 0;font:16px/1.5 ${HEAD};color:#DFE9E0">${name ? `Thanks, ${escapeHtml(name)}. ` : ''}We have your payment for order ${escapeHtml(order.orderId)}.</p>
    <img src="${SITE_URL}/images/email/product.png" width="190" alt="The Field Microscope" style="display:block;width:190px;height:auto;margin:10px auto 0;padding-bottom:22px">
  </td></tr>
  <tr><td style="padding:24px 32px 0">
    ${progressBar(0)}
    <p style="margin:10px 0 0;text-align:center;font:13px/1.4 ${BODY};color:#555">${escapeHtml(SHIPPING_LABEL)} · ${DELIVERY_NOTE}</p>
  </td></tr>
  <tr><td style="padding:18px 32px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CARD};border:1px solid ${LINE};border-radius:14px"><tr><td style="padding:12px 20px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row(`The Field Microscope × ${order.quantity}`, '')}
      ${row('Total paid', escapeHtml(total), true)}
      ${addressLines.length ? row('Shipping to', addressLines.map(escapeHtml).join('<br>')) : ''}
    </table></td></tr></table></td></tr>
  <tr><td style="padding:0 32px 24px;border-top:1px solid ${LINE}">
    <h2 style="margin:24px 0 12px;font:500 21px/1.2 ${HEAD};color:${INK}">Your first three adventures</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -6px"><tr>
      ${adventure('garden', 'The garden', 'Leaves and petals')}${adventure('beach', 'The beach', 'Sand and shells')}${adventure('bush', 'The bush', 'Moss and bark')}
    </tr></table></td></tr>
  ${offer}
  <tr><td style="padding:0 32px 28px;border-top:1px solid ${LINE}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr>
    <td width="50%" valign="top" align="center" style="padding:0 8px;font:13px/1.5 ${BODY};color:${INK}"><b>14-day promise</b><br>Faulty, damaged or not as described: <a href="${escapeHtml(refundUrl)}" style="color:${GREEN}">request a refund</a></td>
    <td width="50%" valign="top" align="center" style="padding:0 8px;font:13px/1.5 ${BODY};color:${INK}"><b>Real people</b><br>Questions? <a href="${escapeHtml(order.supportUrl)}" style="color:${GREEN}">Message us on WhatsApp</a></td>
  </tr></table>
  <p style="margin:22px 0 0;text-align:center;font:13px/1.4 ${HEAD};color:#777">The Field Microscope · Made in Melbourne</p></td></tr>
</table></td></tr></table></body></html>`;

  return { subject: 'Your Field Microscope order is confirmed', text, html };
}
