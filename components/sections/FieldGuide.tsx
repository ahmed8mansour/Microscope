"use client";

import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import { useReveal } from "@/lib/useReveal";
import { DELIVERY_ESTIMATE, SHIPPING_LABEL } from "@/lib/config/shipping";

// Answers repeat what the landing page and refund policy already say.
const QUESTIONS = [
  ["What age is it for?", "Ages 5 to 12."],
  ["How do I use it?", "Rest it on a leaf, roll the focus wheel with your thumb, and look at the screen."],
  ["How long does the battery last?", "About 4 hours per charge. It charges by USB-C."],
  ["How fast will it arrive?", `${SHIPPING_LABEL}. Delivery in ${DELIVERY_ESTIMATE}.`],
  ["What if something is wrong with it?", "If it arrives faulty, damaged or not as described, tell us within 14 days of receiving it for a refund."],
  ["What is in the box?", "Microscope, USB-C cable, wrist strap, cleaning cloth and a field guide card."],
];

export default function FieldGuide() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section
      id="field-guide"
      data-tint="pollen"
      className="leaf-scope leaf-tint-pollen leaf-on-backdrop relative py-[var(--space-9)]"
    >
      <div ref={ref} className="mx-auto grid w-full max-w-6xl gap-10 px-6 md:grid-cols-2 md:px-12">
        <div>
          <Eyebrow data-reveal className="mb-4">FIELD GUIDE &middot; COMMON QUESTIONS</Eyebrow>
          <h2 data-reveal className="text-h2 mb-8 text-ink">Ask the field guide</h2>
          <div data-reveal className="space-y-3">
            {QUESTIONS.map(([q, a], i) => (
              <details key={q} name="field-guide" open={i === 0} className="group rounded-3xl border border-[color:var(--leaf-card-border)] bg-white px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-body font-semibold text-ink">
                  {q}
                  <span aria-hidden className="text-xl text-leaf-accent transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
                </summary>
                <p className="mt-3 font-body text-sm text-leaf-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
        <figure data-reveal className="self-center">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[34px] border-8 border-white shadow-[var(--leaf-card-shadow)]">
            <Image src="/images/wall/img-24.jpg" alt="Children looking at a leaf with the handheld microscope" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </figure>
      </div>
    </section>
  );
}
