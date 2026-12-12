import { describe, expect, it } from 'vitest';
import { buildOrderConfirmationEmail, buildOwnerNotificationEmail } from '@/lib/email/order-confirmation';
import { clientIp } from '@/lib/http/client-ip';

const order = {
  orderId: 'abc-123',
  quantity: 2,
  amount: 10620,
  currency: 'AUD',
  address: {
    recipientName: 'Jane <b>Doe</b>',
    line1: '1 Example St',
    line2: null,
    city: 'Berlin',
    state: 'BE',
    postalCode: '10115',
    country: 'DE',
  },
  supportUrl: 'https://wa.me/1',
};

describe('buildOrderConfirmationEmail', () => {
  it('states the order, quantity, total and promises updates, not a date', () => {
    const { text } = buildOrderConfirmationEmail(order);
    expect(text).toContain('Order: abc-123');
    expect(text).toContain('× 2');
    expect(text).toContain('106.20 AUD');
    expect(text).toContain('keep you updated about your delivery');
    expect(text).not.toContain('business days');
    expect(buildOrderConfirmationEmail(order).html).not.toContain('business days');
    expect(text).toContain('1 Example St');
  });

  it('escapes customer input in the HTML', () => {
    const { html } = buildOrderConfirmationEmail(order);
    expect(html).toContain('Jane &lt;b&gt;Doe&lt;/b&gt;');
    expect(html).not.toContain('<b>Doe');
  });

  it('shows the voucher with its code, price and expiry', () => {
    const voucher = {
      code: 'FM-ABCD-2345',
      amount: 1500,
      targetQuantity: 3,
      expiresAt: new Date('2027-01-06T02:00:00Z'),
    };
    const mail = buildOrderConfirmationEmail({ ...order, voucher });
    for (const body of [mail.html, mail.text]) {
      expect(body).toContain('FM-ABCD-2345');
      expect(body).toContain('$134 AUD');
      expect(body).toContain('6 January 2027');
      expect(body).toContain('qty=3');
    }
  });

  it('links to the refund form and makes no offer without a voucher', () => {
    const mail = buildOrderConfirmationEmail(order);
    expect(mail.html).toContain('/refund-request');
    expect(mail.html).not.toContain('Use my voucher');
    expect(mail.text).not.toContain('voucher');
  });

  it('greets by first name only when an address exists', () => {
    expect(buildOrderConfirmationEmail(order).html).toContain('Thanks, Jane');
    expect(buildOrderConfirmationEmail({ ...order, address: null }).html).not.toContain('Thanks,');
  });

  it('works without a stored address', () => {
    expect(buildOrderConfirmationEmail({ ...order, address: null }).text).not.toContain('Shipping to');
  });
});

describe('buildOwnerNotificationEmail', () => {
  it('gives the owner what is needed to ship, with customer input escaped', () => {
    const mail = buildOwnerNotificationEmail(order, { email: 'jane@example.com', whatsapp: null });
    expect(mail.subject).toContain('106.20 AUD');
    for (const part of ['abc-123', 'Quantity: 2', 'jane@example.com', 'not given', '1 Example St']) {
      expect(mail.text).toContain(part);
    }
    expect(mail.html).not.toContain('<b>Doe');
  });
});

describe('clientIp', () => {
  const req = (headers: Record<string, string>) => new Request('http://localhost', { headers });

  it('takes the first forwarded address, then x-real-ip, then "unknown"', () => {
    expect(clientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
    expect(clientIp(req({ 'x-real-ip': '3.3.3.3' }))).toBe('3.3.3.3');
    expect(clientIp(req({}))).toBe('unknown');
  });
});
