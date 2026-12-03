import 'server-only';

// Server-side Meta Conversions API. Only Purchase: the browser pixel sends the
// same event with eventID = order id, and Meta keeps one of the two.
import { createHash } from 'node:crypto';
import { PIXEL_ID, PRODUCT_CONTENT } from '@/lib/pixel';
import { clientIp } from '@/lib/http/client-ip';
import { getCookie } from '@/lib/http/cookies';

const GRAPH_VERSION = 'v26.0';
const SITE_ORIGIN = 'https://fieldmicroscope.com.au';

// Thrown only for failures worth redelivering (network, 429, 5xx, transient).
export class MetaRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MetaRetryableError';
  }
}

// The buyer's browser details, read at checkout and carried on the payment
// intent, because the webhook request comes from Stripe.
export type BrowserContext = Partial<Record<'fbp' | 'fbc' | 'ip' | 'ua', string>>;

export function readBrowserContext(request: Request): BrowserContext {
  const ip = clientIp(request);
  const values = {
    fbp: getCookie(request, '_fbp'),
    fbc: getCookie(request, '_fbc'),
    ip: ip === 'unknown' ? undefined : ip,
    ua: request.headers.get('user-agent') ?? undefined,
  };
  // Stripe rejects metadata values over 500 characters.
  return Object.fromEntries(
    Object.entries(values).flatMap(([k, v]) => (v ? [[k, v.slice(0, 500)]] : []))
  );
}

export interface PurchaseInput {
  orderId: string;
  amount: number; // minor units
  currency: string;
  quantity: number;
  paidAt: string | null;
  email: string | null;
  phone: string | null;
  address: {
    recipientName: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  } | null;
  browser: BrowserContext;
}

function hashed(value: string | undefined): string[] | undefined {
  return value ? [createHash('sha256').update(value).digest('hex')] : undefined;
}

// Meta's normalisation: lowercase, no spaces or punctuation.
function squash(value: string | undefined): string | undefined {
  return value?.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

// Digits with country code. Only the Australian local form (04…) is converted;
// other local numbers are sent as typed and simply may not match.
function phoneDigits(phone: string | null, country: string | undefined): string | undefined {
  const digits = phone?.replace(/\D/g, '').replace(/^00/, '');
  if (!digits) return undefined;
  return country === 'AU' && digits.startsWith('0') ? `61${digits.slice(1)}` : digits;
}

export function buildPurchaseEvent(input: PurchaseInput) {
  const { address, browser } = input;
  const [first, ...rest] = (address?.recipientName ?? '').trim().split(/\s+/);
  return {
    event_name: 'Purchase',
    event_id: input.orderId,
    event_time: Math.floor((input.paidAt ? Date.parse(input.paidAt) : Date.now()) / 1000),
    action_source: 'website',
    event_source_url: `${SITE_ORIGIN}/checkout`,
    // Undefined keys are dropped by JSON.stringify.
    user_data: {
      em: hashed(input.email?.trim().toLowerCase()),
      ph: hashed(phoneDigits(input.phone, address?.country)),
      fn: hashed(squash(first)),
      ln: hashed(squash(rest.join(''))),
      ct: hashed(squash(address?.city)),
      st: hashed(squash(address?.state)),
      zp: hashed(squash(address?.postalCode)),
      country: hashed(address?.country.toLowerCase()),
      fbp: browser.fbp,
      fbc: browser.fbc,
      client_ip_address: browser.ip,
      client_user_agent: browser.ua,
    },
    custom_data: {
      ...PRODUCT_CONTENT,
      value: input.amount / 100,
      currency: input.currency.toUpperCase(),
      order_id: input.orderId,
      num_items: input.quantity,
    },
  };
}

export async function sendPurchaseEvent(input: PurchaseInput): Promise<void> {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!token) {
    console.warn('[meta capi] META_CAPI_ACCESS_TOKEN is not set; Purchase not sent');
    return;
  }

  let res: Response;
  try {
    res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${PIXEL_ID}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        data: [buildPurchaseEvent(input)],
        test_event_code: process.env.META_TEST_EVENT_CODE || undefined,
        access_token: token,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    throw new MetaRetryableError(`request failed: ${err instanceof Error ? err.message : err}`);
  }
  if (res.ok) return;

  const body = (await res.json().catch(() => null)) as {
    error?: { message?: string; code?: number; is_transient?: boolean };
  } | null;
  const reason = `HTTP ${res.status} code ${body?.error?.code}: ${body?.error?.message}`;
  if (res.status >= 500 || res.status === 429 || body?.error?.is_transient) {
    throw new MetaRetryableError(reason);
  }
  // Bad token or bad data: retrying cannot fix it.
  console.error(`[meta capi] Purchase rejected for order ${input.orderId}. ${reason}`);
}
