import { afterEach, describe, expect, it, vi } from 'vitest';
import { PIXEL_SNIPPET, trackPurchaseOnce } from '@/lib/pixel';

afterEach(() => vi.unstubAllGlobals());

describe('trackPurchaseOnce', () => {
  it('fires once per order, in dollars, with the order id as eventID', () => {
    const fbq = vi.fn();
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      fbq,
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) },
    });
    trackPurchaseOnce('order-1', 16560, 'aud');
    trackPurchaseOnce('order-1', 16560, 'aud');
    expect(fbq).toHaveBeenCalledTimes(1);
    expect(fbq.mock.calls[0][2]).toMatchObject({ value: 165.6, currency: 'AUD' });
    expect(fbq.mock.calls[0][3]).toEqual({ eventID: 'order-1' });
  });
});

describe('PIXEL_SNIPPET', () => {
  function run(search: string) {
    const insertBefore = vi.fn();
    const window: Record<string, unknown> = { location: { search } };
    const document = {
      createElement: () => ({}),
      getElementsByTagName: () => [{ parentNode: { insertBefore } }],
    };
    // In a browser `fbq` resolves to window.fbq; `with` reproduces that here.
    new Function('window', 'document', `with (window) { ${PIXEL_SNIPPET} }`)(window, document);
    return { window, insertBefore };
  }

  it('loads immediately on a normal URL', () => {
    expect(run('').insertBefore).toHaveBeenCalledTimes(1);
  });

  it('holds back while the client secret is in the URL, until asked', () => {
    const { window, insertBefore } = run('?payment_intent=pi_1&payment_intent_client_secret=x');
    expect(insertBefore).not.toHaveBeenCalled();
    (window.__loadMetaPixel as () => void)();
    expect(insertBefore).toHaveBeenCalledTimes(1);
  });
});
