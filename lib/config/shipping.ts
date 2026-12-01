// Customer-facing shipping promise. One place to change it, so the landing,
// checkout, terms and page metadata never disagree.
export const SHIPPING_LABEL = 'Free worldwide shipping';

export const DELIVERY_ESTIMATE = '7 business days';

// The date DELIVERY_ESTIMATE business days after `from` (weekends skipped, holidays not).
export function estimatedArrival(from: Date): Date {
  const date = new Date(from);
  for (let left = parseInt(DELIVERY_ESTIMATE, 10); left > 0; ) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) left--;
  }
  return date;
}
