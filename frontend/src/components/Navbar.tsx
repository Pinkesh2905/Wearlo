'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shirt, LogOut, Sparkles, BarChart3, Flame, Plane } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useAnalyticsStore } from '@/store/analyticsStore';

export const Navbar: React.FC = () => {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { streak, fetchStreak } = useAnalyticsStore();

  useEffect(() => {
    if (user) {
      fetchStreak();
    }
  }, [user, fetchStreak]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-bg/95 backdrop-blur-md border-b border-hairline transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/closet" className="flex items-center space-x-3 group">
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

        {/* Navigation Links */}
        <nav className="hidden sm:flex items-center space-x-2">
          <Link
            href="/closet"
            className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
          >
            <Shirt className="w-3.5 h-3.5" />
            <span>Closet</span>
          </Link>
          <Link
            href="/outfits"
            className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Outfits</span>
          </Link>
          <Link
            href="/analytics"
            className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </Link>
          <Link
            href="/travel"
            className="flex items-center space-x-1.5 font-sans text-xs font-semibold uppercase tracking-wider text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
          >
            <Plane className="w-3.5 h-3.5" />
            <span>Travel</span>
          </Link>
        </nav>

        {/* User section */}
        {user ? (
          <div className="flex items-center space-x-3 sm:space-x-4">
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

            <div className="hidden sm:flex items-center space-x-2 font-mono text-xs text-taupe bg-surface px-3 py-1 rounded border border-hairline">
              <span className="truncate max-w-[140px]">{user.email}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1.5 font-sans text-xs font-medium text-taupe hover:text-ink px-3 py-1.5 rounded-md hover:bg-surface border border-transparent hover:border-hairline transition-all duration-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center space-x-3">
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
      </div>
    </header>
  );
};
