import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import ClientAuthInitializer from "@/components/ClientAuthInitializer";
import { OnboardingWalkthrough } from "@/components/OnboardingWalkthrough";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Wearlo — Digital Wardrobe & Outfit Recommendations",
  description: "Digitize your wardrobe, get rule-based weather-appropriate outfit suggestions, and maximize what you own.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${instrumentSerif.variable}`}>
      <body className="bg-bg text-ink antialiased min-h-screen font-sans">
        <ClientAuthInitializer />
        {children}
        <OnboardingWalkthrough />
      </body>
    </html>
  );
}


