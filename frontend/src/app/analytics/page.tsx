'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Trophy,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Shirt,
  Sparkles,
  DollarSign,
  Layers,
  X,
  Heart,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useAnalyticsStore, OutfitLogHistoryItem, CostPerWearItem } from '@/store/analyticsStore';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function AnalyticsPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const {
    streak,
    wearCounts,
    costPerWear,
    outfitHistory,
    favorites,
    fetchAllAnalytics,
    toggleFavoriteInHistory,
    isLoadingStreak,
  } = useAnalyticsStore();

  const [activeTab, setActiveTab] = useState<'most' | 'least' | 'never' | 'favorites'>('most');
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedLog, setSelectedLog] = useState<OutfitLogHistoryItem | null>(null);

  useEffect(() => {
    if (isInitialized && !user) {
      router.push('/login');
    }
  }, [isInitialized, user, router]);

  useEffect(() => {
    if (user) {
      fetchAllAnalytics();
    }
  }, [user, fetchAllAnalytics]);

  // Calendar calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // Map logged dates YYYY-MM-DD -> OutfitLogHistoryItem
  const loggedDatesMap = useMemo(() => {
    const map = new Map<string, OutfitLogHistoryItem>();
    outfitHistory.forEach((log) => {
      map.set(log.worn_date, log);
    });
    return map;
  }, [outfitHistory]);

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  // Tab filtering logic
  const filteredItems = useMemo(() => {
    if (activeTab === 'most') {
      return wearCounts.filter((item) => item.wear_count > 0);
    } else if (activeTab === 'least') {
      return [...wearCounts]
        .filter((item) => item.wear_count > 0)
        .sort((a, b) => a.wear_count - b.wear_count);
    } else {
      return wearCounts.filter((item) => item.wear_count === 0);
    }
  }, [wearCounts, activeTab]);

  if (!isInitialized || !user) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <LoadingSpinner size="lg" label="Loading wardrobe metrics..." />
      </div>
    );
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  return (
    <div className="min-h-screen bg-bg text-ink font-sans">
      <Navbar />

      <main className="max-w-6xl mx-auto w-full px-sp-3 sm:px-sp-4 lg:px-sp-5 pt-sp-5 md:pt-sp-6 pb-sp-8 space-y-sp-5 sm:space-y-sp-6">
        {/* Title Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center space-y-1.5"
        >
          <div className="text-secondary text-xs font-semibold uppercase tracking-wide mb-1">
            Wardrobe Utilization & Metrics
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-ink">
            Analytics & History
          </h1>
          <p className="text-secondary text-sm max-w-xl mx-auto leading-relaxed">
            Track consecutive wearing streaks, inspect daily log calendar, and monitor cost-per-wear metrics.
          </p>
        </motion.div>

        {/* Streak Stats Banner */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-sp-3 sm:gap-sp-4"
        >
          {/* Current Streak — Signature accent */}
          <div className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-3 sm:p-sp-4 flex items-center space-x-sp-2 shadow-xs">
            <div className="w-11 h-11 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase font-semibold text-secondary tracking-wide">Current Streak</p>
              <p className="text-2xl sm:text-3xl font-bold text-accent tabular-nums">
                {streak ? `${streak.current_streak} Days` : '0 Days'}
              </p>
              <p className="text-xs text-secondary mt-0.5">
                {streak?.current_streak && streak.current_streak > 0
                  ? 'Active daily wearing streak'
                  : 'Log an outfit today to start'}
              </p>
            </div>
          </div>

          {/* Longest Streak */}
          <div className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-3 sm:p-sp-4 flex items-center space-x-sp-2 shadow-xs">
            <div className="w-11 h-11 rounded-full bg-white border border-hairline flex items-center justify-center text-ink shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase font-semibold text-secondary tracking-wide">Best Record</p>
              <p className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">
                {streak ? `${streak.longest_streak} Days` : '0 Days'}
              </p>
              <p className="text-xs text-secondary mt-0.5">Longest consecutive streak</p>
            </div>
          </div>

          {/* Total Outfits Logged */}
          <div className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-3 sm:p-sp-4 flex items-center space-x-sp-2 shadow-xs">
            <div className="w-11 h-11 rounded-full bg-white border border-hairline flex items-center justify-center text-ink shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] uppercase font-semibold text-secondary tracking-wide">Outfits Logged</p>
              <p className="text-2xl sm:text-3xl font-bold text-ink tabular-nums">{outfitHistory.length}</p>
              <p className="text-xs text-secondary mt-0.5">Total logged combinations</p>
            </div>
          </div>
        </motion.div>

        {/* Section 1: Monthly Calendar Grid */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-3 sm:p-sp-4 space-y-sp-3 sm:space-y-sp-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sp-2">
            <div className="flex items-center space-x-sp-1.5">
              <div className="p-2 rounded-full bg-white border border-hairline text-ink shrink-0">
                <CalendarIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">Outfit Log Calendar</h2>
                <p className="text-xs text-secondary">Click highlighted dates to inspect logged outfit history</p>
              </div>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center justify-between sm:justify-start space-x-sp-1 bg-white px-3 py-1.5 rounded-full border border-hairline text-xs self-start sm:self-auto w-full sm:w-auto shadow-xs">
              <button
                onClick={handlePrevMonth}
                className="p-1 text-secondary hover:text-ink transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-ink min-w-[120px] text-center uppercase tracking-wider text-xs">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-1 text-secondary hover:text-ink transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid Header */}
          <div className="grid grid-cols-7 gap-sp-1 text-center text-xs font-semibold uppercase tracking-wider text-secondary py-2 border-b border-hairline">
            <span><span className="hidden sm:inline">Sun</span><span className="sm:hidden">S</span></span>
            <span><span className="hidden sm:inline">Mon</span><span className="sm:hidden">M</span></span>
            <span><span className="hidden sm:inline">Tue</span><span className="sm:hidden">T</span></span>
            <span><span className="hidden sm:inline">Wed</span><span className="sm:hidden">W</span></span>
            <span><span className="hidden sm:inline">Thu</span><span className="sm:hidden">T</span></span>
            <span><span className="hidden sm:inline">Fri</span><span className="sm:hidden">F</span></span>
            <span><span className="hidden sm:inline">Sat</span><span className="sm:hidden">S</span></span>
          </div>

          <div className="grid grid-cols-7 gap-sp-1">
            {/* Empty lead-in cells */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-12 sm:h-16 rounded-xl bg-transparent border border-transparent" />
            ))}

            {/* Month Days */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const loggedItem = loggedDatesMap.get(dateStr);
              const isToday =
                new Date().toISOString().split('T')[0] === dateStr;

              const isFav = loggedItem?.outfit?.is_favorite;
              const outfitItems = loggedItem?.outfit?.items || [];
              const firstItemImg = outfitItems[0]
                ? (outfitItems[0].closet_item.processed_image_url || outfitItems[0].closet_item.original_image_url)
                : null;
              const firstFullImg = firstItemImg
                ? (firstItemImg.startsWith('http') ? firstItemImg : `${API_URL}${firstItemImg}`)
                : null;

              const secondItemImg = outfitItems[1]
                ? (outfitItems[1].closet_item.processed_image_url || outfitItems[1].closet_item.original_image_url)
                : null;
              const secondFullImg = secondItemImg
                ? (secondItemImg.startsWith('http') ? secondItemImg : `${API_URL}${secondItemImg}`)
                : null;

              return (
                <button
                  key={dateStr}
                  onClick={() => loggedItem && setSelectedLog(loggedItem)}
                  disabled={!loggedItem}
                  className={`
                    h-12 sm:h-16 rounded-xl p-1 flex flex-col justify-between overflow-hidden
                    transition-all duration-200 relative border text-left
                    ${
                      loggedItem
                        ? isFav
                          ? 'bg-accent/5 border-accent/30 ring-1 ring-accent/20 text-ink hover:bg-accent/10 cursor-pointer shadow-xs'
                          : 'bg-white border-hairline text-ink hover:border-ink hover:shadow-xs cursor-pointer'
                        : isToday
                        ? 'bg-white border-ink text-ink font-bold'
                        : 'bg-white/40 border-hairline/60 text-secondary cursor-default'
                    }
                  `}
                >
                  {/* Top bar: Day Number & Favorite Marker */}
                  <div className="flex items-center justify-between w-full leading-none">
                    <span className={`text-xs font-semibold tabular-nums ${isToday ? 'text-accent font-bold' : loggedItem ? 'text-ink' : 'text-secondary'}`}>
                      {dayNum}
                    </span>
                    {isFav && (
                      <Heart className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-accent text-accent shrink-0" />
                    )}
                  </div>

                  {/* Logged Item Thumbnails */}
                  {loggedItem && (
                    <div className="w-full flex items-center justify-center pb-0.5">
                      {/* Mobile Thumbnail (<640px): 1 representative item */}
                      <div className="sm:hidden flex items-center justify-center">
                        <div className="w-5 h-5 rounded-md bg-[#F5F5F7] border border-hairline flex items-center justify-center p-0.5 overflow-hidden">
                          {firstFullImg ? (
                            <img
                              src={firstFullImg}
                              alt={outfitItems[0]?.closet_item?.category || 'Outfit item'}
                              className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                            />
                          ) : (
                            <Shirt className="w-2.5 h-2.5 text-secondary stroke-[1.5]" />
                          )}
                        </div>
                      </div>

                      {/* Desktop Thumbnails (≥640px): 2 item mini-grid */}
                      <div className="hidden sm:flex items-center justify-center space-x-sp-1">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F5F5F7] border border-hairline flex items-center justify-center p-0.5 overflow-hidden">
                          {firstFullImg ? (
                            <img
                              src={firstFullImg}
                              alt={outfitItems[0]?.closet_item?.category || 'Outfit top'}
                              className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                            />
                          ) : (
                            <Shirt className="w-3 h-3 text-secondary stroke-[1.5]" />
                          )}
                        </div>

                        {secondFullImg && (
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F5F5F7] border border-hairline flex items-center justify-center p-0.5 overflow-hidden">
                            <img
                              src={secondFullImg}
                              alt={outfitItems[1]?.closet_item?.category || 'Outfit item'}
                              className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </motion.section>

        {/* Section 2: Closet Wear Frequency Tabs */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="space-y-sp-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-sp-2 pb-sp-3 border-b border-hairline">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight flex items-center space-x-sp-1.5">
                <Layers className="w-5 h-5 text-accent" />
                <span>Wardrobe Utilization</span>
              </h2>
              <p className="text-xs text-secondary mt-1">
                Rediscover least-worn items and monitor cost-per-wear metrics
              </p>
            </div>

            {/* Filter Tabs: 2x2 Grid on Mobile, Inline on Desktop */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-sp-1 bg-[#F5F5F7] p-1 rounded-full border border-hairline w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('most')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors text-center flex items-center justify-center ${
                  activeTab === 'most'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                Most Worn
              </button>
              <button
                onClick={() => setActiveTab('least')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors text-center flex items-center justify-center ${
                  activeTab === 'least'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                Least Worn
              </button>
              <button
                onClick={() => setActiveTab('never')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors text-center flex items-center justify-center ${
                  activeTab === 'never'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                Never Worn ({wearCounts.filter((i) => i.wear_count === 0).length})
              </button>
              <button
                onClick={() => setActiveTab('favorites')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center space-x-sp-1 ${
                  activeTab === 'favorites'
                    ? 'bg-ink text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${activeTab === 'favorites' ? 'fill-white text-white' : 'text-secondary'}`} />
                <span>Favorites ({favorites.length})</span>
              </button>
            </div>
          </div>

          {/* Tab Content Items Grid */}
          {activeTab === 'favorites' ? (
            favorites.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-sp-3 sm:gap-sp-4">
                {favorites.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="editorial-card-flat rounded-2xl p-sp-3 flex flex-col justify-between space-y-sp-3 shadow-xs hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between border-b border-hairline pb-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#F5F5F7] text-ink border border-hairline">
                        {outfit.occasion_tag}
                      </span>
                      <button
                        onClick={() => toggleFavoriteInHistory(outfit.id)}
                        className="p-1.5 rounded-full hover:bg-[#F5F5F7] border border-transparent hover:border-hairline transition-colors flex items-center space-x-sp-1 text-accent font-semibold text-xs"
                        title="Remove from favorites"
                      >
                        <Heart className="w-4 h-4 fill-accent text-accent" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-sp-1">
                      {outfit.items.map((outfitItem) => {
                        const img =
                          outfitItem.closet_item.processed_image_url ||
                          outfitItem.closet_item.original_image_url;
                        const fullImg = img
                          ? img.startsWith('http')
                            ? img
                            : `${API_URL}${img}`
                          : null;

                        return (
                          <div
                            key={outfitItem.id}
                            className="aspect-square bg-[#F5F5F7] rounded-xl p-2 flex flex-col items-center justify-center space-y-1 text-center border border-hairline"
                          >
                            {fullImg ? (
                              <img
                                src={fullImg}
                                alt={outfitItem.closet_item.category}
                                className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                              />
                            ) : (
                              <Shirt className="w-6 h-6 text-secondary stroke-[1.5]" />
                            )}
                            <span className="text-[10px] font-semibold text-ink uppercase tracking-wider truncate w-full">
                              {outfitItem.closet_item.category}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="editorial-card-flat rounded-2xl p-sp-5 text-center text-secondary space-y-2">
                <Heart className="w-8 h-8 mx-auto text-secondary opacity-60 stroke-[1.5]" />
                <p className="text-xs font-medium">No favorited outfits yet.</p>
                <p className="text-xs text-secondary/80">Compose recommendations and tap the heart icon to bookmark your favorites here!</p>
              </div>
            )
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-sp-3 sm:gap-sp-4">
              {filteredItems.map((item) => {
                const img = item.processed_image_url || item.original_image_url;
                const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;
                const cpwItem = costPerWear.find((c) => c.id === item.id);

                return (
                  <div
                    key={item.id}
                    className="editorial-card-flat rounded-2xl p-sp-3 flex flex-col justify-between space-y-sp-2 shadow-xs hover:shadow-md transition-all"
                  >
                    {/* Image Container */}
                    <div className="aspect-square relative bg-[#F5F5F7] rounded-xl overflow-hidden flex items-center justify-center p-3">
                      {fullImg ? (
                        <img
                          src={fullImg}
                          alt={item.category}
                          className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                        />
                      ) : (
                        <Shirt className="w-8 h-8 text-secondary stroke-[1.5]" />
                      )}

                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-white text-ink border border-hairline shadow-xs">
                        {item.category}
                      </span>
                    </div>

                    {/* Meta info */}
                    <div className="space-y-2 pt-1 border-t border-hairline text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink truncate capitalize">{item.color_name || 'Garment'}</span>
                        <span className="font-semibold text-ink bg-[#F5F5F7] px-2 py-0.5 rounded-full border border-hairline text-[11px] tabular-nums">
                          Worn {item.wear_count}x
                        </span>
                      </div>

                      {item.purchase_price && (
                        <div className="flex items-center justify-between text-xs text-secondary border-t border-hairline pt-1.5 tabular-nums">
                          <span>Price: ${item.purchase_price}</span>
                          <span className="font-semibold text-ink">
                            {cpwItem?.cost_per_wear_display || 'N/A'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="editorial-card-flat rounded-2xl p-sp-5 text-center text-secondary space-y-2">
              <Shirt className="w-8 h-8 mx-auto text-secondary opacity-50 stroke-[1.5]" />
              <p className="text-xs">No garments found in this category tab.</p>
            </div>
          )}
        </motion.section>
      </main>

      {/* Logged Day Detail Modal */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-sp-3 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 30, stiffness: 200 }}
              className="bg-white rounded-t-2xl md:rounded-2xl max-w-lg w-full p-sp-3 sm:p-sp-4 border-t md:border border-hairline shadow-2xl relative space-y-sp-3 max-h-[90vh] overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6"
            >
              {/* Drag handle */}
              <div className="w-10 h-1 bg-hairline rounded-full mx-auto -mt-2 mb-2 md:hidden" />

              <div className="absolute top-4 right-4 flex items-center space-x-sp-1">
                <button
                  onClick={() => {
                    toggleFavoriteInHistory(selectedLog.outfit.id);
                    setSelectedLog({
                      ...selectedLog,
                      outfit: {
                        ...selectedLog.outfit,
                        is_favorite: !selectedLog.outfit.is_favorite,
                      },
                    });
                  }}
                  className="p-1.5 rounded-full bg-[#F5F5F7] text-secondary hover:text-ink border border-hairline transition-colors flex items-center space-x-sp-1"
                  title={selectedLog.outfit.is_favorite ? 'Unfavorite Outfit' : 'Favorite Outfit'}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      selectedLog.outfit.is_favorite ? 'fill-accent text-accent' : 'text-secondary'
                    }`}
                  />
                </button>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="p-1.5 rounded-full bg-[#F5F5F7] text-secondary hover:text-ink border border-hairline transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-secondary uppercase tracking-wide">
                  Outfit History Logged On
                </span>
                <h3 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
                  {new Date(selectedLog.worn_date).toLocaleDateString('default', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
              </div>

              <div className="space-y-sp-2 text-xs">
                <p className="font-semibold text-secondary uppercase tracking-wide text-[11px]">Outfit Garments Worn:</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-sp-2">
                  {selectedLog.outfit.items.map((outfitItem) => {
                    const img =
                      outfitItem.closet_item.processed_image_url ||
                      outfitItem.closet_item.original_image_url;
                    const fullImg = img
                      ? img.startsWith('http')
                        ? img
                        : `${API_URL}${img}`
                      : null;

                    return (
                      <div
                        key={outfitItem.id}
                        className="editorial-card-flat rounded-xl p-2.5 text-center space-y-2 border border-hairline"
                      >
                        <div className="aspect-square bg-[#F5F5F7] rounded-lg flex items-center justify-center p-2">
                          {fullImg ? (
                            <img
                              src={fullImg}
                              alt={outfitItem.closet_item.category}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <Shirt className="w-6 h-6 text-secondary stroke-[1.5]" />
                          )}
                        </div>
                        <p className="font-semibold text-ink uppercase tracking-wider truncate text-[11px]">
                          {outfitItem.closet_item.category}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
