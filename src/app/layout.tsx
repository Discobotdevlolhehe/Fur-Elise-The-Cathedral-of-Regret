import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title:       "Für Elise: The Cathedral of Regret",
  description: "A letter that was never meant to be found. An interactive Victorian cathedral. A mechanical music box. A reactive emotional memory engine.",
  keywords:    ["Ludwig van Beethoven", "Für Elise", "interactive", "Victorian", "experimental", "web art"],
  authors:     [{ name: "Ludwig van Beethoven" }],
  openGraph: {
    title:       "Für Elise: The Cathedral of Regret",
    description: "A letter that was never meant to be found.",
    type:        "website",
  },
  // Phase 10: accessibility
  other: {
    "format-detection": "telephone=no",
  },
};

export const viewport: Viewport = {
  width:           "device-width",
  initialScale:    1,
  maximumScale:    5,   // allow zoom for accessibility
  themeColor:      "#080604",
  colorScheme:     "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ backgroundColor: "#080604" }}>
      <head>
        {/* Font preloads */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400;1,500;1,600&family=Courier+Prime:ital,wght@0,400;0,700;1,400&display=swap&font-display=swap"
          rel="stylesheet"
        />
        {/* Phase 10: color-scheme meta for HDR */}
        <meta name="color-scheme" content="dark" />
      </head>
      <body>
        {/* Phase 10: skip nav target for accessibility */}
        <div id="top" aria-hidden />
        {children}
      </body>
    </html>
  );
}
