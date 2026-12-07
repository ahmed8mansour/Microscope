"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useConfirm } from "@/features/payment/hooks/use-confirm";
import CheckoutForm from "@/features/checkout/components/CheckoutForm";
import CheckoutHeader from "@/features/checkout/components/CheckoutHeader";
import { DELIVERY_ESTIMATE } from "@/lib/config/shipping";
import { getWhatsAppSupportUrl } from "@/lib/config/support";
import { trackFunnelEvent } from "@/features/analytics/lib/track";
import { trackPixel, trackPurchaseOnce } from "@/lib/pixel";
import { computeAmount } from "@/lib/config/product";
import { quantityFromParam } from "@/lib/config/checkout";

function CheckoutFlow() {
  const searchParams = useSearchParams();

  // 3-D Secure / redirect return: Stripe sends the browser back to /checkout
  // with the payment_intent + its client_secret in the URL (a fresh page load,
  // so this is read at first render). The common card path never hits this —
  // it confirms inline with no URL params.
  const returnPI = searchParams.get("payment_intent");
  const returnSecret = searchParams.get("payment_intent_client_secret");
  const isReturn = Boolean(returnPI && returnSecret);

  const [step, setStep] = useState<"checkout" | "confirm">(() => (isReturn ? "confirm" : "checkout"));
  const confirm = useConfirm();

  // Runs once. On a 3-D Secure return, confirm server-side and strip the secret
  // from the address bar so it doesn't linger in history. Otherwise record that
  // the checkout (payment) page was presented (FR-027).
  const handledLoad = useRef(false);
  useEffect(() => {
    if (handledLoad.current) return;
    handledLoad.current = true;
    if (isReturn && returnPI && returnSecret) {
      confirm.mutate({ paymentIntentId: returnPI, clientSecret: returnSecret });
      window.history.replaceState(null, "", "/checkout");
      // Only now that the secret is out of the URL (see lib/pixel).
      window.__loadMetaPixel?.();
    } else {
      trackFunnelEvent("payment");
      trackPixel("InitiateCheckout", computeAmount(quantityFromParam(searchParams.get("qty"))));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Purchase uses the server-verified amount, never the client's total.
  const paid = confirm.data;
  useEffect(() => {
    if (paid?.status !== "success") return;
    if (paid.orderId && paid.amount !== null && paid.currency !== null) {
      trackPurchaseOnce(paid.orderId, paid.amount, paid.currency);
    }
  }, [paid]);

  // Inline confirmation (no redirect): server-verify before showing success —
  // never trust the client-side result on its own. The client secret travels in
  // the POST body (via useConfirm), not the URL.
  function handlePaid(paymentIntentId: string, clientSecret: string) {
    setStep("confirm");
    window.scrollTo(0, 0);
    confirm.mutate({ paymentIntentId, clientSecret });
  }

  return (
    <main
      className={`leaf-scope leaf-tint-mint relative min-h-dvh px-4 pt-24 md:px-6 ${
        step === "checkout" ? "pb-28 lg:pb-8" : "flex items-center justify-center pb-16"
      }`}
    >
      <CheckoutHeader />
      {step === "checkout" ? (
        <div className="mx-auto w-full max-w-xl lg:max-w-5xl">
          <ol aria-label="Progress" className="mb-4 flex items-center gap-4 font-body text-sm text-leaf-muted">
            {["Details", "Pay", "Wonder!"].map((label, i) => (
              <li key={label} aria-current={i === 0 ? "step" : undefined} className="flex items-center gap-2 aria-[current]:font-semibold aria-[current]:text-ink">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-leaf-accent/50 bg-white">{i + 1}</span>
                {label}
              </li>
            ))}
          </ol>
          <p className="text-caption mb-2 text-leaf-accent-ink">CHECKOUT &middot; NEARLY THERE</p>
          <h1 className="mb-5 font-display text-3xl text-ink lg:text-5xl">
            Almost time to <em className="text-[#C2410C]">look closer.</em>
          </h1>
          <CheckoutForm onPaid={handlePaid} />
        </div>
      ) : (
        <div className="w-full max-w-md text-center">
          <h1 className="text-h2 text-ink mb-6">Checkout</h1>
          <ConfirmView confirm={confirm} />
        </div>
      )}
    </main>
  );
}

function ConfirmView({ confirm }: { confirm: ReturnType<typeof useConfirm> }) {
  if (confirm.isPending || confirm.isIdle) {
    return <p className="font-body text-ink/70">Confirming your payment&hellip;</p>;
  }

  if (confirm.isError) {
    return (
      <div className="co-card space-y-4">
        <p className="font-body text-ink">We couldn&rsquo;t confirm this payment.</p>
        <p className="text-sm text-danger">{confirm.error.message}</p>
        <SupportButton />
      </div>
    );
  }

  const data = confirm.data;

  if (data.status === "success") {
    return (
      <div className="co-card space-y-2">
        <span className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-leaf-chip text-leaf-accent" aria-hidden>
          <svg viewBox="0 0 24 24" width={28} height={28} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
        <h2 className="text-h3 text-ink">Thank you!</h2>
        <p className="font-body text-ink/70">Your payment was successful.</p>
        <div className="mt-4 space-y-1 text-sm text-ink/70">
          <p>Order: {data.orderId}</p>
          {data.quantity !== null && <p>Quantity: {data.quantity}</p>}
          {data.amount !== null && data.currency !== null && (
            <p>
              Amount: {(data.amount / 100).toFixed(2)} {data.currency}
            </p>
          )}
          <p>Estimated delivery: {DELIVERY_ESTIMATE}</p>
          <p>A confirmation email is on its way.</p>
        </div>
        <SupportButton />
      </div>
    );
  }

  if (data.status === "pending") {
    return (
      <div className="co-card space-y-3">
        <h2 className="text-h3 text-ink">Payment processing</h2>
        <p className="font-body text-ink/70">
          We&rsquo;re still confirming your payment. We&rsquo;ll email you as soon as it&rsquo;s done.
        </p>
        <SupportButton />
      </div>
    );
  }

  if (data.status === "refunded") {
    return (
      <div className="co-card space-y-3">
        <h2 className="text-h3 text-ink">Order refunded</h2>
        <p className="font-body text-ink/70">This order has been refunded.</p>
        <SupportButton />
      </div>
    );
  }

  if (data.status === "failed") {
    return (
      <div className="co-card space-y-3">
        <h2 className="text-h3 text-ink">Payment not completed</h2>
        <p className="font-body text-ink/70">
          This payment didn&rsquo;t go through. Please start checkout again to try another card.
        </p>
        <SupportButton />
      </div>
    );
  }

  // not_found
  return (
    <div className="co-card space-y-3">
      <h2 className="text-h3 text-ink">We couldn&rsquo;t find this order</h2>
      <p className="font-body text-ink/70">
        If you believe this is a mistake, contact support.
      </p>
      <SupportButton />
    </div>
  );
}

function SupportButton() {
  return (
    <a
      href={getWhatsAppSupportUrl()}
      target="_blank"
      rel="noopener noreferrer"
      className="co-btn co-btn--auto mt-6 font-body"
    >
      Contact support on WhatsApp
    </a>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutFlow />
    </Suspense>
  );
}
