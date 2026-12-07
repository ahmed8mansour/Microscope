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
  it('states the order, quantity, total and delivery estimate', () => {
    const { text } = buildOrderConfirmationEmail(order);
    expect(text).toContain('Order: abc-123');
    expect(text).toContain('× 2');
    expect(text).toContain('106.20 AUD');
    expect(text).toContain('7 business days');
    expect(text).toContain('1 Example St');
  });

  it('escapes customer input in the HTML', () => {
    const { html } = buildOrderConfirmationEmail(order);
    expect(html).toContain('Jane &lt;b&gt;Doe&lt;/b&gt;');
    expect(html).not.toContain('<b>Doe');
  });

  it('links to the refund form and shows the 3-pack offer only below 3 units', () => {
    const two = buildOrderConfirmationEmail(order);
    expect(two.html).toContain('/refund-request');
    expect(two.html).toContain('3 for $165.60 AUD');
    expect(two.text).toContain('3 for $165.60 AUD');
    const three = buildOrderConfirmationEmail({ ...order, quantity: 3 });
    expect(three.html).not.toContain('See the 3-pack');
    expect(three.text).not.toContain('3 for');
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
