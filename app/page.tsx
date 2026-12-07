"use client";

import { useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import SmoothScrollProvider from "@/components/ui/SmoothScrollProvider";
import CursorLens from "@/components/ui/CursorLens";
import FocusHUD from "@/components/ui/FocusHUD";
import NotebookOverlay from "@/components/ui/NotebookOverlay";
import TintBackdrop from "@/components/ui/TintBackdrop";
import Hero from "@/components/sections/Hero";
import Premise from "@/components/sections/Premise";
import Instrument from "@/components/sections/Instrument";
import FieldReports from "@/components/sections/FieldReports";
import Offer from "@/components/sections/Offer";
import Footer from "@/components/sections/Footer";
import SpecimenTags from "@/components/sections/SpecimenTags";
import DayStory from "@/components/sections/DayStory";
import Compare from "@/components/sections/Compare";
import FieldGuide from "@/components/sections/FieldGuide";
import { trackFunnelEvent } from "@/features/analytics/lib/track";
import { trackPixel } from "@/lib/pixel";
import { computeAmount, PRODUCT } from "@/lib/config/product";
import { quantityFromParam } from "@/lib/config/checkout";

const ProductScene = dynamic(() => import("@/components/scene/ProductScene"), {
  ssr: false,
});

export default function Home() {
  // Funnel entry (FR-026) — fire-and-forget, once per mount; never blocks
  // or delays the landing page.
  useEffect(() => {
    trackFunnelEvent("entry");
  }, []);

  // Meta Pixel. There is no cart, so a click on any buy link (they all lead to
  // checkout with DEFAULT_QUANTITY selected) counts as AddToCart.
  const viewed = useRef(false);
  useEffect(() => {
    if (!viewed.current) {
      viewed.current = true;
      trackPixel("ViewContent", PRODUCT.unitAmount);
    }
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href="/checkout"], a[href^="/checkout?"]');
      if (link) {
        const qty = new URL(link.getAttribute("href")!, window.location.origin).searchParams.get("qty");
        trackPixel("AddToCart", computeAmount(quantityFromParam(qty)));
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return (
    <SmoothScrollProvider>
      <CursorLens />
      <FocusHUD />
      <NotebookOverlay />
      <ProductScene />
      <main data-theme="dark" className="relative bg-paper-bone">
        <TintBackdrop />
        <Hero />
        <Premise />
        <SpecimenTags />
        {/* Leaf zoom (components/scene/SpecimenJourney) is off for now. */}
        <Instrument />
        <FieldReports />
        <DayStory />
        <Compare />
        <FieldGuide />
        <Offer />
        <Footer />
      </main>
    </SmoothScrollProvider>
  );
}
