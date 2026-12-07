"use client";

import { BUNDLE_TIERS } from "@/lib/config/bundles";

const money = (cents: number) => `A$${(cents / 100).toFixed(2)}`;

const FIRST_BENEFIT: Record<number, string> = {
  1: "1× Field Microscope",
  2: "2× Field Microscopes, so no turn-taking arguments between siblings",
  3: "3× Field Microscopes, one for every explorer",
};

interface BundleSelectorProps {
  quantity: number;
  onChange: (quantity: number) => void;
  disabled?: boolean;
}

export default function BundleSelector({ quantity, onChange, disabled = false }: BundleSelectorProps) {
  const selected = BUNDLE_TIERS.find((t) => t.quantity === quantity) ?? BUNDLE_TIERS[1];
  const saving = selected.compareAt ? selected.compareAt - selected.amount : 0;
  const unit = money(Math.round(selected.amount / selected.quantity));
  const benefits = [
    FIRST_BENEFIT[selected.quantity],
    "Free shipping",
    ...(saving ? [`Save ${money(saving)} on the single price (${unit} per microscope)`] : []),
    "Screen-free weekend and rainy-day exploring for ages 5–12",
  ];

  return (
    <div className="space-y-4 text-left font-body">
      <div role="status" className="rounded-2xl border border-leaf-accent/25 bg-leaf-accent/10 px-4 py-3">
        <p className="flex items-start gap-2 text-sm font-medium text-leaf-accent-ink">
          <span aria-hidden>✓</span>
          <span>
            Free shipping unlocked
            {saving > 0 && <> &mdash; plus {money(saving)} bundle discount</>}
          </span>
        </p>
        <div aria-hidden className="mt-2 h-2 rounded-full bg-leaf-accent" />
      </div>

      <fieldset disabled={disabled} className="space-y-3">
        <legend className="float-left mb-3 flex w-full items-center justify-between gap-3">
          <span className="font-semibold text-ink">Select your bundle</span>
          <span className="rounded-full bg-white px-3 py-1 text-sm text-leaf-muted">{unit} / microscope</span>
        </legend>
        {BUNDLE_TIERS.map((tier, i) => (
          <label
            key={tier.quantity}
            className="clear-both flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-[color:var(--leaf-card-border)] bg-white p-4 has-[:checked]:border-leaf-accent has-[:checked]:bg-[#EAF7F3]"
          >
            <input
              type="radio"
              name="bundle"
              checked={tier.quantity === quantity}
              onChange={() => onChange(tier.quantity)}
              className="h-5 w-5 flex-none accent-[#0B7A6C]"
            />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">Tier {i + 1} &middot; {tier.name}</span>
                {tier.tag && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${tier.quantity === 3 ? "bg-leaf-accent" : "bg-[#C2410C]"}`}>
                    {tier.tag}
                  </span>
                )}
              </span>
              <span className="mt-1 block text-sm text-leaf-muted">
                {tier.quantity}&times; Microscope{tier.quantity > 1 && "s"}
                <span className="ml-2 font-medium text-leaf-accent-ink">Free shipping</span>
              </span>
            </span>
            <span className="flex-none text-right tabular-nums">
              <span className="block text-lg font-bold text-ink">{money(tier.amount)}</span>
              {tier.compareAt && <s className="block text-sm text-leaf-muted">{money(tier.compareAt)}</s>}
              <span className="block text-sm text-leaf-accent-ink">
                {money(Math.round(tier.amount / tier.quantity))} each
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="rounded-2xl bg-white p-4">
        <p className="mb-2 font-semibold text-ink">
          Included with {selected.name} ({selected.quantity}&times; Microscope{selected.quantity > 1 && "s"})
        </p>
        <ul className="space-y-1 text-sm text-leaf-muted">
          {benefits.map((line) => (
            <li key={line} className="flex gap-2">
              <span aria-hidden className="text-leaf-accent">✓</span>
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
