import type { Metadata } from "next";
import {
  getWhatsAppSupportUrl,
  getWhatsAppSupportNumber,
} from "@/lib/config/support";

export const metadata: Metadata = {
  title: "Privacy Policy — The Field Microscope",
  description:
    "How The Field Microscope collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  const waUrl = getWhatsAppSupportUrl();
  const waNumber = getWhatsAppSupportNumber();

  return (
    <article>
      <h1 className="text-h2 font-display mb-2">Privacy Policy</h1>
      <p className="text-caption text-ink/50 mb-10">Last updated: 9 December 2026</p>

      <div className="legal-prose">
        <p>
          This Privacy Policy explains how we collect, use, and look after your
          personal information when you visit our store or place an order. We
          take your privacy seriously and only collect what we need to run the
          store and get your order to you.
        </p>

        <h2>Information we collect</h2>
        <p>When you shop with us, we may collect:</p>
        <ul>
          <li>Your email address (used to send your order details).</li>
          <li>Your WhatsApp or phone number (used to contact you about your order).</li>
          <li>Your shipping address (used to deliver your order).</li>
          <li>Your order details (what you bought and when).</li>
          <li>Usage information that helps us understand how the site and our advertising are performing.</li>
        </ul>

        <h2>How we use your information</h2>
        <p>We use your information only to:</p>
        <ul>
          <li>Process and confirm your purchase.</li>
          <li>Deliver your order and keep you updated about it.</li>
          <li>Respond to your questions and provide support.</li>
          <li>Keep the store secure and working properly.</li>
        </ul>
        <p>
          <strong>We never sell your personal information</strong>. We use it to
          run the store, fulfil your order, and measure and improve our
          advertising as described below.
        </p>

        <h2>Emails we send</h2>
        <ul>
          <li>Emails about an order you placed, such as the confirmation and the shipping notice.</li>
          <li>A check-in about two weeks after your order is sent.</li>
          <li>
            If you enter your email at checkout and do not finish, we save it and may send up to two
            reminders.
          </li>
          <li>Offers and discounts, only if you tick the box at checkout.</li>
        </ul>
        <p>
          Check-ins, reminders and offers have an unsubscribe link. They are sent through our email
          provider, SendGrid.
        </p>

        <h2>Refund requests</h2>
        <p>
          If you send a refund request, we collect your order number, email
          address, description of the problem and photos. They are sent to us by
          email through our email provider, SendGrid, and we use them only to
          assess and answer your request.
        </p>

        <h2>Payment information</h2>
        <p>
          We do not see or store your full card details. Card payments are
          handled securely and processed off our servers, so your card number
          never reaches us.
        </p>

        <h2>How long we keep your information</h2>
        <p>
          We keep your order information for as long as we need it to run the
          business and meet our legal and tax obligations. You can ask us to
          remove your contact details at any time; where we can, we will remove
          them while keeping the minimum order record the law requires.
        </p>

        <h2>Your choices</h2>
        <p>
          You can ask us to access, correct, or delete the personal information
          we hold about you. To make a request, just get in touch using the
          contact details below.
        </p>

        <h2>Cookies</h2>
        <p>
          We use a small number of cookies to keep the site working and to
          measure how it is used. We also use third-party advertising cookies,
          described below. You can control cookies through your browser
          settings.
        </p>

        <h2>Advertising and the Meta Pixel</h2>
        <p>
          We use the Meta Pixel, a tracking tool from Meta Platforms (Facebook
          and Instagram). It sets cookies and sends Meta information about your
          visit: your IP address, browser and device details, the pages you view,
          and actions such as viewing the product, choosing to buy, starting
          checkout and completing a purchase (including the order value and an
          order reference). Meta may also collect details you enter in forms on
          our site, such as your email or phone number, in a hashed form, to
          match your visit to a Meta account.
        </p>
        <p>
          When you complete a purchase, our server also sends Meta the order
          value and reference, your IP address, browser details and Meta cookie
          identifiers, and your email, phone number, name, city, state, postcode
          and country in a hashed form.
        </p>
        <p>
          We use this to measure our ads and to show them to people who are
          likely to be interested. Meta may link this information to your account
          and use it under its own{" "}
          <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
          . You can manage this in your{" "}
          <a href="https://www.facebook.com/adpreferences" target="_blank" rel="noopener noreferrer">
            Meta ad preferences
          </a>
          , or block it with your browser settings or an ad blocker.
        </p>

        <h2>Contact us</h2>
        <p>
          If you have any questions about this policy or your information, reach
          us on WhatsApp:
        </p>
        <p>
          <a href={waUrl} target="_blank" rel="noopener noreferrer">
            Message us on WhatsApp{waNumber ? ` (${waNumber})` : ""}
          </a>
        </p>
      </div>
    </article>
  );
}
