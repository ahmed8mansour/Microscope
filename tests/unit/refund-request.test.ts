import { beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.fn();
const limit = vi.fn();
vi.mock('@/lib/email/sendgrid', () => ({ sendRefundRequestEmail: send }));
vi.mock('@/features/checkout/data/rate-limit.repository', () => ({ consumeOrderAttempt: limit }));

const { POST } = await import('@/app/api/refund-request/route');

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const valid = { orderId: 'abc-123', email: 'a@example.com', problem: 'Damaged', details: 'Cracked\r\nlens' };

function post(fields: Record<string, string> = {}, photos: Uint8Array<ArrayBuffer>[] = [JPEG]) {
  const body = new FormData();
  for (const [k, v] of Object.entries({ ...valid, ...fields })) body.append(k, v);
  for (const p of photos) body.append('photos', new Blob([p]), 'p.jpg');
  return POST(new Request('http://localhost/api/refund-request', { method: 'POST', body }));
}

describe('POST /api/refund-request', () => {
  beforeEach(() => {
    send.mockReset();
    limit.mockReset().mockResolvedValue(true);
  });

  it('emails a valid request with its photos', async () => {
    expect((await post()).status).toBe(204);
    expect(send).toHaveBeenCalledWith({ ...valid, details: 'Cracked\nlens' }, [Buffer.from(JPEG)]);
  });

  it.each([
    ['bad email', { email: 'nope' }, [JPEG]],
    ['newline in order number', { orderId: 'a\r\nBcc: x' }, [JPEG]],
    ['unknown problem', { problem: 'Bored' }, [JPEG]],
    ['no photo', {}, []],
    ['four photos', {}, [JPEG, JPEG, JPEG, JPEG]],
    ['not a JPEG', {}, [new Uint8Array([0x4d, 0x5a])]],
    ['too large', {}, [new Uint8Array(4_000_001).fill(0xff)]],
  ])('rejects %s without sending', async (_name, fields, photos) => {
    expect((await post(fields as Record<string, string>, photos)).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it('blocks a rate-limited sender', async () => {
    limit.mockResolvedValue(false);
    expect((await post()).status).toBe(429);
    expect(send).not.toHaveBeenCalled();
  });

  it('reports a failed send instead of claiming success', async () => {
    send.mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await post()).status).toBe(502);
  });
});
