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
  Plane,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useOutfitStore } from '@/store/outfitStore';
import { useAnalyticsStore } from '@/store/analyticsStore';
import { useTravelStore } from '@/store/travelStore';
import { OCCASIONS } from '@/lib/constants';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import type { Occasion } from '@/lib/constants';

const OCCASION_ICONS: Record<Occasion, string> = {
  Casual: '👕',
  Work: '💼',
  Date: '💝',
  Formal: '🎩',
  Travel: '✈️',
};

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
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <LoadingSpinner size="lg" label="Matching outfits to local weather..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans">
      <Navbar />

      <main className="max-w-5xl mx-auto w-full px-sp-3 sm:px-sp-4 lg:px-sp-5 pt-sp-5 md:pt-sp-6 pb-sp-8 flex-1 space-y-sp-4 sm:space-y-sp-5">
        {/* Active Trip Banner */}
        {activeTrip && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-2xl p-sp-3 border border-accent/20 bg-accent/5 flex flex-col sm:flex-row sm:items-center justify-between gap-sp-2 text-xs text-ink mb-4"
          >
            <div className="flex items-center space-x-sp-1.5">
              <div className="p-2 rounded-full bg-accent text-white shrink-0">
                <Plane className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-ink">
                  You&apos;re traveling in {activeTrip.destination}!
                </p>
                <p className="text-xs text-secondary">
                  Showing daily outfit picks generated from your packed items only ({activeTrip.start_date} → {activeTrip.end_date}).
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push('/travel')}
              className="px-3.5 py-1.5 rounded-full bg-ink text-white font-semibold text-xs uppercase tracking-wider hover:bg-black transition-colors self-start sm:self-auto shrink-0"
            >
              Edit Packed Items →
            </button>
          </motion.div>
        )}

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-sp-4 sm:mb-sp-5 space-y-1.5"
        >
          <div className="text-secondary text-xs font-semibold uppercase tracking-wide mb-1">
            Deterministic Outfit Engine
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-ink">
            Today&apos;s Recommendation
          </h1>
          <p className="text-secondary text-sm max-w-md mx-auto leading-relaxed">
            Weather-appropriate, color-harmonized combination from your cataloged wardrobe
          </p>
        </motion.div>

        {/* Weather Badge */}
        <AnimatePresence>
          {weather && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.35 }}
              className="flex justify-center mb-sp-4 sm:mb-sp-5 text-xs"
            >
              <div className="bg-[#F5F5F7] border border-hairline rounded-full px-sp-3 sm:px-sp-4 py-2 flex flex-wrap items-center justify-center gap-sp-2 sm:gap-sp-3">
                <div className="flex items-center space-x-sp-1">
                  {weather.is_rainy ? (
                    <CloudRain className="w-4 h-4 text-ink" />
                  ) : (
                    <CloudSun className="w-4 h-4 text-secondary" />
                  )}
                  <span className="text-ink font-medium capitalize">
                    {weather.description}
                  </span>
                </div>
                <div className="hidden sm:block w-px h-4 bg-hairline" />
                <div className="flex items-center space-x-sp-1">
                  <Thermometer className="w-3.5 h-3.5 text-secondary" />
                  <span className="text-ink font-semibold tabular-nums">
                    {Math.round(weather.temp_celsius)}°C
                  </span>
                  <span className="text-secondary text-xs tabular-nums">
                    (feels {Math.round(weather.feels_like_celsius)}°)
                  </span>
                </div>
                {!userLocation && (
                  <>
                    <div className="hidden sm:block w-px h-4 bg-hairline" />
                    <div className="flex items-center space-x-sp-1 text-secondary text-xs">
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
          <div className="flex justify-center mb-sp-3">
            <div className="text-xs text-secondary flex items-center space-x-sp-1 bg-[#F5F5F7] px-3 py-1.5 rounded-full border border-hairline">
              <MapPin className="w-3 h-3 text-secondary" />
              <span>Location unavailable — using default weather</span>
            </div>
          </div>
        )}

        {/* Occasion Picker (Horizontally Scrollable on Mobile) */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="flex items-center space-x-sp-1 overflow-x-auto pb-2 mb-sp-4 sm:mb-sp-5 scrollbar-none justify-start md:justify-center"
        >
          {OCCASIONS.map((occasion) => (
            <button
              key={occasion}
              id={`occasion-${occasion.toLowerCase()}`}
              onClick={() => setOccasion(occasion)}
              className={`
                px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider
                transition-colors duration-200 border flex items-center space-x-sp-1 whitespace-nowrap min-h-[38px] flex-shrink-0
                ${
                  selectedOccasion === occasion
                    ? 'bg-ink text-white border-ink'
                    : 'bg-white border-hairline text-secondary hover:border-ink hover:text-ink'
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
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
            className="flex justify-center mb-sp-5"
          >
            <button
              id="generate-outfit-btn"
              onClick={handleGenerate}
              className="
                w-full sm:w-auto px-8 py-3.5 rounded-full bg-ink hover:bg-black
                text-white font-semibold text-xs uppercase tracking-wider
                transition-colors duration-200 flex items-center justify-center space-x-sp-1 shadow-sm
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
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center py-sp-6"
            >
              <div className="relative w-12 h-12 mb-4">
                <div className="absolute inset-0 rounded-full border-2 border-hairline" />
                <div className="absolute inset-0 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                <Shirt className="absolute inset-0 m-auto w-5 h-5 text-accent" />
              </div>
              <p className="text-secondary text-xs animate-pulse">
                Composing weather & color harmonized outfit...
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        <AnimatePresence>
          {error && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="flex justify-center mb-sp-4"
            >
              <div className="bg-[#F5F5F7] rounded-2xl px-6 py-4 flex items-start space-x-sp-2 max-w-md border border-hairline">
                <AlertCircle className="w-5 h-5 text-secondary mt-0.5 flex-shrink-0" />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-ink">{error}</p>
                  <div className="flex items-center space-x-sp-2">
                    <button
                      onClick={handleGenerate}
                      className="text-xs text-accent hover:underline font-semibold uppercase tracking-wider"
                    >
                      Try again
                    </button>
                    {activeTrip && (
                      <button
                        onClick={() => router.push('/travel')}
                        className="text-xs text-secondary hover:underline font-semibold uppercase tracking-wider"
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className="space-y-sp-4"
            >
              {/* Items Grid: 1 col (<480px), 2 cols (480-767px), 3/4 cols (768px+) */}
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-sp-3 sm:gap-sp-4 mb-sp-4">
                {currentOutfit.items.map((outfitItem, index) => (
                  <motion.div
                    key={outfitItem.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1, duration: 0.35 }}
                    className="editorial-card-flat rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
                  >
                    {/* Item Image Container */}
                    <div className="aspect-square relative bg-[#F5F5F7] p-sp-3 flex items-center justify-center overflow-hidden">
                      {(outfitItem.closet_item.processed_image_url ||
                        outfitItem.closet_item.original_image_url) ? (
                        <img
                          src={
                            outfitItem.closet_item.processed_image_url ||
                            outfitItem.closet_item.original_image_url
                          }
                          alt={`${outfitItem.closet_item.category} - ${outfitItem.closet_item.color_name}`}
                          className="w-full h-full object-contain filter drop-shadow-xs"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Shirt className="w-10 h-10 text-secondary stroke-[1.5]" />
                        </div>
                      )}
                    </div>

                    {/* Item Info */}
                    <div className="p-sp-2 border-t border-hairline bg-white text-xs tracking-wide space-y-1">
                      <p className="font-semibold text-ink truncate uppercase text-[11px]">
                        {outfitItem.closet_item.category}
                      </p>
                      <div className="flex items-center space-x-sp-1 text-secondary">
                        <div
                          className="w-2.5 h-2.5 rounded-full border border-hairline flex-shrink-0"
                          style={{ backgroundColor: outfitItem.closet_item.dominant_color || '#808080' }}
                        />
                        <span className="truncate">
                          {outfitItem.closet_item.color_name || 'UNKNOWN'}
                        </span>
                      </div>
                      {outfitItem.closet_item.brand && (
                        <p className="text-[11px] text-secondary/80 truncate font-medium">
                          {outfitItem.closet_item.brand}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Action Buttons (Stacked full-width on mobile, side-by-side on desktop) */}
              <div className="flex flex-col sm:flex-row justify-center items-center gap-sp-2 sm:gap-sp-3 pt-sp-2">
                {/* Favorite Toggle */}
                <button
                  id="favorite-btn"
                  onClick={() => toggleFavorite(currentOutfit.id)}
                  className={`
                    w-full sm:w-auto px-5 py-3 rounded-full border text-xs font-semibold uppercase tracking-wider
                    transition-colors duration-200 flex items-center justify-center space-x-sp-1
                    ${
                      currentOutfit.is_favorite
                        ? 'bg-accent/10 border-accent/30 text-accent'
                        : 'bg-white border-hairline text-secondary hover:text-ink hover:border-ink'
                    }
                  `}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      currentOutfit.is_favorite ? 'fill-accent text-accent' : 'text-secondary'
                    }`}
                  />
                  <span>{currentOutfit.is_favorite ? 'Favorited' : 'Favorite'}</span>
                </button>

                {/* Regenerate */}
                <button
                  id="regenerate-btn"
                  onClick={handleRegenerate}
                  className="
                    w-full sm:w-auto px-6 py-3 rounded-full bg-white border border-hairline
                    text-ink text-xs font-semibold uppercase tracking-wider
                    hover:bg-[#F5F5F7] transition-colors duration-200 flex items-center justify-center space-x-sp-1
                  "
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle Outfit</span>
                </button>

                {/* Log as Worn — ONE signature accent moment */}
                <button
                  id="log-worn-btn"
                  onClick={logAsWorn}
                  disabled={isLogging || isLogged}
                  className={`
                    w-full sm:w-auto px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-wider
                    transition-colors duration-200 flex items-center justify-center space-x-sp-1 shadow-sm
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
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state — after initial load with no outfit */}
        {!currentOutfit && !isLoading && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="text-center py-sp-6"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#F5F5F7] border border-hairline flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-secondary" />
            </div>
            <p className="text-xs text-secondary max-w-xs mx-auto">
              Select an occasion above and click Compose Recommendation to get an outfit
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
