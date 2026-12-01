"use client";

import { useState } from "react";
import Image from "next/image";
import { useReveal } from "@/lib/useReveal";

const TAGS = [
  {
    note: "look closer!",
    title: "Out the door",
    line: "Rest it on a leaf, a fence, a sleeve.",
    more: "No slides to prepare. No eyepiece to squint through.",
    tilt: "-2deg",
    photo: "05",
  },
  {
    note: "roll it slowly",
    title: "Hands on",
    line: "A ribbed grip and a focus control you roll with your thumb.",
    more: "Easy for small hands to hold.",
    tilt: "1.4deg",
    photo: "10",
  },
  {
    note: "come see!",
    title: "A screen with a job",
    line: "It shows what the lens sees, so you’re looking closer at the real thing in your hand.",
    more: "Press a button to take a photo of what you found.",
    tilt: "-1.2deg",
    photo: "01",
  },
];

export default function SpecimenTags() {
  const ref = useReveal<HTMLDivElement>();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section
      id="specimen-tags"
      data-tint="pollen"
      aria-label="What it is like to use"
      className="leaf-scope leaf-tint-pollen leaf-on-backdrop relative py-[var(--space-8)]"
    >
      <div ref={ref} className="mx-auto grid max-w-[420px] gap-10 px-6 md:max-w-5xl md:grid-cols-3 md:gap-8">
        {TAGS.map((t, i) => (
          // The reveal animates this wrapper's transform, so the lift lives on the button.
          <div key={t.title} data-reveal className="flex">
            <button
              type="button"
              aria-expanded={open === i}
              onClick={() => setOpen(open === i ? null : i)}
              className="group relative flex w-full flex-col items-start rounded-[24px] border border-[color:var(--leaf-card-border)] bg-[color:var(--leaf-card)] p-6 pt-8 text-left shadow-[var(--leaf-card-shadow)] transition-transform duration-200 hover:-translate-y-2 aria-expanded:-translate-y-2 motion-reduce:transition-none"
              style={{ rotate: t.tilt }}
            >
              <span aria-hidden className="nb-tape -top-4 left-1/2 -translate-x-1/2" />
              <span className="relative mb-4 block aspect-[4/3] w-full overflow-hidden rounded-2xl">
                <Image src={`/images/wall/img-${t.photo}.jpg`} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </span>
              <span className="nb-hand -rotate-3 text-[30px]">{t.note}</span>
              <span className="mt-2 font-display text-xl text-ink">{t.title}</span>
              <span className="mt-1 font-body text-sm text-leaf-muted">{t.line}</span>
              <span className="mt-3 font-body text-sm font-semibold text-leaf-accent-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-expanded:opacity-100 motion-reduce:transition-none">
                {t.more}
              </span>
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
