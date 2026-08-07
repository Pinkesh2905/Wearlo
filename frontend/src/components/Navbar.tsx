'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Shirt, LogOut, Sparkles, BarChart3, Flame, Plane, User, X, Thermometer, HelpCircle } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useAnalyticsStore } from '@/store/analyticsStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { EditorialTooltip } from '@/components/EditorialTooltip';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const { streak, fetchStreak } = useAnalyticsStore();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchStreak();
    }
  }, [user, fetchStreak]);

  const handleLogout = () => {
    setIsProfileOpen(false);
    logout();
    router.push('/login');
  };

  const navLinks = [
    { href: '/closet', label: 'Closet', icon: Shirt, explainer: 'Your digital wardrobe' },
    { href: '/outfits', label: 'Outfits', icon: Sparkles, explainer: "Get today's outfit pick" },
    { href: '/travel', label: 'Travel', icon: Plane, explainer: 'Pack smart for your next trip' },
    { href: '/analytics', label: 'Analytics', icon: BarChart3, explainer: 'See what you actually wear' },
  ];

  return (
    <>
      {/* Desktop Top Navbar (md & above) */}
      <header className="sticky top-0 z-40 w-full bg-bg/95 backdrop-blur-md border-b border-hairline transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Desktop Brand Logo */}
          <Link href="/closet" className="hidden md:flex items-center space-x-3 group">
            <div className="w-8 h-8 rounded-full bg-accent text-bg flex items-center justify-center font-display font-bold italic text-sm group-hover:scale-105 transition-transform duration-200">
              W
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-display font-semibold italic text-ink tracking-tight">
                Wearlo
              </span>
              <span className="hidden sm:inline-block font-mono text-[9px] uppercase tracking-widest text-taupe border border-hairline px-2 py-0.5 rounded-full bg-surface">
                Archival Wardrobe
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <EditorialTooltip key={link.href} text={link.explainer} tag={link.label} position="bottom">
                  <Link
                    href={link.href}
                    className={`flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider px-3.5 py-2 rounded-md transition-all duration-200 border ${
                      isActive
                        ? 'bg-accent text-white border-accent shadow-sm'
                        : 'text-taupe hover:text-ink hover:bg-surface border-transparent hover:border-hairline'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{link.label}</span>
                  </Link>
                </EditorialTooltip>
              );
            })}
          </nav>

          {/* User section (Desktop) */}
          {user ? (
            <div className="hidden md:flex items-center space-x-3">
              {streak !== null && (
                <Link
                  href="/analytics"
                  className="flex items-center space-x-1.5 font-mono text-xs font-bold text-brass bg-surface border border-hairline px-2.5 py-1 rounded shadow-sm hover:border-brass/50 transition-all"
                  title={`${streak.current_streak} day outfit streak`}
                >
                  <Flame className="w-3.5 h-3.5 text-brass" />
                  <span>{streak.current_streak}d</span>
                </Link>
              )}

              <div className="flex items-center space-x-2 font-mono text-xs text-taupe bg-surface px-3 py-1 rounded border border-hairline">
                <span className="truncate max-w-[140px]">{user.email}</span>
              </div>
              <button
                onClick={() => useOnboardingStore.getState().openTutorial()}
                className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
                title="Show tutorial again"
              >
                <HelpCircle className="w-3.5 h-3.5 text-brass" />
                <span>Tutorial</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 font-sans text-xs font-medium text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center space-x-3">
              <Link
                href="/login"
                className="font-sans text-xs font-medium text-taupe hover:text-ink px-3 py-1.5 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="font-sans text-xs font-semibold bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded shadow-sm transition-all"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Top Minimal Header (logo + streak) */}
          <div className="flex md:hidden items-center justify-between w-full">
            <Link href="/closet" className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-full bg-accent text-bg flex items-center justify-center font-display font-bold italic text-xs">
                W
              </div>
              <span className="text-xl font-display font-semibold italic text-ink tracking-tight">
                Wearlo
              </span>
            </Link>

            {user && streak !== null && (
              <Link
                href="/analytics"
                className="flex items-center space-x-1 font-mono text-[11px] font-bold text-brass bg-surface border border-hairline px-2 py-0.5 rounded shadow-xs"
              >
                <Flame className="w-3 h-3 text-brass" />
                <span>{streak.current_streak}d streak</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (< md) */}
      {user && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-bg/95 backdrop-blur-lg border-t border-hairline px-2 py-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] shadow-lg">
          <nav className="grid grid-cols-5 gap-1 items-center max-w-md mx-auto font-sans">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <EditorialTooltip key={link.href} text={link.explainer} tag={link.label} position="top" className="w-full justify-center">
                  <Link
                    href={link.href}
                    className={`flex flex-col items-center justify-center py-1.5 w-full rounded-lg transition-all relative ${
                      isActive ? 'text-accent font-bold' : 'text-taupe hover:text-ink font-medium'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5 stroke-[1.75]" />
                      {link.href === '/analytics' && streak !== null && streak.current_streak > 0 && (
                        <span className="absolute -top-1 -right-2.5 bg-brass text-bg text-[8px] font-mono font-bold px-1 rounded-full leading-tight">
                          {streak.current_streak}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] mt-1 tracking-tight">{link.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        className="absolute bottom-0 w-8 h-[2.5px] bg-accent rounded-full"
                      />
                    )}
                  </Link>
                </EditorialTooltip>
              );
            })}

            {/* 5th Tab: Profile Drawer Trigger */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg transition-all relative ${
                isProfileOpen ? 'text-accent font-bold' : 'text-taupe hover:text-ink font-medium'
              }`}
            >
              <User className="w-5 h-5 stroke-[1.75]" />
              <span className="text-[10px] mt-1 tracking-tight">Profile</span>
            </button>
          </nav>
        </div>
      )}

      {/* Slide-Up Profile Drawer Modal (Mobile) */}
      <AnimatePresence>
        {isProfileOpen && user && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-xs md:hidden">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-full bg-bg rounded-t-2xl border-t border-hairline shadow-2xl p-6 space-y-6 max-h-[85vh] overflow-y-auto pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
              {/* Drag handle */}
              <div className="w-12 h-1.5 bg-hairline rounded-full mx-auto -mt-2 mb-2" />

              <div className="flex items-center justify-between pb-4 border-b border-hairline">
                <div>
                  <div className="font-mono text-[10px] font-bold text-brass uppercase tracking-widest">
                    User Profile
                  </div>
                  <h3 className="text-lg font-display font-semibold italic text-ink truncate max-w-[240px]">
                    {user.email}
                  </h3>
                </div>
                <button
                  onClick={() => setIsProfileOpen(false)}
                  className="p-1.5 rounded bg-surface border border-hairline text-taupe hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Details */}
              <div className="space-y-3 font-mono text-xs">
                <div className="editorial-card p-4 rounded space-y-2">
                  <div className="flex items-center justify-between text-taupe">
                    <span>Account Email</span>
                    <span className="text-ink font-bold">{user.email}</span>
                  </div>
                  <div className="flex items-center justify-between text-taupe pt-2 border-t border-hairline">
                    <span className="flex items-center space-x-1">
                      <Thermometer className="w-3.5 h-3.5 text-brass" />
                      <span>Units</span>
                    </span>
                    <span className="text-brass font-bold uppercase">
                      °{user.unit_preference || 'C'} (Celsius)
                    </span>
                  </div>
                </div>

                {streak !== null && (
                  <div className="editorial-card p-4 rounded flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-brass/10 border border-brass/30 flex items-center justify-center text-brass">
                        <Flame className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-ink font-bold">{streak.current_streak} Day Streak</div>
                        <div className="text-[10px] text-taupe">Best: {streak.longest_streak} days</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    useOnboardingStore.getState().openTutorial();
                  }}
                  className="w-full py-3 rounded bg-surface hover:bg-bg text-ink border border-hairline font-sans font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-xs"
                >
                  <HelpCircle className="w-4 h-4 text-brass" />
                  <span>Show Tutorial Again</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full py-3 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-sm"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out of Wearlo</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
