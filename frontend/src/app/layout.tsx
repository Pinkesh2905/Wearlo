import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import ClientAuthInitializer from "@/components/ClientAuthInitializer";
import { OnboardingWalkthrough } from "@/components/OnboardingWalkthrough";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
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
    <html lang="en" className={`${fraunces.variable} ${ibmPlexMono.variable}`}>
      <body className="bg-bg text-ink antialiased min-h-screen font-sans">
        <ClientAuthInitializer />
        {children}
        <OnboardingWalkthrough />
      </body>
    </html>
  );
}
