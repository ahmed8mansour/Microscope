import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPurchaseEvent,
  MetaRetryableError,
  readBrowserContext,
  sendPurchaseEvent,
  type PurchaseInput,
} from '@/lib/meta-capi';

const sha = (v: string) => [createHash('sha256').update(v).digest('hex')];

const input: PurchaseInput = {
  orderId: 'order-1',
  amount: 16560,
  currency: 'aud',
  quantity: 3,
  paidAt: '2026-12-04T00:00:00.000Z',
  email: ' Buyer@Example.com ',
  phone: '0400 000 000',
  address: { recipientName: 'Sam Van Dyke', city: 'Port Macquarie', state: 'NSW', postalCode: '2444', country: 'AU' },
  browser: { fbp: 'fb.1.1.2', ua: 'agent' },
};

function stubFetch(result: Response | Error) {
  const fetchMock = vi.fn(async () => {
    if (result instanceof Error) throw result;
    return result;
  });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('META_CAPI_ACCESS_TOKEN', 'test-token');
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('buildPurchaseEvent', () => {
  it('matches the browser event id and hashes normalised contact details', () => {
    const event = buildPurchaseEvent(input);
    expect(event.event_id).toBe('order-1');
    expect(event.custom_data).toMatchObject({ value: 165.6, currency: 'AUD' });
    expect(event.user_data.em).toEqual(sha('buyer@example.com'));
    expect(event.user_data.ph).toEqual(sha('61400000000'));
    expect(event.user_data.ln).toEqual(sha('vandyke'));
    expect(event.user_data.ct).toEqual(sha('portmacquarie'));
    expect(JSON.stringify(event)).not.toMatch(/Buyer|Example\.com|0400/);
  });
});

describe('readBrowserContext', () => {
  it('reads pixel cookies, ip and a truncated user agent', () => {
    const request = new Request('http://x', {
      headers: { cookie: '_fbp=fb.1.a; other=1', 'x-forwarded-for': '1.2.3.4, 5.6.7.8', 'user-agent': 'u'.repeat(600) },
    });
    expect(readBrowserContext(request)).toEqual({ fbp: 'fb.1.a', ip: '1.2.3.4', ua: 'u'.repeat(500) });
  });
});

describe('sendPurchaseEvent', () => {
  it('does nothing without a token', async () => {
    const fetchMock = stubFetch(new Response());
    vi.stubEnv('META_CAPI_ACCESS_TOKEN', '');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await sendPurchaseEvent(input);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for a retry on a network error or 5xx', async () => {
    stubFetch(new Error('offline'));
    await expect(sendPurchaseEvent(input)).rejects.toBeInstanceOf(MetaRetryableError);
    stubFetch(new Response('', { status: 500 }));
    await expect(sendPurchaseEvent(input)).rejects.toBeInstanceOf(MetaRetryableError);
  });

  it('logs and gives up on a rejected request', async () => {
    stubFetch(Response.json({ error: { code: 190, message: 'bad token' } }, { status: 400 }));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sendPurchaseEvent(input)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
  });
});
