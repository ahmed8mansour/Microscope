"use client";

import { useState } from "react";
import { BUNDLE_TIERS } from "@/lib/config/bundles";
import { formatAmountShort } from "@/lib/config/product";

interface VoucherFieldProps {
  initialCode: string;
  quantity: number;
  voucher?: { amount: number; targetQuantity: number };
  error?: string;
  checking: boolean;
  onApply: (code: string) => void;
}

export default function VoucherField({ initialCode, quantity, voucher, error, checking, onApply }: VoucherFieldProps) {
  const [value, setValue] = useState(initialCode);
  const apply = () => onApply(value.trim().toUpperCase());
  const tier = BUNDLE_TIERS.find((t) => t.quantity === voucher?.targetQuantity);

  return (
    <section className="co-card">
      <label htmlFor="voucher" className="co-label">
        Voucher code (optional)
      </label>
      <div className="flex gap-2">
        <input
          id="voucher"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          // Enter must apply the code, not submit the payment form.
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
          }}
          autoComplete="off"
          maxLength={30}
          className="co-field font-body uppercase"
        />
        <button
          type="button"
          onClick={apply}
          disabled={checking}
          className="flex-none rounded-xl border border-leaf-accent px-4 font-body font-semibold text-leaf-accent-ink cursor-pointer"
        >
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      <p role="status" className="mt-2 font-body text-sm">
        {error ? (
          <span className="text-danger">{error}</span>
        ) : voucher && tier ? (
          voucher.targetQuantity === quantity ? (
            <span className="text-leaf-accent-ink">{formatAmountShort(voucher.amount)} off applied.</span>
          ) : (
            <span className="text-leaf-muted">
              This voucher gives {formatAmountShort(voucher.amount)} off the {tier.name}. Choose it above to use it.
            </span>
          )
        ) : null}
      </p>
    </section>
  );
}
