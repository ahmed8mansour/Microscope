// Store credit earned by an order: key = microscopes bought. `amount` (minor
// units) comes off the price of the `targetQuantity` bundle on a later order.
export const VOUCHER_OFFERS: Partial<Record<number, { targetQuantity: number; amount: number }>> = {
  1: { targetQuantity: 2, amount: 1000 },
  2: { targetQuantity: 3, amount: 1500 },
};

export const VOUCHER_VALID_DAYS = 30;
