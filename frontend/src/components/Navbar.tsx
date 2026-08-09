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
import { WearloLogo } from '@/components/WearloLogo';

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
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-hairline transition-colors">
        <div className="max-w-7xl mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-6 h-16 sm:h-24 flex items-center justify-between gap-sp-4">
          {/* Desktop Brand Logo */}
          <Link href="/closet" className="hidden md:flex items-center group shrink-0 py-1">
            <WearloLogo size="md" />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-sp-2">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <EditorialTooltip key={link.href} text={link.explainer} tag={link.label} position="bottom">
                  <Link
                    href={link.href}
                    className={`flex items-center space-x-sp-1 text-xs font-semibold uppercase tracking-wider px-4 py-2.5 rounded-full transition-colors duration-200 border ${
                      isActive
                        ? 'bg-accent text-white border-accent'
                        : 'text-secondary hover:text-ink hover:bg-[#F5F5F7] border-transparent'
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
            <div className="hidden md:flex items-center space-x-sp-2 shrink-0">
              {streak !== null && (
                <Link
                  href="/analytics"
                  className="flex items-center space-x-sp-1 text-xs font-semibold text-accent bg-accent/10 border border-accent/20 px-3 py-1.5 rounded-full hover:bg-accent/20 transition-colors tabular-nums"
                  title={`${streak.current_streak} day outfit streak`}
                >
                  <Flame className="w-3.5 h-3.5 text-accent" />
                  <span>{streak.current_streak}d</span>
                </Link>
              )}

              <div className="flex items-center space-x-sp-1 text-xs text-secondary bg-[#F5F5F7] px-3.5 py-1.5 rounded-full border border-hairline">
                <span className="truncate max-w-[150px] font-medium">{user.email}</span>
              </div>
              <button
                onClick={() => useOnboardingStore.getState().openTutorial()}
                className="flex items-center space-x-sp-1 text-xs font-medium text-secondary hover:text-ink px-3 py-1.5 rounded-full hover:bg-[#F5F5F7] border border-transparent transition-colors duration-200"
                title="Show tutorial again"
              >
                <HelpCircle className="w-3.5 h-3.5 text-secondary" />
                <span>Tutorial</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-sp-1 text-xs font-medium text-secondary hover:text-ink px-3 py-1.5 rounded-full hover:bg-[#F5F5F7] border border-transparent transition-colors duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center space-x-sp-2 shrink-0">
              <Link
                href="/login"
                className="text-xs font-medium text-secondary hover:text-ink px-4 py-2 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="text-xs font-semibold bg-ink hover:bg-black text-white px-5 py-2.5 rounded-full transition-colors shadow-xs"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Top Minimal Header (logo + streak) */}
          <div className="flex md:hidden items-center justify-between w-full">
            <Link href="/closet" className="flex items-center space-x-sp-1">
              <WearloLogo variant="horizontal" size="sm" />
            </Link>

            {user && streak !== null && (
              <Link
                href="/analytics"
                className="flex items-center space-x-sp-1 text-xs font-semibold text-accent bg-accent/10 border border-accent/20 px-2 py-0.5 rounded-full tabular-nums"
              >
                <Flame className="w-3 h-3 text-accent" />
                <span>{streak.current_streak}d streak</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Tab Bar (< md) */}
      {user && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-lg border-t border-hairline px-sp-1 py-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] shadow-xs">
          <nav className="grid grid-cols-5 gap-sp-1 items-center max-w-md mx-auto">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <EditorialTooltip key={link.href} text={link.explainer} tag={link.label} position="top" className="w-full justify-center">
                  <Link
                    href={link.href}
                    className={`flex flex-col items-center justify-center py-1.5 w-full rounded-lg transition-colors relative ${
                      isActive ? 'text-accent font-semibold' : 'text-secondary hover:text-ink font-medium'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5 stroke-[1.75]" />
                      {link.href === '/analytics' && streak !== null && streak.current_streak > 0 && (
                        <span className="absolute -top-1 -right-2.5 bg-accent text-white text-[10px] font-bold px-1 rounded-full leading-tight">
                          {streak.current_streak}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] mt-1 tracking-tight">{link.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeTabIndicator"
                        transition={{ duration: 0.35, ease: 'easeOut' }}
                        className="absolute bottom-0 w-8 h-[2px] bg-accent rounded-full"
                      />
                    )}
                  </Link>
                </EditorialTooltip>
              );
            })}

            {/* 5th Tab: Profile Drawer Trigger */}
            <button
              onClick={() => setIsProfileOpen(true)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-lg transition-colors relative ${
                isProfileOpen ? 'text-accent font-semibold' : 'text-secondary hover:text-ink font-medium'
              }`}
            >
              <User className="w-5 h-5 stroke-[1.75]" />
              <span className="text-[11px] mt-1 tracking-tight">Profile</span>
            </button>
          </nav>
        </div>
      )}

      {/* Slide-Up Profile Drawer Modal (Mobile) */}
      <AnimatePresence>
        {isProfileOpen && user && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-xs md:hidden">
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 200 }}
              className="w-full bg-white rounded-t-2xl border-t border-hairline shadow-2xl p-sp-3 sm:p-sp-4 space-y-sp-3 max-h-[85vh] overflow-y-auto pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
            >
              {/* Drag handle */}
              <div className="w-12 h-1 bg-hairline rounded-full mx-auto -mt-1 mb-1" />

              <div className="flex items-center justify-between pb-sp-2 border-b border-hairline">
                <div>
                  <div className="text-[11px] font-semibold text-secondary uppercase tracking-wide">
                    User Profile
                  </div>
                  <h3 className="text-xl font-semibold text-ink truncate max-w-[240px]">
                    {user.email}
                  </h3>
                </div>
                <button
                  onClick={() => setIsProfileOpen(false)}
                  className="p-1.5 rounded-full bg-[#F5F5F7] border border-hairline text-secondary hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Profile Details */}
              <div className="space-y-sp-2 text-xs">
                <div className="editorial-card-flat p-sp-3 rounded-lg space-y-2 bg-[#F5F5F7]">
                  <div className="flex items-center justify-between text-secondary">
                    <span>Account Email</span>
                    <span className="text-ink font-medium">{user.email}</span>
                  </div>
                  <div className="flex items-center justify-between text-secondary pt-2 border-t border-hairline">
                    <span className="flex items-center space-x-sp-1">
                      <Thermometer className="w-3.5 h-3.5 text-secondary" />
                      <span>Units</span>
                    </span>
                    <span className="text-ink font-semibold uppercase">
                      °{user.unit_preference || 'C'} (Celsius)
                    </span>
                  </div>
                </div>

                {streak !== null && (
                  <div className="editorial-card-flat p-sp-3 rounded-lg flex items-center justify-between bg-[#F5F5F7]">
                    <div className="flex items-center space-x-sp-2">
                      <div className="w-9 h-9 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                        <Flame className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-ink font-semibold">{streak.current_streak} Day Streak</div>
                        <div className="text-xs text-secondary">Best: {streak.longest_streak} days</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-sp-1 pt-sp-1">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    useOnboardingStore.getState().openTutorial();
                  }}
                  className="w-full py-3 rounded-lg bg-[#F5F5F7] hover:bg-white text-ink border border-hairline font-semibold text-xs transition-colors flex items-center justify-center space-x-sp-1"
                >
                  <HelpCircle className="w-4 h-4 text-secondary" />
                  <span>Show Tutorial Again</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full py-3 rounded-lg bg-ink hover:bg-black text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-sp-1"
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
