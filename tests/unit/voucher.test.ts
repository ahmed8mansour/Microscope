import { beforeEach, describe, expect, it, vi } from 'vitest';

const repo = {
  findVoucher: vi.fn(),
  insertVoucher: vi.fn(),
  swapHold: vi.fn(),
};
const cancelPaymentIntent = vi.fn();
vi.mock('@/features/vouchers/data/voucher.repository', () => repo);
vi.mock('@/lib/payments', () => ({ cancelPaymentIntent }));

const { generateVoucherCode, normalizeVoucherCode } = await import('@/features/vouchers/domain');
const { checkVoucher, openVoucher, issueVoucher, VoucherError } = await import('@/features/vouchers/service');

const DAY = 24 * 60 * 60 * 1000;
const voucher = {
  code: 'FM-ABCD-2345',
  amount: 1000,
  targetQuantity: 2,
  expiresAt: new Date(Date.now() + DAY),
  sourceStatus: 'success',
  heldOrderId: null,
  heldStatus: null,
  heldIntentId: null,
};

beforeEach(() => {
  vi.resetAllMocks();
  repo.findVoucher.mockResolvedValue(voucher);
});

describe('voucher codes', () => {
  it('generates codes that normalise to themselves', () => {
    const code = generateVoucherCode();
    expect(code).toMatch(/^FM-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    expect(normalizeVoucherCode(code)).toBe(code);
  });

  it('accepts what a customer would type', () => {
    expect(normalizeVoucherCode('  fm abcd 2345 ')).toBe('FM-ABCD-2345');
    expect(normalizeVoucherCode('nonsense')).toBeNull();
  });
});

describe('issueVoucher', () => {
  it.each([
    [1, 2, 1000],
    [2, 3, 1500],
  ])('buying %i earns money off a bundle of %i', async (quantity, targetQuantity, amount) => {
    repo.insertVoucher.mockImplementation(async (v) => v);
    const before = Date.now();
    const issued = await issueVoucher({ id: 'order-1', quantity });
    expect(issued).toMatchObject({ sourceOrderId: 'order-1', targetQuantity, amount });
    const days = (issued!.expiresAt.getTime() - before) / DAY;
    expect(days).toBeGreaterThanOrEqual(30);
    expect(days).toBeLessThan(30.01);
  });

  it('gives nothing for the 3-pack', async () => {
    expect(await issueVoucher({ id: 'order-1', quantity: 3 })).toBeNull();
    expect(repo.insertVoucher).not.toHaveBeenCalled();
  });
});

describe('checkVoucher', () => {
  it('returns a usable voucher', async () => {
    expect(await checkVoucher('fm-abcd-2345')).toMatchObject({ amount: 1000, targetQuantity: 2 });
  });

  it.each([
    ['unknown code', null],
    ['expired', { ...voucher, expiresAt: new Date(Date.now() - 1000) }],
    ['earning order refunded', { ...voucher, sourceStatus: 'refunded' }],
    ['already paid with', { ...voucher, heldOrderId: 'o2', heldStatus: 'success' }],
    ['spent then refunded', { ...voucher, heldOrderId: 'o2', heldStatus: 'refunded' }],
  ])('rejects: %s', async (_name, row) => {
    repo.findVoucher.mockResolvedValue(row);
    await expect(checkVoucher(voucher.code)).rejects.toBeInstanceOf(VoucherError);
  });
});

describe('openVoucher', () => {
  const held = { ...voucher, heldOrderId: 'o2', heldStatus: 'pending', heldIntentId: 'pi_old' };

  it('rejects the wrong bundle', async () => {
    await expect(openVoucher(voucher.code, 3)).rejects.toBeInstanceOf(VoucherError);
  });

  it('cancels the earlier unpaid payment before reusing the code', async () => {
    repo.findVoucher.mockResolvedValue(held);
    cancelPaymentIntent.mockResolvedValue(true);
    await expect(openVoucher(voucher.code, 2)).resolves.toMatchObject({ heldOrderId: 'o2' });
    expect(cancelPaymentIntent).toHaveBeenCalledWith('pi_old');
  });

  it('refuses when the earlier payment can no longer be cancelled', async () => {
    repo.findVoucher.mockResolvedValue(held);
    cancelPaymentIntent.mockResolvedValue(false);
    await expect(openVoucher(voucher.code, 2)).rejects.toBeInstanceOf(VoucherError);
  });
});
