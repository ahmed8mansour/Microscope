"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Eyebrow from "@/components/ui/Eyebrow";
import CTAButton from "@/components/ui/CTAButton";

const STOPS = [
  { file: "18", time: "8:00 am", place: "Breakfast", note: "strawberry seeds!", glow: "#FFD166" },
  { file: "28", time: "10:00 am", place: "Backyard", note: "what’s on this leaf?", glow: "#A8E063" },
  { file: "12", time: "12:00 pm", place: "Bush walk", note: "moss is so soft?!", glow: "#62C6AD" },
  { file: "16", time: "3:00 pm", place: "Beach", note: "barnacle city", glow: "#5EB6FF" },
  { file: "03", time: "6:00 pm", place: "Dusk", note: "one more bug", glow: "#FF7A3D" },
  { file: "23", time: "7:30 pm", place: "Bedtime", note: "one last flower", glow: "#7A6BC4" },
];

const LAST = STOPS.length - 1;
const SCROLL_PER_STOP = 55; // vh
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

/**
 * One round lens that stays on screen while the page scrolls through a day.
 * Between moments the picture blurs, swaps and sharpens, like refocusing.
 * Under reduced motion the pictures swap with no blur or zoom.
 */
export default function DayStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const shotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const travel = rect.height - window.innerHeight;
      const pos = clamp(travel > 0 ? -rect.top / travel : 0) * LAST;
      shotRefs.current.forEach((el, k) => {
        if (!el) return;
        const d = Math.abs(pos - k);
        el.style.opacity = reduce ? (Math.round(pos) === k ? "1" : "0") : String(clamp((0.65 - d) / 0.3));
        el.style.filter = reduce ? "none" : `blur(${Math.min(18, Math.max(0, d - 0.15) * 40)}px)`;
        el.style.transform = reduce ? "none" : `scale(${1 + Math.min(d, 1) * 0.35})`;
      });
      if (ringRef.current && !reduce) ringRef.current.style.rotate = `${pos * 60}deg`;
      setIndex(Math.round(pos));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function goTo(k: number) {
    const section = sectionRef.current;
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (k / LAST) * (section.offsetHeight - window.innerHeight), behavior: "smooth" });
  }

  const stop = STOPS[index];

  return (
    <section
      id="day-story"
      ref={sectionRef}
      data-tint="mint"
      aria-label="A day with the scope, from breakfast to bedtime"
      className="leaf-scope leaf-tint-mint leaf-on-backdrop relative"
      style={{ height: `${100 + LAST * SCROLL_PER_STOP}svh` }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center gap-5 px-6 md:flex-row md:gap-16">
        <div className="text-center md:w-[340px] md:text-left">
          <Eyebrow className="mb-3">FIELD NOTES &middot; ONE SATURDAY</Eyebrow>
          <h2 className="text-h2 text-ink">A day with the scope</h2>
          <div className="mt-4 md:mt-10">
            <p className="font-display text-3xl text-ink tabular-nums md:text-5xl">{stop.time}</p>
            <p className="font-utility text-sm uppercase tracking-widest text-leaf-accent-ink">{stop.place}</p>
            <p className="nb-hand mt-2 text-[30px] md:text-[40px]">{stop.note}</p>
          </div>
        </div>

        <div className="flex flex-col items-center">
          <div className="relative aspect-square w-[min(74vw,38svh)] md:w-[min(44vw,64svh)]">
            {/* soft glow that follows the time of day */}
            <span aria-hidden className="absolute -inset-6 rounded-full opacity-60 blur-2xl transition-colors duration-700" style={{ background: stop.glow }} />
            <span ref={ringRef} aria-hidden className="absolute -inset-5 rounded-full border-[6px] border-dotted border-leaf-ink/30" />
            <div className="relative h-full w-full overflow-hidden rounded-full border-[10px] border-[#0C3B33] bg-[#0C3B33] shadow-[var(--leaf-card-shadow)]">
              {STOPS.map((s, k) => (
                <div
                  key={s.file}
                  ref={(el) => {
                    shotRefs.current[k] = el;
                  }}
                  aria-hidden={k !== index}
                  className="absolute inset-0"
                  style={{ opacity: k === 0 ? 1 : 0 }}
                >
                  <Image
                    src={`/images/wall/img-${s.file}.jpg`}
                    alt={`${s.place}: a child with the handheld microscope`}
                    fill
                    sizes="(min-width: 768px) 44vw, 74vw"
                    className="object-cover"
                  />
                </div>
              ))}
              {/* glass highlight */}
              <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_22%,rgba(255,255,255,0.35),transparent_35%)]" />
            </div>
          </div>

          <ol className="mt-3 flex gap-1">
            {STOPS.map((s, k) => (
              <li key={s.file}>
                <button
                  type="button"
                  onClick={() => goTo(k)}
                  aria-label={`${s.place}, ${s.time}`}
                  aria-current={k === index ? "step" : undefined}
                  className="group flex h-8 w-8 cursor-pointer items-center justify-center"
                >
                  <span className="h-2.5 w-2.5 rounded-full bg-leaf-ink/25 transition-all group-aria-[current]:w-7 group-aria-[current]:bg-leaf-accent" />
                </button>
              </li>
            ))}
          </ol>

          <div className="mt-3">
            <CTAButton href="/checkout" className="leaf-buy">Plan their first Saturday</CTAButton>
          </div>
        </div>
      </div>
    </section>
  );
}
