// Meta Pixel: the base snippet and the funnel events, in one place.
import { PRODUCT } from "@/lib/config/product";

export const PIXEL_ID = "1154506327510270";

// Runs in <head>. A Stripe redirect return carries the PaymentIntent client
// secret in the URL, and the pixel reports the full URL to Meta. On that load
// it waits until the checkout page has stripped the URL and calls
// __loadMetaPixel itself.
export const PIXEL_SNIPPET = `window.__loadMetaPixel=function(){
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s);
fbq('init', '${PIXEL_ID}');
fbq('track', 'PageView');}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
};
if(window.location.search.indexOf('payment_intent_client_secret')===-1)window.__loadMetaPixel();`;

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    __loadMetaPixel?: () => void;
  }
}

export const PRODUCT_CONTENT = {
  content_name: "The Field Microscope",
  content_ids: ["field-microscope"],
  content_type: "product",
};

// Amounts come in as integer minor units; Meta wants dollars.
export function trackPixel(
  event: "ViewContent" | "AddToCart" | "InitiateCheckout",
  amountMinor: number,
): void {
  window.fbq?.("track", event, {
    ...PRODUCT_CONTENT,
    value: amountMinor / 100,
    currency: PRODUCT.currency,
  });
}

// At most once per order. The order id is also the eventID, so a server-side
// Conversions API event with the same id is deduplicated by Meta.
export function trackPurchaseOnce(orderId: string, amountMinor: number, currency: string): void {
  if (!window.fbq) return;
  const key = `meta-purchase:${orderId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    // Storage blocked: send anyway, Meta still dedupes on eventID.
  }
  window.fbq(
    "track",
    "Purchase",
    { ...PRODUCT_CONTENT, value: amountMinor / 100, currency: currency.toUpperCase() },
    { eventID: orderId },
  );
}
