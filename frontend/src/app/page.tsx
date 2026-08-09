'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  Sun,
  Calendar,
  Plane,
  ChevronRight,
  Shirt,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import Lenis from 'lenis';
import { WearloLogo } from '@/components/WearloLogo';
import { SplashScreen } from '@/components/SplashScreen';
import { InteractiveOutfitSandbox } from '@/components/InteractiveOutfitSandbox';

export default function LandingPage() {
  const { user, isInitialized } = useAuthStore();
  const shouldReduceMotion = useReducedMotion();
  const [activeTabVisual, setActiveTabVisual] = useState<number>(0);

  // Initialize Lenis smooth lazy scroll with anchor support
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || shouldReduceMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    const animId = requestAnimationFrame(raf);

    // Handle smooth internal anchor clicks
    const handleAnchorClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest('a');
      if (anchor && anchor.hash && anchor.hash.startsWith('#')) {
        const targetEl = document.querySelector(anchor.hash);
        if (targetEl && targetEl instanceof HTMLElement) {
          e.preventDefault();
          lenis.scrollTo(targetEl, { offset: -80, duration: 1.5 });
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('click', handleAnchorClick);
      lenis.destroy();
    };
  }, [shouldReduceMotion]);

  // Framer motion scroll-reveal variants
  const sectionVariants: Variants = {
    hidden: { opacity: 0, y: 36 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.75,
        ease: [0.22, 1, 0.36, 1],
        staggerChildren: 0.14,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  const cardHoverVariants: Variants = {
    hidden: { opacity: 0, y: 28, scale: 0.96 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.7,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  return (
    <div className="min-h-screen bg-bg text-ink font-sans selection:bg-accent selection:text-white relative overflow-x-hidden">
      {/* 2-Second Initial Wearlo Splash Screen */}
      <SplashScreen duration={2000} />

      {/* Sticky Header Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-hairline transition-all">
        <div className="max-w-6xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 h-16 sm:h-24 flex items-center justify-between">
          <div className="flex items-center space-x-sp-4">
            <Link href="/" className="group flex items-center py-1">
              <WearloLogo size="md" />
            </Link>
            <nav className="hidden md:flex items-center space-x-sp-3 text-xs font-semibold uppercase tracking-wider text-secondary">
              <a href="#problem" className="hover:text-ink transition-colors">Philosophy</a>
              <a href="#features" className="hover:text-ink transition-colors">Features</a>
              <a href="#privacy" className="hover:text-ink transition-colors">Privacy</a>
            </nav>
          </div>

          <div className="flex items-center space-x-sp-2 text-xs font-semibold uppercase tracking-wider">
            {isInitialized && user ? (
              <Link
                href="/closet"
                className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-ink text-white hover:bg-black transition-colors shadow-xs flex items-center space-x-1"
              >
                <span>My Closet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3 sm:px-4 py-2 text-secondary hover:text-ink transition-colors text-xs"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-ink text-white hover:bg-black transition-colors shadow-xs text-xs"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* SECTION 1: Full-Viewport Hero */}
      <section className="min-h-screen pt-24 sm:pt-36 pb-12 sm:pb-16 flex flex-col justify-center max-w-6xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-center">
          {/* Left Column: Text & CTAs */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={sectionVariants}
            className="space-y-sp-4 lg:col-span-5 text-left"
          >
            <motion.h1
              variants={itemVariants}
              className="font-serif text-3xl sm:text-5xl lg:text-5xl xl:text-6xl tracking-tight leading-[1.12] text-ink"
            >
              A digital wardrobe for the clothes <span className="italic font-serif">you already own.</span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-secondary text-sm sm:text-base max-w-lg leading-relaxed font-sans"
            >
              Overcome daily decision fatigue with weather-adaptive outfit recommendations, local background removal, and smart packing — built with zero third-party commercial AI APIs.
            </motion.p>

            {/* Mobile Hero Image (Placed Above CTAs on Mobile Only) */}
            <motion.div
              variants={itemVariants}
              className="block lg:hidden py-2"
            >
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  repeatType: 'reverse',
                  ease: 'easeInOut',
                }}
                className="relative max-w-xs sm:max-w-md mx-auto w-full flex justify-center"
              >
                <img
                  src="/images/hero.png"
                  alt="Wearlo Digital Closet Preview"
                  className="w-full h-auto object-contain max-h-[340px] drop-shadow-xl rounded-2xl mix-blend-multiply"
                />
              </motion.div>
            </motion.div>

            {/* Hero CTA Buttons */}
            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-sp-1 w-full sm:w-auto"
            >
              <Link
                href={isInitialized && user ? "/closet" : "/register"}
                className="px-7 py-3.5 sm:py-4 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors duration-200 shadow-md flex items-center justify-center space-x-2 group w-full sm:w-auto"
              >
                <span>{isInitialized && user ? "Enter Your Wardrobe" : "Start Your Digital Closet"}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>

              <a
                href="#features"
                className="px-6 py-3.5 sm:py-4 rounded-full bg-[#F5F5F7] hover:bg-white text-secondary hover:text-ink border border-hairline font-semibold text-xs uppercase tracking-wider transition-colors text-center w-full sm:w-auto"
              >
                Explore Architecture
              </a>
            </motion.div>
          </motion.div>

          {/* Right Column: Floating Hero Image (Desktop View) */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="hidden lg:flex lg:col-span-7 justify-end"
          >
            <motion.div
              animate={{ y: [0, -14, 0] }}
              transition={{
                duration: 5,
                repeat: Infinity,
                repeatType: 'reverse',
                ease: 'easeInOut',
              }}
              className="relative max-w-xl lg:max-w-2xl w-full flex justify-end"
            >
              <img
                src="/images/hero.png"
                alt="Wearlo Digital Closet Preview"
                className="w-full h-auto object-contain max-h-[580px] lg:max-h-[640px] drop-shadow-2xl rounded-2xl mix-blend-multiply scale-105 sm:scale-110 origin-right"
              />
            </motion.div>
          </motion.div>
        </div>

        {/* Hero Interactive Real Outfit Engine Sandbox */}
        <InteractiveOutfitSandbox />
      </section>

      {/* SECTION 2: Problem Framing (2-Column Editorial Split) */}
      <section id="problem" className="py-24 border-t border-hairline bg-white">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionVariants}
          className="max-w-6xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 grid grid-cols-1 lg:grid-cols-2 gap-sp-6 items-center"
        >
          <div className="space-y-sp-3">
            <span className="text-secondary text-xs font-semibold uppercase tracking-wider">
              The Wardrobe Paradox
            </span>
            <h2 className="font-serif text-4xl sm:text-6xl text-ink leading-tight">
              You wear 20% of your closet <span className="italic font-serif">80% of the time.</span>
            </h2>
            <p className="text-secondary text-base leading-relaxed font-sans">
              Most people own dozens of garments they genuinely love, yet default to the same three combinations every week. Commercial styling apps push you to buy more fast fashion.
            </p>
            <p className="text-secondary text-base leading-relaxed font-sans">
              Wearlo takes the opposite approach: digitize what is already hanging in your closet, remove the clutter, and let deterministic color-matching and weather rules compose combinations you forgot you owned.
            </p>
          </div>

          <div className="bg-[#F5F5F7] border border-hairline rounded-3xl p-sp-4 sm:p-sp-5 space-y-sp-3 shadow-xs">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <span className="text-xs font-semibold text-ink uppercase tracking-wide">Wardrobe Health Audit</span>
              <span className="text-xs font-bold text-accent">V1 Rule-Based Engine</span>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-3 bg-white rounded-xl border border-hairline flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Average Unworn Garments</span>
                <span className="text-sm font-bold text-ink tabular-nums font-sans">64%</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-hairline flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Daily Decision Time</span>
                <span className="text-sm font-bold text-ink tabular-nums font-sans">12 mins → 10 secs</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-hairline flex items-center justify-between">
                <span className="text-xs font-medium text-secondary">Third-Party Vision API Calls</span>
                <span className="text-sm font-bold text-accent tabular-nums font-sans">0 (Zero)</span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 3: Feature Storytelling (4 Alternating Editorial Blocks) */}
      <section id="features" className="py-24 border-t border-hairline bg-[#F5F5F7]">
        <div className="max-w-6xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 space-y-24">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-secondary text-xs font-semibold uppercase tracking-wider">
              Core Capabilities
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl text-ink">
              Crafted for utility, not subscription lock-in.
            </h2>
          </div>

          {/* Block 01: Digitize & Cut */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={sectionVariants}
            className="grid grid-cols-1 lg:grid-cols-2 gap-sp-6 items-center"
          >
            <div className="space-y-4">
              <span className="font-serif italic text-3xl sm:text-4xl text-secondary">01</span>
              <h3 className="font-serif text-3xl sm:text-4xl text-ink">
                Automatic background removal and 64-tone color extraction.
              </h3>
              <p className="text-secondary text-base leading-relaxed font-sans">
                Snap a photo on your phone. Our self-hosted async pipeline uses <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-hairline">rembg</code> to strip messy room backdrops into pure transparent garment silhouettes, then matches the fabric tone across 64 fashion shades using perceptual CIEDE2000 math in CIELAB color space.
              </p>
            </div>
            <div className="bg-white border border-hairline rounded-3xl p-6 shadow-xs flex flex-col items-center justify-center min-h-[280px]">
              <div className="w-full max-w-xs aspect-square bg-[#F5F5F7] rounded-2xl flex items-center justify-center relative p-4 border border-dashed border-hairline">
                <Shirt className="w-20 h-20 text-ink/40 stroke-[1.2]" />
                <span className="absolute top-3 left-3 px-2 py-0.5 bg-ink text-white text-[10px] font-semibold uppercase tracking-wider rounded-full">
                  rembg cutout
                </span>
                <span className="absolute bottom-3 right-3 px-2 py-0.5 bg-white border border-hairline text-ink text-[10px] font-semibold uppercase tracking-wider rounded-full shadow-xs">
                  Mustard (#D4A017)
                </span>
              </div>
            </div>
          </motion.div>

          {/* Block 02: Daily Outfit Engine */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={sectionVariants}
            className="grid grid-cols-1 lg:grid-cols-2 gap-sp-6 items-center"
          >
            <div className="bg-white border border-hairline rounded-3xl p-6 shadow-xs flex flex-col items-center justify-center min-h-[280px] order-2 lg:order-1">
              <div className="w-full max-w-xs space-y-3">
                <div className="p-3 bg-[#F5F5F7] rounded-xl border border-hairline flex items-center justify-between text-xs">
                  <span className="text-secondary">Occasion: Work</span>
                  <span className="font-semibold text-ink">Complementary HSV</span>
                </div>
                <div className="p-3 bg-[#F5F5F7] rounded-xl border border-hairline flex items-center justify-between text-xs">
                  <span className="text-secondary">Recency Penalty</span>
                  <span className="font-semibold text-accent">Active (Past 3 Days)</span>
                </div>
                <div className="p-3 bg-[#F5F5F7] rounded-xl border border-hairline flex items-center justify-between text-xs">
                  <span className="text-secondary">Outerwear Trigger</span>
                  <span className="font-semibold text-ink">&lt; 15°C Forecast</span>
                </div>
              </div>
            </div>
            <div className="space-y-4 order-1 lg:order-2">
              <span className="font-serif italic text-3xl sm:text-4xl text-secondary">02</span>
              <h3 className="font-serif text-3xl sm:text-4xl text-ink">
                Weather-adaptive outfit generation with slot rules.
              </h3>
              <p className="text-secondary text-base leading-relaxed font-sans">
                Every morning, Wearlo checks your local forecast and evaluates category combinations (Top + Bottom + Shoes or Dress + Shoes) against temperature thresholds and occasion filters (Casual, Work, Date, Formal, Travel).
              </p>
            </div>
          </motion.div>

          {/* Block 03: Wear Analytics & Streaks */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={sectionVariants}
            className="grid grid-cols-1 lg:grid-cols-2 gap-sp-6 items-center"
          >
            <div className="space-y-4">
              <span className="font-serif italic text-3xl sm:text-4xl text-secondary">03</span>
              <h3 className="font-serif text-3xl sm:text-4xl text-ink">
                Cost-per-wear tracking and 7-day habit streaks.
              </h3>
              <p className="text-secondary text-base leading-relaxed font-sans">
                Log what you wear in one tap. Track your wardrobe utilization rate, surface neglected pieces before they go forgotten, and calculate genuine cost-per-wear metrics for smarter future purchases.
              </p>
            </div>
            <div className="bg-white border border-hairline rounded-3xl p-6 shadow-xs flex flex-col items-center justify-center min-h-[280px]">
              <div className="w-full max-w-xs bg-[#F5F5F7] border border-hairline rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-secondary uppercase tracking-wide">Logging Streak</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-bold tabular-nums">
                    🔥 14 Days
                  </span>
                </div>
                <div className="text-2xl font-bold text-ink tabular-nums font-sans">
                  $4.16 <span className="text-xs text-secondary font-normal">/ wear avg</span>
                </div>
                <div className="w-full bg-hairline rounded-full h-1.5 overflow-hidden">
                  <div className="bg-accent h-full w-3/4 rounded-full" />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Block 04: Destination Packing */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            variants={sectionVariants}
            className="grid grid-cols-1 lg:grid-cols-2 gap-sp-6 items-center"
          >
            <div className="bg-white border border-hairline rounded-3xl p-6 shadow-xs flex flex-col items-center justify-center min-h-[280px] order-2 lg:order-1">
              <div className="w-full max-w-xs bg-[#F5F5F7] border border-hairline rounded-2xl p-4 space-y-2">
                <div className="flex items-center space-x-2 text-ink font-semibold text-xs border-b border-hairline pb-2">
                  <Plane className="w-4 h-4" />
                  <span>Kyoto Trip • 4 Days Capsule</span>
                </div>
                <div className="text-[11px] text-secondary space-y-1">
                  <div className="flex justify-between">
                    <span>Weather: 16°C – 22°C</span>
                    <span className="text-accent font-semibold">Packed (8/8)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Re-wear optimization</span>
                    <span className="text-ink font-semibold">Zero Clutter</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-4 order-1 lg:order-2">
              <span className="font-serif italic text-3xl sm:text-4xl text-secondary">04</span>
              <h3 className="font-serif text-3xl sm:text-4xl text-ink">
                Multi-day luggage packing and rewind limits.
              </h3>
              <p className="text-secondary text-base leading-relaxed font-sans">
                Planning a trip? Enter your destination and dates. Wearlo queries destination forecasts and creates a multi-day packing list with de-duplication rules, ensuring you never overpack.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 4: Privacy & Local Compute */}
      <section id="privacy" className="py-24 border-t border-hairline bg-white">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionVariants}
          className="max-w-4xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 text-center space-y-sp-4"
        >
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#F5F5F7] border border-hairline text-secondary text-xs font-semibold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5 text-accent" />
            <span>Honest Privacy Architecture</span>
          </div>

          <h2 className="font-serif text-4xl sm:text-6xl text-ink tracking-tight">
            Zero third-party commercial AI APIs. <br />
            <span className="italic font-serif">100% private local compute.</span>
          </h2>

          <p className="text-secondary text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-sans">
            Your personal photos and wardrobe metadata are processed strictly on our self-hosted servers using local open-source libraries. We do not sell your photos, train commercial LLMs on your closet, or stream data to external vision endpoints.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-sp-3 pt-sp-2 text-left">
            <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-hairline space-y-1.5">
              <Cpu className="w-5 h-5 text-accent" />
              <div className="text-xs font-semibold uppercase tracking-wide text-ink">Local rembg & CLIP</div>
              <p className="text-xs text-secondary leading-relaxed font-sans">Background removal and classification execute on-premise without external API hops.</p>
            </div>
            <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-hairline space-y-1.5">
              <ShieldCheck className="w-5 h-5 text-accent" />
              <div className="text-xs font-semibold uppercase tracking-wide text-ink">Signed Private Storage</div>
              <p className="text-xs text-secondary leading-relaxed font-sans">Garment photos are served through private expiring URLs accessible only to your session.</p>
            </div>
            <div className="p-4 bg-[#F5F5F7] rounded-2xl border border-hairline space-y-1.5">
              <CheckCircle2 className="w-5 h-5 text-accent" />
              <div className="text-xs font-semibold uppercase tracking-wide text-ink">Complete Portability</div>
              <p className="text-xs text-secondary leading-relaxed font-sans">Export your digitized wardrobe or delete your entire record with a single click at any time.</p>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 5: Final CTA */}
      <section className="py-24 border-t border-hairline bg-[#F5F5F7] text-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionVariants}
          className="max-w-3xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 space-y-sp-4"
        >
          <h2 className="font-serif text-5xl sm:text-7xl text-ink tracking-tight">
            Rediscover your wardrobe <br />
            <span className="italic font-serif">tomorrow morning.</span>
          </h2>
          <p className="text-secondary text-base sm:text-lg max-w-xl mx-auto leading-relaxed font-sans">
            Digitize your first 10 items in minutes. No credit card required.
          </p>
          <div className="pt-2">
            <Link
              href={isInitialized && user ? "/closet" : "/register"}
              className="inline-flex items-center space-x-2 px-9 py-4 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors shadow-md group"
            >
              <span>{isInitialized && user ? "Return to My Closet" : "Create Free Wardrobe"}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* SECTION 6: Footer */}
      <footer className="border-t border-hairline bg-white py-12 text-xs text-secondary font-sans">
        <div className="max-w-6xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <WearloLogo variant="horizontal" size="sm" />
            <span className="text-hairline">|</span>
            <span>© 2026 Wearlo. All rights reserved.</span>
          </div>

          <div className="flex items-center space-x-6">
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-ink transition-colors">
              Terms of Service
            </Link>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-ink transition-colors">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
