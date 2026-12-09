"use client";

import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import type { Appearance } from "@stripe/stripe-js";
import { getStripe } from "@/features/payment/lib/stripe-client";
import { shippingAddressSchema, type ShippingAddressInput } from "@/features/shipping";
import { PRODUCT, computeAmount, formatAmountShort } from "@/lib/config/product";
import { quantityFromParam } from "@/lib/config/checkout";
import { useSearchParams } from "next/navigation";
import BundleSelector from "@/components/ui/BundleSelector";
import { contactSchema, emailSchema, type ContactInput } from "../schemas/checkout.schema";
import { ApiError, saveCheckoutContact, useCreateIntent, useVoucher } from "../hooks/use-checkout";
import VoucherField from "./VoucherField";
import AddressFields from "./AddressFields";
import OrderSummary, { LookPhotos } from "./OrderSummary";
import TrustBlock from "./TrustBlock";

type CheckoutValues = ContactInput & ShippingAddressInput;

// Top-to-bottom field order, used to jump to the first invalid one.
const FIELD_ORDER: (keyof CheckoutValues)[] = [
  "email",
  "whatsapp",
  "recipientName",
  "country",
  "line1",
  "city",
  "state",
  "postalCode",
  "line2",
];

// Stripe Elements theme: mint/teal, white fields — matches the checkout's own
// compact inputs. Pure styling; no effect on the payment flow.
const STRIPE_APPEARANCE: Appearance = {
  theme: "flat",
  variables: {
    colorPrimary: "#0B7A6C",
    colorBackground: "#FFFFFF",
    colorText: "#0C3B33",
    colorTextSecondary: "#35645A",
    colorTextPlaceholder: "#5F8179",
    colorDanger: "#C0362C",
    fontFamily: '"Instrument Sans", system-ui, sans-serif',
    borderRadius: "12px",
    spacingUnit: "4px",
    fontSizeBase: "16px",
  },
  rules: {
    ".Input": {
      border: "1px solid rgba(12, 59, 51, 0.13)",
      boxShadow: "none",
      padding: "12px 14px",
    },
    ".Input:focus": {
      border: "1px solid #0B7A6C",
      boxShadow: "0 0 0 3px rgba(11, 122, 108, 0.18)",
    },
    ".Label": { color: "#35645A", fontWeight: "500", marginBottom: "4px" },
    ".Tab": { border: "1px solid rgba(12, 59, 51, 0.13)", boxShadow: "none" },
    ".Tab--selected": { border: "1px solid #0B7A6C", boxShadow: "0 0 0 3px rgba(11, 122, 108, 0.18)" },
  },
};

interface CheckoutFormProps {
  // Called after Stripe confirms the payment inline (no redirect). The parent
  // then server-verifies (via /confirm) before showing success.
  onPaid: (paymentIntentId: string, clientSecret: string) => void;
}

// The whole checkout on one page. Deferred PaymentIntent flow: the Payment
// Element is mounted with just mode/amount/currency, quantity changes are a
// client-side `elements.update`, and the order + intent are created once, at
// pay time, with the server-computed total.
function StepHeading({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-3 flex items-center gap-3 font-display text-xl text-ink">
      <span aria-hidden className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-leaf-accent font-body text-sm text-white">
        {n}
      </span>
      {children}
    </h2>
  );
}

function CheckoutFields({ onPaid }: CheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const createIntent = useCreateIntent();

  const form = useForm<CheckoutValues>({
    defaultValues: {
      email: "",
      whatsapp: "",
      recipientName: "",
      country: "AU",
      state: "",
      city: "",
      line1: "",
      line2: "",
      postalCode: "",
    },
  });
  const {
    register,
    formState: { errors },
  } = form;

  const params = useSearchParams();
  const initialQuantity = quantityFromParam(params.get("qty"));
  const [quantity, setQuantity] = useState(initialQuantity);
  // The email's "Use my voucher" link fills this in.
  const [initialVoucher] = useState(() => params.get("voucher") ?? "");
  const [voucherCode, setVoucherCode] = useState(initialVoucher);
  const voucherQuery = useVoucher(voucherCode);
  // A failed re-check keeps old data, so the error wins.
  const voucher = voucherQuery.isError ? undefined : voucherQuery.data;
  const discount = voucher && voucher.targetQuantity === quantity ? voucher.amount : 0;
  const total = computeAmount(quantity) - discount;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // undefined until the customer touches the offers box, so a revisit never removes consent.
  const [marketing, setMarketing] = useState<boolean>();

  function rememberContact(offers = marketing) {
    const email = emailSchema.safeParse(form.getValues("email"));
    if (email.success) saveCheckoutContact({ email: email.data, quantity, marketing: offers });
  }

  // The Payment Element's amount must match what the server will charge.
  useEffect(() => {
    elements?.update({ amount: total });
  }, [elements, total]);

  function applyVoucher(code: string) {
    if (code === voucherCode && code) void voucherQuery.refetch();
    else setVoucherCode(code);
  }

  async function onValid(data: CheckoutValues) {
    // Guards against double-submission (FR-004).
    if (!stripe || !elements || submitting) return;

    // Zod is the source of truth (same schemas the server re-validates).
    form.clearErrors();
    setError(null);
    const contact = contactSchema.safeParse(data);
    const address = shippingAddressSchema.safeParse(data);
    if (!contact.success || !address.success) {
      const issues = [...(contact.error?.issues ?? []), ...(address.error?.issues ?? [])];
      for (const issue of issues) {
        const field = issue.path[0] as keyof CheckoutValues;
        const empty = !String(data[field] ?? "").trim();
        form.setError(field, { message: empty ? "Required" : issue.message });
      }
      const first = FIELD_ORDER.find((f) => issues.some((i) => i.path[0] === f));
      // Next tick: a hidden address field is revealed by its error first.
      setTimeout(() => {
        const el = first ? document.getElementById(first) : null;
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }, 0);
      return;
    }

    setSubmitting(true);

    // 1. Validate the payment details before doing any server work.
    const { error: submitError } = await elements.submit();
    if (submitError) {
      setError(submitError.message ?? "Please check your payment details and try again.");
      setSubmitting(false);
      return;
    }

    // 2. Create the order + address snapshot + intent with the final quantity.
    //    The server derives the total; the client never sends an amount.
    let created;
    try {
      created = await createIntent.mutateAsync({
        email: contact.data.email,
        whatsapp: contact.data.whatsapp,
        shippingAddress: address.data,
        quantity,
        marketingOptIn: marketing,
        ...(voucher && discount > 0 ? { voucherCode: voucher.code } : {}),
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === "invalid_voucher") void voucherQuery.refetch();
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
      return;
    }

    // 3. Confirm the freshly-created intent. Card details already collected in
    //    the mounted Element, so no re-entry on failure.
    const { error: confirmError, paymentIntent } = await stripe.confirmPayment({
      elements,
      clientSecret: created.clientSecret,
      confirmParams: { return_url: `${window.location.origin}/checkout` },
      redirect: "if_required",
    });

    if (confirmError) {
      setError(confirmError.message ?? "Payment could not be completed. Please try again.");
      setSubmitting(false);
      return;
    }

    if (paymentIntent) {
      onPaid(paymentIntent.id, created.clientSecret);
    }
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(onValid)}
        className="co-compact grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6"
      >
        {/* First in the DOM so it sits on top on phones; right column on large screens. */}
        <aside className="lg:col-start-2 lg:row-start-1">
          <TrustBlock compact className="mb-2" />
          <OrderSummary quantity={quantity} voucherAmount={discount} />

          {/* One Pay button: a bar fixed to the bottom on phones, under the summary on large screens. */}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[color:var(--leaf-card-border)] bg-white px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:static lg:mt-3 lg:border-0 lg:bg-transparent lg:p-0">
            {error && (
              <p role="alert" className="mb-2 text-center text-sm text-danger">
                {error}
              </p>
            )}
            <button type="submit" disabled={!stripe || submitting || voucherQuery.isFetching} className="co-btn font-body">
              {submitting ? "Processing…" : `Pay ${formatAmountShort(total)} ${PRODUCT.currency}`}
            </button>
          </div>
          <TrustBlock className="mt-3 hidden lg:block" />
          <LookPhotos />
        </aside>

        <div className="space-y-3 text-left lg:col-start-1 lg:row-start-1">
          <BundleSelector quantity={quantity} onChange={setQuantity} disabled={submitting} />

          <VoucherField
            initialCode={initialVoucher}
            quantity={quantity}
            voucher={voucher}
            error={voucherQuery.error?.message}
            checking={voucherQuery.isFetching}
            onApply={applyVoucher}
          />

          <section className="co-card">
            <StepHeading n={1}>Who is the explorer?</StepHeading>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className="co-label">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register("email", { onBlur: () => rememberContact() })}
                  className="co-field font-body"
                />
                {errors.email && <p className="text-sm text-danger mt-1">{errors.email.message}</p>}
              </div>
              <div>
                <label htmlFor="whatsapp" className="co-label">
                  WhatsApp number
                </label>
                <input
                  id="whatsapp"
                  type="tel"
                  autoComplete="tel"
                  {...register("whatsapp")}
                  className="co-field font-body"
                />
                {errors.whatsapp && <p className="text-sm text-danger mt-1">{errors.whatsapp.message}</p>}
              </div>
            </div>
            <p className="mt-2 font-body text-xs text-leaf-muted">
              Your order confirmation goes to this email. We use WhatsApp for delivery contact. If you do not
              finish checkout, we may email you up to two reminders. Unsubscribe any time.
            </p>
            <label className="mt-2 flex items-center gap-2 font-body text-sm text-ink">
              <input
                type="checkbox"
                checked={marketing ?? false}
                onChange={(e) => {
                  setMarketing(e.target.checked);
                  rememberContact(e.target.checked);
                }}
                className="h-4 w-4 accent-[#0B7A6C]"
              />
              Email me offers and discounts
            </label>
          </section>

          <section className="co-card">
            <StepHeading n={2}>Where should it land?</StepHeading>
            <AddressFields />
          </section>

          <section className="co-card">
            <StepHeading n={3}>Pay</StepHeading>
            <PaymentElement options={{ layout: "tabs" }} />
          </section>
          <TrustBlock className="lg:hidden" />
        </div>
      </form>
    </FormProvider>
  );
}

export default function CheckoutForm({ onPaid }: CheckoutFormProps) {
  const initialQuantity = quantityFromParam(useSearchParams().get("qty"));
  return (
    <Elements
      stripe={getStripe()}
      options={{
        mode: "payment",
        amount: computeAmount(initialQuantity),
        // Stripe expects a lowercase ISO currency code here.
        currency: PRODUCT.currency.toLowerCase(),
        appearance: STRIPE_APPEARANCE,
      }}
    >
      <CheckoutFields onPaid={onPaid} />
    </Elements>
  );
}
