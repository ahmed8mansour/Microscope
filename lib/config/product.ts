// Sole source of the payable amount for the single product. Not server-only:
// the amount is already public (shown on the landing/checkout/payment UI),
// so there's nothing to hide. The security property this feature relies on
// — the client can't set the charged amount — comes from the server routes
// computing the amount with `computeAmount(quantity)` and never reading an
// amount from the request body (FR-002/FR-002a), not from this module being
// unimportable by client code.
export const PRODUCT = {
  unitAmount: 6900, // AUD 69.00 per unit, integer minor units (cents)
  currency: 'AUD',
} as const;

// Bundle offer: order `minQuantity` or more and the whole order is discounted.
export const BUNDLE = {
  minQuantity: 3,
  percentOff: 20,
} as const;

// Order value before any bundle discount.
export function computeSubtotal(quantity: number): number {
  return PRODUCT.unitAmount * quantity;
}

// Bundle discount in minor units; 0 below the bundle threshold.
export function computeDiscount(quantity: number): number {
  if (quantity < BUNDLE.minQuantity) return 0;
  return Math.round((computeSubtotal(quantity) * BUNDLE.percentOff) / 100);
}

// Server-authoritative order total for a given quantity. The one place the
// payable total is derived — used by create-intent, the re-price path and the
// checkout display, so it is never client-supplied (005).
export function computeAmount(quantity: number): number {
  return computeSubtotal(quantity) - computeDiscount(quantity);
}

// Human-readable unit price for display, e.g. "$69 AUD". Matches the existing
// landing/checkout copy style (no decimals for a whole-dollar amount).
export function formatPrice(): string {
  return `${formatPriceShort()} ${PRODUCT.currency}`;
}

// Short form without the currency code, e.g. "$69" — for tight UI like a
// button label where the fuller "$69 AUD" reads as clutter.
export function formatPriceShort(): string {
  return `$${formatMinorUnits(PRODUCT.unitAmount)}`;
}

// Format an integer minor-unit amount (e.g. an order total) as a dollar string
// without the currency code, e.g. 26700 → "$267".
export function formatAmountShort(amountMinor: number): string {
  return `$${formatMinorUnits(amountMinor)}`;
}

function formatMinorUnits(amountMinor: number): string {
  const value = amountMinor / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

// Order total at the bundle threshold, e.g. what "buy 3" costs.
export function bundleTotal(): number {
  return computeAmount(BUNDLE.minQuantity);
}
