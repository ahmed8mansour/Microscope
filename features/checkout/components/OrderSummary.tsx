"use client";

import { useState } from "react";
import Image from "next/image";
import QuantityStepper from "@/components/ui/QuantityStepper";
import {
  BUNDLE,
  PRODUCT,
  computeAmount,
  computeDiscount,
  computeSubtotal,
  formatAmountShort,
  bundleTotal,
  formatPrice,
} from "@/lib/config/product";
import { DELIVERY_ESTIMATE } from "@/lib/config/shipping";

interface OrderSummaryProps {
  quantity: number;
  onQuantityChange: (next: number) => void;
  disabled: boolean;
}

// Product, quantity and price breakdown. Always open on large screens; on
// phones it folds into one bar showing the quantity and total.
export default function OrderSummary({ quantity, onQuantityChange, disabled }: OrderSummaryProps) {
  const [open, setOpen] = useState(false);
  const discount = computeDiscount(quantity);
  const total = `${formatAmountShort(computeAmount(quantity))} ${PRODUCT.currency}`;

  return (
    <div className="co-card text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="order-summary-body"
        className="flex w-full items-center justify-between gap-3 font-body text-ink cursor-pointer lg:hidden"
      >
        <span className="font-medium">
          Order summary &middot; Qty {quantity}
          <span aria-hidden className="ml-2 text-leaf-accent">{open ? "▴" : "▾"}</span>
        </span>
        <span className="font-semibold tabular-nums">{total}</span>
      </button>

      <div id="order-summary-body" className={`${open ? "mt-4 block" : "hidden"} space-y-3 lg:mt-0 lg:block`}>
        <h2 className="hidden font-display text-2xl text-ink lg:block">Your adventure</h2>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/checkout-microscope.png"
            alt=""
            width={52}
            height={64}
            className="h-16 w-[52px] flex-none object-contain"
          />
          <div>
            <p className="font-body font-semibold text-ink">The Field Microscope</p>
            <p className="font-utility text-sm text-leaf-muted">{formatPrice()}</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="font-body text-sm text-leaf-muted">Quantity</span>
          <QuantityStepper value={quantity} onChange={onQuantityChange} disabled={disabled} />
        </div>

        {quantity < BUNDLE.minQuantity && (
          <p className="co-banner !py-2 font-body text-sm">
            Buy {BUNDLE.minQuantity} and pay just {formatAmountShort(bundleTotal())} —{" "}
            {formatAmountShort(computeDiscount(BUNDLE.minQuantity))} discount
          </p>
        )}

        <dl className="space-y-1 font-body text-sm text-leaf-muted tabular-nums">
          <div className="flex justify-between gap-4">
            <dt>Subtotal</dt>
            <dd>{formatAmountShort(computeSubtotal(quantity))}</dd>
          </div>
          {discount > 0 && (
            <div className="flex justify-between gap-4">
              <dt>Bundle discount (&minus;{BUNDLE.percentOff}%)</dt>
              <dd>&minus;{formatAmountShort(discount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-4">
            <dt>Shipping (worldwide)</dt>
            <dd>Free</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Estimated delivery</dt>
            <dd>{DELIVERY_ESTIMATE}</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-[color:var(--leaf-card-border)] pt-2 text-base font-semibold text-ink">
            <dt>Total</dt>
            <dd>{total}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

// Large screens only, so the page stays short on phones.
export function LookPhotos() {
  return (
    <div className="mt-4 hidden text-left lg:block">
      <p className="text-caption mb-2 text-leaf-accent-ink">THINGS TO LOOK AT FIRST</p>
      <ul className="grid grid-cols-3 gap-2">
        {[
          { file: "01", label: "salt!" },
          { file: "09", label: "sand" },
          { file: "05", label: "grass" },
        ].map((p) => (
          <li key={p.file} className="relative aspect-[3/4] overflow-hidden rounded-xl">
            <Image src={`/images/wall/img-${p.file}.jpg`} alt="" fill sizes="120px" className="object-cover" />
            <span className="nb-hand absolute bottom-1 left-2 text-[20px]" style={{ color: "#fff", textShadow: "0 1px 4px #000" }}>{p.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
