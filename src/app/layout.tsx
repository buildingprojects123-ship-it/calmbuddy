// src/app/layout.tsx
import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import { OnboardProvider } from "@/hooks/OnboardContext"; // <-- FIXED IMPORT

export const metadata: Metadata = {
  title: "CalmBuddy — supportive AI for students",
  description:
    "A warm, relatable AI buddy for Indian students — chat or voice, with tiny helpful plans. Not medical therapy.",
  openGraph: {
    title: "CalmBuddy — supportive AI for students",
    description:
      "A warm, relatable AI buddy for Indian students — chat or voice, with tiny helpful plans.",
    type: "website",
  },
  // ⚠️ Set this in production only (uncomment & replace domain)
  // metadataBase: new URL("https://calmbuddy.example"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning avoids a mismatch when you toggle the `dark` class on <html>
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        {/* Analytics (optional). Replace domain, then uncomment */}
        {/* <Script defer data-domain="calmbuddy.example" src="https://plausible.io/js/script.js" /> */}
        {/* Nav bar removed */}
        <OnboardProvider>{children}</OnboardProvider>
      </body>
    </html>
  );
}
