"use client";

import { useSyncExternalStore } from "react";
import { SHIPPING_LABEL, estimatedArrival } from "@/lib/config/shipping";

// confirmed: true because the owner confirmed (2 Dec 2026): 4.7/5 and 320 families sold. Set false to hide it on published builds.
// Set true only once 4.7/5 and "hundreds of families" can be backed by real orders and reviews.
const RATING = { confirmed: true, score: "4.7/5", line: "Join hundreds of happy families" };

const POINTS = [
  SHIPPING_LABEL,
  "14-day returns for faulty or damaged items",
  "Built-in screen and 8 LEDs",
  "4 hr battery, USB-C charging",
];

const CARD = "rounded-2xl border border-[#FFD9A8] bg-[#FFF4E2] px-4 py-2 shadow-[0_4px_10px_-6px_rgba(194,65,12,0.45)]";

const subscribe = () => () => {};
const arrivalText = () =>
  estimatedArrival(new Date()).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "short" });

export default function TrustBlock({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  // Empty on the server, so a build-time date is never shown.
  const arrival = useSyncExternalStore(subscribe, arrivalText, () => "");

  const showRating = RATING.confirmed || process.env.NODE_ENV !== "production";

  // One line above the summary, so it is on the first screen at any window height.
  if (compact) {
    return (
      <p className={`${CARD} !py-2 text-center font-body text-xs font-semibold text-ink ${className}`}>
        {showRating && <>★ {RATING.score} · </>}
        Free shipping · Arrives approx. <span className="text-[#C2410C]">{arrival}</span>
      </p>
    );
  }

  return (
    <div className={`space-y-2 text-left font-body text-sm font-semibold text-ink ${className}`}>
      {showRating && (
        <div className={`${CARD} flex items-center justify-center gap-3`}>
          <span aria-hidden className="flex -space-x-2">
            {/* AI faces cropped from the library: published builds label them (below) */}
            {[
              ["07", "50% 26%"],
              ["08", "66% 36%"],
              ["19", "38% 30%"],
              ["18", "62% 42%"],
              ["02", "70% 30%"],
            ].map(([file, pos]) => (
              <span
                key={file}
                className="h-7 w-7 rounded-full border-2 border-white bg-no-repeat"
                style={{ backgroundImage: `url(/images/wall/img-${file}.jpg)`, backgroundSize: "300%", backgroundPosition: pos }}
              />
            ))}
          </span>
          <span className="text-center leading-tight">
            <span aria-hidden className="mr-2 text-[#F28C28]">★★★★★</span>
            {RATING.score}
            <span className="block">{RATING.line}</span>
            {process.env.NODE_ENV === "production" && <span className="block text-[10px] font-normal text-leaf-muted">AI illustrations</span>}
          </span>
        </div>
      )}

      <ul className={`${CARD} space-y-1.5`}>
        {POINTS.map((p) => (
          <li key={p} className="flex items-center gap-2">
            <span aria-hidden className="inline-flex h-4 w-4 flex-none items-center justify-center rounded-full bg-[#F28C28] text-[10px] text-white">✓</span>
            {p}
          </li>
        ))}
      </ul>

      <p className={`${CARD} flex items-center gap-3`}>
        <svg aria-hidden viewBox="0 0 24 24" width={28} height={28} className="flex-none text-[#F28C28]" fill="currentColor">
          <path d="M2 5h12v11H2zM15 9h4l3 4v3h-7z" />
          <circle cx="6" cy="17.5" r="2.2" className="text-leaf-ink" />
          <circle cx="17.5" cy="17.5" r="2.2" className="text-leaf-ink" />
        </svg>
        <span>
          Estimated arrival <span className="text-[#C2410C]">{arrival}</span>
        </span>
      </p>
    </div>
  );
}
