"use client";

import { usePathname } from "next/navigation";
import { PIXEL_ID, PIXEL_SNIPPET } from "@/lib/pixel";

// Admin pages show customer details, so the pixel is never rendered there.
function useIsAdmin(): boolean {
  const pathname = usePathname();
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function MetaPixelScript() {
  if (useIsAdmin()) return null;
  return <script dangerouslySetInnerHTML={{ __html: PIXEL_SNIPPET }} />;
}

export function MetaPixelNoScript() {
  if (useIsAdmin()) return null;
  return (
    <noscript>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        height="1"
        width="1"
        style={{ display: "none" }}
        alt=""
        src={`https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`}
      />
    </noscript>
  );
}
