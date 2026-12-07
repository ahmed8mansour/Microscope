// Bundle tiers shown to customers. Amounts are in cents (AUD).
export const BUNDLE_TIERS = [
  { quantity: 1, name: 'Single Unit', amount: 7900, compareAt: null, tag: null },
  { quantity: 2, name: 'Sibling Duo', amount: 13900, compareAt: 15800, tag: 'Most Popular — No Sibling Fighting!' },
  { quantity: 3, name: 'Family 3-Pack', amount: 17900, compareAt: 23700, tag: 'Best Value' },
] as const;
