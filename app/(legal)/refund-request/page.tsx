import type { Metadata } from "next";
import Link from "next/link";
import RefundRequestForm from "./RefundRequestForm";

export const metadata: Metadata = {
  title: "Request a Refund — The Field Microscope",
  description: "Send us a refund request with your order details and photos.",
};

export default function RefundRequestPage() {
  return (
    <article>
      <h1 className="text-h2 font-display mb-2">Request a refund</h1>
      <p className="legal-prose mb-8">
        For items that are faulty, damaged, or not as described, reported within
        14 days of delivery. <Link href="/refund-policy" className="underline">Read the full policy</Link>.
      </p>

      <div className="legal-prose">
        <h2>How it works</h2>
        <ol className="list-decimal pl-6 mb-8">
          <li>Fill in the form, add your photos and send it.</li>
          <li>We review it and reply by email within 2 business days.</li>
          <li>
            If approved, the money goes back to your original payment method. If
            not, we tell you why.
          </li>
        </ol>
      </div>

      <RefundRequestForm />
    </article>
  );
}
