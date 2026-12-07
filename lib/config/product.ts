import { BUNDLE_TIERS } from './bundles';

// Sole source of the payable amount for the single product. Not server-only:
// the amount is already public (shown on the landing/checkout/payment UI),
// so there's nothing to hide. The security property this feature relies on
// — the client can't set the charged amount — comes from the server routes
// computing the amount with `computeAmount(quantity)` and never reading an
// amount from the request body (FR-002/FR-002a), not from this module being
// unimportable by client code.
export const PRODUCT = {
  unitAmount: BUNDLE_TIERS[0].amount, // single-microscope price, integer cents
  currency: 'AUD',
} as const;

export const MAX_QUANTITY = BUNDLE_TIERS.length;

// What the same quantity would cost at the single price.
export function computeSubtotal(quantity: number): number {
  return PRODUCT.unitAmount * quantity;
}

// Server-authoritative order total for a given quantity. The one place the
// payable total is derived — used by create-intent, the re-price path and the
// checkout display, so it is never client-supplied (005).
export function computeAmount(quantity: number): number {
  const tier = BUNDLE_TIERS.find((t) => t.quantity === quantity);
  if (!tier) throw new RangeError(`No bundle for quantity ${quantity}`);
  return tier.amount;
}

// Bundle saving in cents; 0 for a single microscope.
export function computeDiscount(quantity: number): number {
  return computeSubtotal(quantity) - computeAmount(quantity);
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
