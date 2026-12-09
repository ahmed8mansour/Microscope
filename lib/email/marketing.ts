import { SHIPPING_LABEL } from '@/lib/config/shipping';
import { BUNDLE_TIERS } from '@/lib/config/bundles';
import { formatAmountShort, PRODUCT } from '@/lib/config/product';
import {
  BODY,
  CARD,
  GREEN,
  HEAD,
  INK,
  LINE,
  PAPER,
  SITE_URL,
  adventure,
  escapeHtml,
  progressBar,
} from './order-confirmation';

// Pure content builders for the post-purchase, reminder and campaign emails.
export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

export const unsubscribeUrl = (contactId: string) => `${SITE_URL}/unsubscribe?id=${contactId}`;

function paragraph(content: string): string {
  return `<p style="margin:0 0 14px;font:15px/1.6 ${BODY};color:${INK}">${content}</p>`;
}

// Top picture. 'none' keeps payment problems short, with the button high up.
type Hero = 'product' | 'none' | { photo: 'friends' | 'flower' | 'christmas' | 'summer' | 'camp'; alt: string };

function heroImage(hero: Hero): string {
  if (hero === 'none') return '<div style="height:26px;line-height:26px;font-size:0">&nbsp;</div>';
  if (hero === 'product') {
    return `<img src="${SITE_URL}/images/email/product.png" width="170" alt="The Field Microscope" style="display:block;width:170px;height:auto;margin:10px auto 0;padding-bottom:22px">`;
  }
  // The photos are AI-generated, so each one says so.
  return `<img src="${SITE_URL}/images/email/hero-${hero.photo}.jpg" width="600" alt="${hero.alt}" style="display:block;width:100%;height:auto;margin-top:22px">
    <div style="background:${PAPER};padding:4px 12px 0;text-align:right;font:11px/1.4 ${BODY};color:#777">AI illustration</div>`;
}

function button(label: string, url: string, color = GREEN): string {
  return `<div style="text-align:center;margin:6px 0 4px"><a href="${escapeHtml(url)}" style="display:inline-block;background:${color};color:#fff;text-decoration:none;padding:13px 26px;border-radius:10px;font:600 15px ${BODY}">${escapeHtml(label)}</a></div>`;
}

function card(content: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CARD};border:1px solid ${LINE};border-radius:14px;margin:0 0 18px"><tr><td style="padding:16px 20px;font:15px/1.6 ${BODY};color:${INK}">${content}</td></tr></table>`;
}

function section(content: string): string {
  return `<tr><td style="padding:24px 32px 8px">${content}</td></tr>`;
}

// Same frame as the order confirmation: green header, paper body.
function layout(o: {
  title: string;
  preview: string;
  heading: string;
  lead: string;
  sections: string;
  supportUrl: string;
  footnote?: { reason: string; unsubscribe: string };
  hero?: Hero;
  color?: string;
}): string {
  const footnote = o.footnote
    ? `<p style="margin:10px 0 0;text-align:center;font:12px/1.5 ${BODY};color:#777">${escapeHtml(o.footnote.reason)}<br><a href="${escapeHtml(o.footnote.unsubscribe)}" style="color:#777">Unsubscribe</a></p>`
    : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(o.title)}</title></head>
<body style="margin:0;padding:0;background:#E6E0CB">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(o.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E6E0CB"><tr><td align="center" style="padding:20px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${PAPER}">
  <tr><td align="center" style="background:${o.color ?? GREEN};padding:28px 0 0">
    <div style="font:600 13px/1 'Courier New',monospace;letter-spacing:.14em;text-transform:uppercase;color:#CFE1D4">The Field Microscope</div>
    <h1 style="margin:22px 32px 0;font:500 30px/1.2 ${HEAD};color:#FFFFFF">${escapeHtml(o.heading)}</h1>
    <p style="margin:12px 32px 0;font:16px/1.5 ${HEAD};color:#F0F0EA">${escapeHtml(o.lead)}</p>
    ${heroImage(o.hero ?? 'product')}
  </td></tr>
  ${o.sections}
  <tr><td style="padding:16px 32px 28px;border-top:1px solid ${LINE}">
    <p style="margin:0;text-align:center;font:13px/1.5 ${BODY};color:${INK}">Questions? <a href="${escapeHtml(o.supportUrl)}" style="color:${GREEN}">Message us on WhatsApp</a></p>
    <p style="margin:14px 0 0;text-align:center;font:13px/1.4 ${HEAD};color:#777">The Field Microscope · Made in Melbourne</p>${footnote}
  </td></tr>
</table></td></tr></table></body></html>`;
}

function plain(lines: string[], supportUrl: string, unsubscribe?: string): string {
  return [
    ...lines,
    '',
    `Questions? Message us on WhatsApp: ${supportUrl}`,
    'The Field Microscope · Made in Melbourne',
    ...(unsubscribe ? [`Unsubscribe: ${unsubscribe}`] : []),
  ].join('\n');
}

const adventures = () =>
  `<h2 style="margin:0 0 12px;font:500 21px/1.2 ${HEAD};color:${INK}">First things to look at</h2>
   <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 -6px"><tr>
     ${adventure('garden', 'The garden', 'Leaves and petals')}${adventure('beach', 'The beach', 'Sand and shells')}${adventure('bush', 'The bush', 'Moss and bark')}
   </tr></table>`;

// Sent when the order is marked fulfilled.
export function buildShippedEmail(o: {
  name: string;
  orderId: string;
  quantity: number;
  trackingRef: string | null;
  supportUrl: string;
}): EmailContent {
  const heading = 'Your order is on its way.';
  const lead = `${o.name ? `Good news, ${o.name}. ` : ''}Order ${o.orderId} has been sent.`;
  const item = `The Field Microscope × ${o.quantity}`;
  return {
    subject: 'Your Field Microscope is on its way',
    text: plain(
      [
        heading,
        lead,
        '',
        item,
        ...(o.trackingRef ? [`Tracking number: ${o.trackingRef}`] : []),
        '',
        'While you wait, plan your first adventure: the garden, the beach or the bush.',
      ],
      o.supportUrl
    ),
    html: layout({
      title: 'Your order is on its way',
      preview: 'Your microscope has been sent. Plan your first adventure.',
      heading,
      lead,
      supportUrl: o.supportUrl,
      sections:
        `<tr><td style="padding:24px 32px 0">${progressBar(1)}</td></tr>` +
        section(
          card(
            `${escapeHtml(item)}<br>${escapeHtml(SHIPPING_LABEL)}${
              o.trackingRef
                ? `<br>Tracking number: <b style="font-family:'Courier New',monospace">${escapeHtml(o.trackingRef)}</b>`
                : ''
            }`
          )
        ) +
        section(adventures()),
    }),
  };
}

// Sent a while after fulfilment. It cannot know the parcel arrived, so it asks.
export function buildFollowupEmail(o: {
  name: string;
  supportUrl: string;
  unsubscribe: string;
}): EmailContent {
  const heading = 'Has your microscope landed?';
  const lead = `${o.name ? `Hi ${o.name}. ` : ''}Here is how to get a great first look.`;
  const tips = [
    'Start with something thin and flat, such as a leaf.',
    'Use bright daylight.',
    'Turn the focus slowly until the edges turn sharp.',
  ];
  const ask = 'Found something amazing? Send us a photo on WhatsApp. Not arrived or not right? Tell us there too.';
  return {
    subject: 'Has your Field Microscope arrived?',
    text: plain([heading, lead, '', ...tips.map((t) => `- ${t}`), '', ask], o.supportUrl, o.unsubscribe),
    html: layout({
      title: heading,
      preview: 'Three tips for a great first look.',
      hero: { photo: 'flower', alt: 'A child looking at a red flower with the microscope' },
      heading,
      lead,
      supportUrl: o.supportUrl,
      footnote: { reason: 'You are getting this because you bought from us.', unsubscribe: o.unsubscribe },
      sections:
        section(card(tips.map((t, i) => `<b>${i + 1}.</b> ${t}`).join('<br>'))) +
        section(adventures()) +
        section(paragraph(ask) + button('Send us your first find', o.supportUrl)),
    }),
  };
}

// Unfinished checkout. `paymentFailed` = they pressed Pay and it did not complete.
export function buildReminderEmail(o: {
  step: 1 | 2;
  paymentFailed: boolean;
  quantity: number;
  supportUrl: string;
  unsubscribe: string;
}): EmailContent {
  const tier = BUNDLE_TIERS.find((t) => t.quantity === o.quantity) ?? BUNDLE_TIERS[0];
  const price = `${formatAmountShort(tier.amount)} ${PRODUCT.currency}`;
  const url = `${SITE_URL}/checkout?qty=${tier.quantity}`;
  const subject = o.paymentFailed
    ? o.step === 1
      ? 'Your payment did not go through'
      : 'Your microscope order is still unpaid'
    : o.step === 1
      ? 'You were nearly there'
      : 'Still thinking about the microscope?';
  const heading = o.paymentFailed
    ? 'Your payment did not finish.'
    : o.step === 1
      ? 'You were nearly there.'
      : 'Still thinking it over?';
  const lead = o.paymentFailed
    ? 'Your order is not placed yet.'
    : 'Your explorer kit is one step away.';
  const message = o.paymentFailed
    ? 'This can happen when a bank asks for an extra check or a card detail is mistyped. You can try again, or use another card.'
    : o.step === 1
      ? 'You started checkout and did not finish. You can pick up from here.'
      : 'A quick last note from us. If something stopped you, ask us on WhatsApp.';
  const item = `The Field Microscope × ${tier.quantity}`;
  const label = o.paymentFailed ? 'Try payment again' : 'Finish my order';
  return {
    subject,
    text: plain([heading, lead, '', message, '', `${item}: ${price}`, SHIPPING_LABEL, `${label}: ${url}`], o.supportUrl, o.unsubscribe),
    html: layout({
      title: subject,
      preview: `${item}, ${price}. ${SHIPPING_LABEL}.`,
      heading,
      lead,
      supportUrl: o.supportUrl,
      hero: o.paymentFailed
        ? 'none'
        : o.step === 1
          ? 'product'
          : { photo: 'friends', alt: 'Children crowding round the microscope' },
      footnote: {
        reason: 'You are getting this because you started checkout on our site.',
        unsubscribe: o.unsubscribe,
      },
      sections:
        section(
          paragraph(escapeHtml(message)) +
            card(`<b>${escapeHtml(item)}</b><br>${escapeHtml(price)} · ${escapeHtml(SHIPPING_LABEL)}`) +
            button(label, url)
        ) + (o.step === 2 && !o.paymentFailed ? section(adventures()) : ''),
    }),
  };
}

// Offer looks: same frame, different photo and colour.
export const CAMPAIGN_LOOKS = {
  christmas: { label: 'Christmas', color: '#8C2F2B', alt: 'A grandfather and child opening the microscope at Christmas' },
  summer: { label: 'Summer', color: '#135E72', alt: 'A child exploring a rock pool with the microscope' },
  camp: { label: 'Camp night', color: '#262C4D', alt: 'Two children using the microscope by a campfire' },
} as const;
export type CampaignLook = keyof typeof CAMPAIGN_LOOKS;

export interface Campaign {
  look: CampaignLook;
  subject: string;
  heading: string;
  message: string;
  buttonLabel: string;
  buttonUrl: string;
}

// Written by the admin; sent only to people who ticked the offers box.
export function buildCampaignEmail(c: Campaign, supportUrl: string, unsubscribe: string): EmailContent {
  const look = CAMPAIGN_LOOKS[c.look];
  const paragraphs = c.message.split(/\n\s*\n/).filter((p) => p.trim());
  return {
    subject: c.subject,
    text: plain([c.heading, '', c.message, '', `${c.buttonLabel}: ${c.buttonUrl}`], supportUrl, unsubscribe),
    html: layout({
      title: c.subject,
      preview: paragraphs[0] ?? c.heading,
      heading: c.heading,
      lead: 'News from the field',
      color: look.color,
      hero: { photo: c.look, alt: look.alt },
      supportUrl,
      footnote: { reason: 'You are getting this because you asked for our offers.', unsubscribe },
      sections: section(
        paragraphs.map((p) => paragraph(escapeHtml(p.trim()).replace(/\n/g, '<br>'))).join('') +
          button(c.buttonLabel, c.buttonUrl, look.color)
      ),
    }),
  };
}
