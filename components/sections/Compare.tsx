"use client";

import Eyebrow from "@/components/ui/Eyebrow";
import { useReveal } from "@/lib/useReveal";

const ROWS = [
  { title: "Everyone sees it at once", line: "Built-in screen, no taking turns", other: false },
  { title: "Goes where the bug is", line: "Handheld, no desk or slides", other: false },
  { title: "Brings its own daylight", line: "8 LEDs around the lens", other: true },
  { title: "Focus with one thumb", line: "Roll until it is sharp", other: true },
  { title: "Keep the evidence", line: "Take a photo of what you found", other: false },
  { title: "Lasts the whole afternoon", line: "4 hr runtime, USB-C charge", other: false },
];

function Mark({ yes, us }: { yes: boolean; us?: boolean }) {
  const tone = us ? "bg-leaf-accent text-white" : yes ? "bg-leaf-chip text-leaf-accent" : "bg-[#FBE4DA] text-[#C2410C]";
  return (
    <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${tone}`}>
      <span aria-hidden>{yes ? "✓" : "✕"}</span>
      <span className="sr-only">{yes ? "Yes" : "No"}</span>
    </span>
  );
}

export default function Compare() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section
      id="compare"
      data-tint="mint"
      className="leaf-scope leaf-tint-mint leaf-on-backdrop relative py-[var(--space-9)]"
    >
      <div ref={ref} className="mx-auto w-full max-w-3xl px-4 text-center md:px-6">
        <Eyebrow data-reveal className="mb-4">WHY CHOOSE US</Eyebrow>
        <h2 data-reveal className="text-h2 mb-10 text-ink">Why choose Microwonders?</h2>
        <div data-reveal className="rounded-[34px] border border-[color:var(--leaf-card-border)] bg-[color:var(--leaf-card)] p-3 shadow-[var(--leaf-card-shadow)] md:p-6">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="font-utility text-[10px] uppercase md:text-xs">
                <th className="w-[52%] p-2 text-right">
                  <span className="nb-hand hidden text-[28px] normal-case md:inline">that&rsquo;s us! &rarr;</span>
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col" className="break-words rounded-t-2xl bg-leaf-accent p-1 py-3 text-center text-white">Micro&shy;wonders</th>
                <th scope="col" className="p-1 text-center text-leaf-muted">Eyepiece micro&shy;scope</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.title} className="border-t border-[color:var(--leaf-card-border)]">
                  <th scope="row" className="p-2 py-4 font-normal">
                    <span className="block font-display text-base text-ink md:text-lg">{r.title}</span>
                    <span className="block font-body text-xs text-leaf-muted md:text-sm">{r.line}</span>
                  </th>
                  <td className="bg-leaf-chip/60 text-center"><Mark yes us /></td>
                  <td className="text-center"><Mark yes={r.other} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
