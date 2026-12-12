// Bundle tiers shown to customers. Amounts are in cents (AUD).
export const BUNDLE_TIERS = [
  { quantity: 1, name: 'Microscope', amount: 5900, compareAt: null, tag: null },
  { quantity: 2, name: 'Sibling / Duo Pack', amount: 9900, compareAt: 11800, tag: 'Most Popular — No Sibling Fighting!' },
  { quantity: 3, name: 'Family / Gift Pack', amount: 14900, compareAt: 17700, tag: 'Best Value' },
] as const;
