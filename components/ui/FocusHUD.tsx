"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The focus-wheel HUD. A small fixed dial that turns like a microscope's focus
 * wheel as the page scrolls, reading 1× to 200× like the left ruler. Hidden over
 * the hero, on phones, and under reduced motion. No React re-renders per frame.
 */
export default function FocusHUD() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<SVGSVGElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setEnabled(true);

    let raf = 0;
    let shown = 0; // eased 0→1 visibility
    const loop = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      shown += ((window.scrollY > window.innerHeight * 0.6 ? 1 : 0) - shown) * 0.1;

      if (wrapRef.current) {
        wrapRef.current.style.opacity = shown.toFixed(3);
        wrapRef.current.style.transform = `translateY(${((1 - shown) * 12).toFixed(1)}px)`;
      }
      if (wheelRef.current) {
        wheelRef.current.style.transform = `rotate(${(p * 360).toFixed(2)}deg)`;
      }
      if (numRef.current) {
        numRef.current.textContent = String(Math.round(1 + p * 199));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!enabled) return null;

  const ticks = Array.from({ length: 24 }, (_, k) => k);

  return (
    <div
      ref={wrapRef}
      aria-hidden
      className="fixed z-40 pointer-events-none hidden md:block bottom-8 right-8"
      style={{ opacity: 0 }}
    >
      <div
        className="relative grid place-items-center rounded-full bg-[#0C3B33]/90"
        style={{ width: 92, height: 92 }}
      >
        <svg
          ref={wheelRef}
          width="92"
          height="92"
          viewBox="0 0 92 92"
          className="absolute inset-0"
        >
          {ticks.map((k) => {
            const ang = (k / 24) * Math.PI * 2;
            const major = k % 6 === 0;
            const r1 = 43;
            const r2 = major ? 34 : 39;
            return (
              <line
                key={k}
                x1={46 + Math.cos(ang) * r1}
                y1={46 + Math.sin(ang) * r1}
                x2={46 + Math.cos(ang) * r2}
                y2={46 + Math.sin(ang) * r2}
                stroke="var(--mauve-400)"
                strokeOpacity={major ? 0.9 : 0.32}
                strokeWidth={major ? 1.6 : 1}
                strokeLinecap="round"
              />
            );
          })}
          <circle cx="46" cy="46" r="29" fill="none" stroke="var(--mauve-400)" strokeOpacity="0.16" />
        </svg>

        <div className="relative text-center leading-none">
          <span className="font-utility text-white text-lg font-semibold tabular-nums">
            <span ref={numRef}>1</span>
            <span className="text-mauve-300">×</span>
          </span>
          <span className="block font-utility text-[9px] tracking-[0.22em] text-white/45 mt-1">
            FOCUS
          </span>
        </div>
      </div>
    </div>
  );
}
