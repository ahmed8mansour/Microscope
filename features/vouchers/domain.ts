import { randomInt } from 'node:crypto';

// No 0/O or 1/I: customers type these by hand.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateVoucherCode(): string {
  const block = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `FM-${block()}-${block()}`;
}

export function normalizeVoucherCode(input: string): string | null {
  const match = /^FM([A-Z0-9]{4})([A-Z0-9]{4})$/.exec(input.toUpperCase().replace(/[^A-Z0-9]/g, ''));
  return match ? `FM-${match[1]}-${match[2]}` : null;
}
