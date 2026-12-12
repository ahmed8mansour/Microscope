import type { Metadata } from "next";
import { caveat, fraunces, instrumentSans, jetbrainsMono } from "./fonts";
import { Analytics } from "@vercel/analytics/next";
import QueryProvider from "@/components/providers/QueryProvider";
import { DELIVERY_ESTIMATE } from "@/lib/config/shipping";
import { formatAmountShort, PRODUCT } from "@/lib/config/product";
import { MetaPixelNoScript, MetaPixelScript } from "@/components/MetaPixel";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://fieldmicroscope.com.au"),
  verification: { other: { "facebook-domain-verification": "ntd0jrptifp1yv8x517rlbdz5fzpce" } },
  title: "The Field Microscope — See what your kid isn't looking at yet",
  description:
    `A real digital microscope, built to survive a backyard. 60×–120× magnification, 2" HD screen, ${formatAmountShort(PRODUCT.unitAmount)} with free worldwide shipping, delivered in ${DELIVERY_ESTIMATE}.`,
  openGraph: {
    title: "The Field Microscope — See what your kid isn't looking at yet",
    description:
      `A real digital microscope, built to survive a backyard. 60×–120× magnification, 2" HD screen, ${formatAmountShort(PRODUCT.unitAmount)} with free worldwide shipping, delivered in ${DELIVERY_ESTIMATE}.`,
    images: ["/images/og-image.png"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Field Microscope",
    description:
      `A real digital microscope, built to survive a backyard. ${formatAmountShort(PRODUCT.unitAmount)} with free worldwide shipping, delivered in ${DELIVERY_ESTIMATE}.`,
    images: ["/images/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      data-theme="dark"
      className={`${fraunces.variable} ${instrumentSans.variable} ${jetbrainsMono.variable} ${caveat.variable}`}
    >
      <head>
        <MetaPixelScript />
      </head>
      <body className="antialiased">
        {/* In body: an <img> is not valid HTML inside a <head> noscript */}
        <MetaPixelNoScript />
        <QueryProvider>
          {children}
          <Analytics />
        </QueryProvider>
      </body>
    </html>
  );
}
