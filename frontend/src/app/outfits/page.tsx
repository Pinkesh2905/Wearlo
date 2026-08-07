'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  CloudSun,
  CloudRain,
  Thermometer,
  Shirt,
  AlertCircle,
  MapPin,
  Flame,
  Heart,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useOutfitStore } from '@/store/outfitStore';
import { useAnalyticsStore } from '@/store/analyticsStore';
import { OCCASIONS } from '@/lib/constants';
import type { Occasion } from '@/lib/constants';

const OCCASION_ICONS: Record<Occasion, string> = {
  Casual: '👕',
  Work: '💼',
  Date: '💝',
  Formal: '🎩',
  Travel: '✈️',
};

import { useTravelStore } from '@/store/travelStore';
import { Plane } from 'lucide-react';

export default function OutfitsPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const {
    currentOutfit,
    weather,
    selectedOccasion,
    isLoading,
    isLogging,
    isLogged,
    error,
    setOccasion,
    generateOutfit,
    regenerate,
    logAsWorn,
    toggleFavorite,
  } = useOutfitStore();

  const { activeTrip, fetchActiveTrip } = useTravelStore();

  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationError, setLocationError] = useState(false);

  // Auth redirect & fetch active trip
  useEffect(() => {
    if (isInitialized && !user) {
      router.push('/login');
    }
  }, [isInitialized, user, router]);

  useEffect(() => {
    if (user) {
      fetchActiveTrip();
    }
  }, [user, fetchActiveTrip]);

  // Request geolocation once
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        },
        () => {
          setLocationError(true);
        },
        { timeout: 10000 }
      );
    }
  }, []);

  const handleGenerate = useCallback(() => {
    generateOutfit(userLocation?.lat, userLocation?.lon, activeTrip?.id);
  }, [generateOutfit, userLocation, activeTrip]);

  const handleRegenerate = useCallback(() => {
    regenerate(userLocation?.lat, userLocation?.lon, activeTrip?.id);
  }, [regenerate, userLocation, activeTrip]);

  if (!isInitialized || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans">
      <Navbar />

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-10 pb-28 md:pb-12 flex-1">
        {/* Active Trip Banner */}
        {activeTrip && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="editorial-card rounded p-4 border border-brass/50 bg-brass/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs text-ink mb-6 shadow-xs"
          >
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 rounded bg-brass text-bg shrink-0">
                <Plane className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-ink">
                  You&apos;re traveling in {activeTrip.destination}!
                </p>
                <p className="text-[10px] text-taupe">
                  Showing daily outfit picks generated from your packed items only ({activeTrip.start_date} → {activeTrip.end_date}).
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push('/travel')}
              className="px-3 py-1.5 rounded bg-brass text-bg font-bold text-[10px] uppercase tracking-wider hover:bg-brass/90 transition-all self-start sm:self-auto shrink-0 shadow-xs"
            >
              Edit Packed Items →
            </button>
          </motion.div>
        )}

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6 sm:mb-8"
        >
          <div className="flex items-center justify-center space-x-2 text-brass font-mono text-[10px] font-bold uppercase tracking-widest mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Deterministic Outfit Engine</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-semibold italic text-ink mb-2">
            Today&apos;s Recommendation
          </h1>
          <p className="text-taupe font-mono text-xs max-w-md mx-auto">
            Weather-appropriate, color-harmonized combination from your cataloged wardrobe
          </p>

          {useAnalyticsStore.getState().streak && (
            <div className="mt-3 inline-flex items-center space-x-1.5 bg-surface border border-hairline px-3 py-1 rounded font-mono text-xs font-bold text-brass shadow-sm">
              <Flame className="w-3.5 h-3.5 text-brass" />
              <span>{useAnalyticsStore.getState().streak?.current_streak} Day Outfit Streak</span>
            </div>
          )}
        </motion.div>

        {/* Weather Badge */}
        <AnimatePresence>
          {weather && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex justify-center mb-6 sm:mb-8 font-mono text-xs"
            >
              <div className="editorial-card rounded px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <div className="flex items-center space-x-2">
                  {weather.is_rainy ? (
                    <CloudRain className="w-4 h-4 text-accent" />
                  ) : (
                    <CloudSun className="w-4 h-4 text-brass" />
                  )}
                  <span className="text-ink font-medium capitalize">
                    {weather.description}
                  </span>
                </div>
                <div className="hidden sm:block w-px h-4 bg-hairline" />
                <div className="flex items-center space-x-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-taupe" />
                  <span className="text-ink font-bold">
                    {Math.round(weather.temp_celsius)}°C
                  </span>
                  <span className="text-taupe text-[11px]">
                    (feels {Math.round(weather.feels_like_celsius)}°)
                  </span>
                </div>
                {!userLocation && (
                  <>
                    <div className="hidden sm:block w-px h-4 bg-hairline" />
                    <div className="flex items-center space-x-1 text-taupe text-[11px]">
                      <MapPin className="w-3 h-3" />
                      <span>Default Location</span>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Location warning */}
        {locationError && !weather && (
          <div className="flex justify-center mb-4">
            <div className="font-mono text-[11px] text-taupe flex items-center space-x-1.5 bg-surface px-3 py-1 rounded border border-hairline">
              <MapPin className="w-3 h-3 text-brass" />
              <span>Location unavailable — using default weather</span>
            </div>
          </div>
        )}

        {/* Occasion Picker (Horizontally Scrollable on Mobile) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center space-x-2 overflow-x-auto pb-2 mb-6 sm:mb-8 font-sans scrollbar-none justify-start md:justify-center"
        >
          {OCCASIONS.map((occasion) => (
            <button
              key={occasion}
              id={`occasion-${occasion.toLowerCase()}`}
              onClick={() => setOccasion(occasion)}
              className={`
                px-4 py-2 rounded text-xs font-semibold uppercase tracking-wider
                transition-all duration-200 border flex items-center space-x-2 whitespace-nowrap min-h-[38px] flex-shrink-0
                ${
                  selectedOccasion === occasion
                    ? 'bg-accent text-white border-accent shadow-sm'
                    : 'bg-surface border-hairline text-taupe hover:border-ink hover:text-ink'
                }
              `}
            >
              <span>{OCCASION_ICONS[occasion]}</span>
              <span>{occasion}</span>
            </button>
          ))}
        </motion.div>

        {/* Generate Button */}
        {!currentOutfit && !isLoading && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mb-8"
          >
            <button
              id="generate-outfit-btn"
              onClick={handleGenerate}
              className="
                w-full sm:w-auto px-8 py-3.5 rounded bg-accent hover:bg-accent-hover
                text-white font-sans font-bold text-xs uppercase tracking-widest
                shadow-sm transition-all duration-200 flex items-center justify-center space-x-2
              "
            >
              <Sparkles className="w-4 h-4" />
              <span>Compose Recommendation</span>
            </button>
          </motion.div>
        )}

        {/* Loading State */}
        <AnimatePresence>
          {isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-20 font-mono"
            >
              <div className="relative w-12 h-12 mb-4">
                <div className="absolute inset-0 rounded-full border-2 border-hairline" />
                <div className="absolute inset-0 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                <Shirt className="absolute inset-0 m-auto w-5 h-5 text-accent" />
              </div>
              <p className="text-taupe text-xs animate-pulse">
                Composing weather & color harmonized outfit...
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        <AnimatePresence>
          {error && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex justify-center mb-6 font-mono"
            >
              <div className="editorial-card rounded px-6 py-4 flex items-start space-x-3 max-w-md border border-brass/40 bg-brass/10">
                <AlertCircle className="w-5 h-5 text-brass mt-0.5 flex-shrink-0" />
                <div className="space-y-2">
                  <p className="text-xs font-bold text-ink">{error}</p>
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={handleGenerate}
                      className="text-[11px] text-accent hover:underline font-bold uppercase tracking-wider"
                    >
                      Try again
                    </button>
                    {activeTrip && (
                      <button
                        onClick={() => router.push('/travel')}
                        className="text-[11px] text-brass hover:underline font-bold uppercase tracking-wider"
                      >
                        Edit Packing List →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Outfit Display */}
        <AnimatePresence mode="wait">
          {currentOutfit && !isLoading && (
            <motion.div
              key={currentOutfit.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              {/* Items Grid: 1 col (<480px), 2 cols (480-767px), 3/4 cols (768px+) */}
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
                {currentOutfit.items.map((outfitItem, index) => (
                  <motion.div
                    key={outfitItem.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.08, duration: 0.25 }}
                    className="editorial-card rounded-md overflow-hidden flex flex-col justify-between"
                  >
                    {/* Item Image Container */}
                    <div className="aspect-square relative bg-[#FAF8F5] p-4 flex items-center justify-center overflow-hidden">
                      {(outfitItem.closet_item.processed_image_url ||
                        outfitItem.closet_item.original_image_url) ? (
                        <img
                          src={
                            outfitItem.closet_item.processed_image_url ||
                            outfitItem.closet_item.original_image_url
                          }
                          alt={`${outfitItem.closet_item.category} - ${outfitItem.closet_item.color_name}`}
                          className="w-full h-full object-contain filter drop-shadow-sm"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Shirt className="w-10 h-10 text-taupe stroke-[1.5]" />
                        </div>
                      )}
                    </div>

                    {/* Item Info (IBM Plex Mono) */}
                    <div className="p-3 border-t border-hairline bg-surface font-mono text-[11px] uppercase tracking-wider space-y-1">
                      <p className="font-bold text-ink truncate">
                        {outfitItem.closet_item.category}
                      </p>
                      <div className="flex items-center space-x-2 text-taupe">
                        <div
                          className="w-2.5 h-2.5 rounded-full border border-hairline flex-shrink-0"
                          style={{ backgroundColor: outfitItem.closet_item.dominant_color || '#808080' }}
                        />
                        <span className="truncate">
                          {outfitItem.closet_item.color_name || 'UNKNOWN'}
                        </span>
                      </div>
                      {outfitItem.closet_item.brand && (
                        <p className="text-[10px] text-taupe/80 truncate">
                          {outfitItem.closet_item.brand}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Action Buttons (Stacked full-width on mobile, side-by-side on desktop) */}
              <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4">
                {/* Favorite Toggle */}
                <motion.button
                  id="favorite-btn"
                  onClick={() => toggleFavorite(currentOutfit.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`
                    w-full sm:w-auto px-5 py-3 rounded border font-sans text-xs font-semibold uppercase tracking-wider
                    transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm
                    ${
                      currentOutfit.is_favorite
                        ? 'bg-surface border-brass text-brass shadow-tag'
                        : 'bg-surface border-hairline text-taupe hover:text-ink hover:border-ink'
                    }
                  `}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      currentOutfit.is_favorite ? 'fill-brass text-brass' : 'text-taupe'
                    }`}
                  />
                  <span>{currentOutfit.is_favorite ? 'Favorited' : 'Favorite'}</span>
                </motion.button>

                {/* Regenerate */}
                <motion.button
                  id="regenerate-btn"
                  onClick={handleRegenerate}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="
                    w-full sm:w-auto px-6 py-3 rounded bg-surface border border-hairline
                    text-ink font-sans text-xs font-semibold uppercase tracking-wider
                    hover:border-ink transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm
                  "
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle Outfit</span>
                </motion.button>

                {/* Log as Worn */}
                <motion.button
                  id="log-worn-btn"
                  onClick={logAsWorn}
                  disabled={isLogging || isLogged}
                  whileHover={!isLogged ? { scale: 1.02 } : {}}
                  whileTap={!isLogged ? { scale: 0.98 } : {}}
                  className={`
                    w-full sm:w-auto px-7 py-3 rounded font-sans text-xs font-bold uppercase tracking-widest
                    transition-all duration-200 flex items-center justify-center space-x-2 shadow-sm
                    ${
                      isLogged
                        ? 'bg-emerald-50 border border-emerald-300 text-emerald-800 cursor-default'
                        : 'bg-accent hover:bg-accent-hover text-white'
                    }
                    disabled:opacity-60 disabled:cursor-not-allowed
                  `}
                >
                  {isLogged ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Logged Worn Today</span>
                    </>
                  ) : isLogging ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Logging...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Log as Worn Today</span>
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state — after initial load with no outfit */}
        {!currentOutfit && !isLoading && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center py-16"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface border border-hairline flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brass" />
            </div>
            <p className="font-mono text-xs text-taupe max-w-xs mx-auto">
              Select an occasion above and click Compose Recommendation to get an outfit
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
