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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  return (
    <div className="min-h-screen bg-bg text-ink font-sans">
      <Navbar />

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-10 pb-28 md:pb-12 space-y-8 sm:space-y-10">
        {/* Title Header */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2"
        >
          <div className="flex items-center justify-center space-x-2 text-brass font-mono text-[10px] font-bold uppercase tracking-widest mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Wardrobe Utilization & Metrics</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-semibold italic text-ink">
            Analytics & History
          </h1>
          <p className="font-mono text-xs text-taupe max-w-xl mx-auto">
            Track consecutive wearing streaks, inspect daily log calendar, and monitor cost-per-wear metrics.
          </p>
        </motion.div>

        {/* Streak Stats Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 font-mono"
        >
          {/* Current Streak */}
          <div className="editorial-card rounded p-4 sm:p-5 flex items-center space-x-4">
            <div className="w-10 h-10 rounded-full bg-bg border border-hairline flex items-center justify-center text-brass shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-taupe tracking-widest">Current Streak</p>
              <p className="text-xl sm:text-2xl font-bold text-brass">
                {streak ? `${streak.current_streak} Days` : '0 Days'}
              </p>
              <p className="text-[10px] text-taupe mt-0.5">
                {streak?.current_streak && streak.current_streak > 0
                  ? 'Active daily wearing streak'
                  : 'Log an outfit today to start'}
              </p>
            </div>
          </div>

          {/* Longest Streak */}
          <div className="editorial-card rounded p-4 sm:p-5 flex items-center space-x-4">
            <div className="w-10 h-10 rounded-full bg-bg border border-hairline flex items-center justify-center text-accent shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-taupe tracking-widest">Best Record</p>
              <p className="text-xl sm:text-2xl font-bold text-ink">
                {streak ? `${streak.longest_streak} Days` : '0 Days'}
              </p>
              <p className="text-[10px] text-taupe mt-0.5">Longest consecutive streak</p>
            </div>
          </div>

          {/* Total Outfits Logged */}
          <div className="editorial-card rounded p-4 sm:p-5 flex items-center space-x-4">
            <div className="w-10 h-10 rounded-full bg-bg border border-hairline flex items-center justify-center text-ink shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-taupe tracking-widest">Outfits Logged</p>
              <p className="text-xl sm:text-2xl font-bold text-ink">{outfitHistory.length}</p>
              <p className="text-[10px] text-taupe mt-0.5">Total logged combinations</p>
            </div>
          </div>
        </motion.div>

        {/* Section 1: Monthly Calendar Grid */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="editorial-card rounded p-4 sm:p-8 space-y-5 sm:space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded bg-bg border border-hairline text-brass shrink-0">
                <CalendarIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-display font-semibold italic text-ink">Outfit Log Calendar</h2>
                <p className="font-mono text-xs text-taupe">Click highlighted dates to inspect logged outfit history</p>
              </div>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center justify-between sm:justify-start space-x-2 bg-bg px-3 py-1.5 rounded border border-hairline font-mono text-xs self-start sm:self-auto w-full sm:w-auto">
              <button
                onClick={handlePrevMonth}
                className="p-1 text-taupe hover:text-ink transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-semibold text-ink min-w-[120px] text-center uppercase tracking-wider text-[11px]">
                {currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-1 text-taupe hover:text-ink transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid Header */}
          <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-taupe py-2 border-b border-hairline">
            <span><span className="hidden sm:inline">Sun</span><span className="sm:hidden">S</span></span>
            <span><span className="hidden sm:inline">Mon</span><span className="sm:hidden">M</span></span>
            <span><span className="hidden sm:inline">Tue</span><span className="sm:hidden">T</span></span>
            <span><span className="hidden sm:inline">Wed</span><span className="sm:hidden">W</span></span>
            <span><span className="hidden sm:inline">Thu</span><span className="sm:hidden">T</span></span>
            <span><span className="hidden sm:inline">Fri</span><span className="sm:hidden">F</span></span>
            <span><span className="hidden sm:inline">Sat</span><span className="sm:hidden">S</span></span>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 font-mono">
            {/* Empty lead-in cells */}
            {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-11 sm:h-16 rounded bg-bg/40 border border-transparent" />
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
                    h-12 sm:h-16 rounded p-1 flex flex-col justify-between overflow-hidden
                    transition-all duration-200 relative border text-left
                    ${
                      loggedItem
                        ? isFav
                          ? 'bg-brass/10 border-brass ring-1 ring-brass/40 text-ink hover:bg-brass/20 cursor-pointer shadow-xs'
                          : 'bg-surface border-brass/40 text-ink hover:border-brass hover:bg-surface/80 cursor-pointer shadow-xs'
                        : isToday
                        ? 'bg-surface border-accent text-accent font-bold'
                        : 'bg-bg/60 border-hairline text-taupe cursor-default'
                    }
                  `}
                >
                  {/* Top bar: Day Number & Favorite Marker */}
                  <div className="flex items-center justify-between w-full leading-none">
                    <span className={`text-[10px] sm:text-xs font-bold ${isToday ? 'text-accent' : loggedItem ? 'text-ink' : 'text-taupe'}`}>
                      {dayNum}
                    </span>
                    {isFav && (
                      <Heart className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-brass text-brass shrink-0" />
                    )}
                  </div>

                  {/* Logged Item Thumbnails */}
                  {loggedItem && (
                    <div className="w-full flex items-center justify-center pb-0.5">
                      {/* Mobile Thumbnail (<640px): 1 representative item */}
                      <div className="sm:hidden flex items-center justify-center">
                        <div className="w-5 h-5 rounded bg-[#FAF8F5] border border-hairline/60 flex items-center justify-center p-0.5 overflow-hidden">
                          {firstFullImg ? (
                            <img
                              src={firstFullImg}
                              alt={outfitItems[0]?.closet_item?.category || 'Outfit item'}
                              className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                            />
                          ) : (
                            <Shirt className="w-2.5 h-2.5 text-taupe stroke-[1.5]" />
                          )}
                        </div>
                      </div>

                      {/* Desktop Thumbnails (≥640px): 2 item mini-grid */}
                      <div className="hidden sm:flex items-center justify-center space-x-1">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-[#FAF8F5] border border-hairline/60 flex items-center justify-center p-0.5 overflow-hidden">
                          {firstFullImg ? (
                            <img
                              src={firstFullImg}
                              alt={outfitItems[0]?.closet_item?.category || 'Outfit top'}
                              className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                            />
                          ) : (
                            <Shirt className="w-3 h-3 text-taupe stroke-[1.5]" />
                          )}
                        </div>

                        {secondFullImg && (
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded bg-[#FAF8F5] border border-hairline/60 flex items-center justify-center p-0.5 overflow-hidden">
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
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
            <div>
              <h2 className="text-xl font-display font-semibold italic text-ink flex items-center space-x-2">
                <Layers className="w-5 h-5 text-accent" />
                <span>Wardrobe Utilization</span>
              </h2>
              <p className="font-mono text-xs text-taupe">
                Rediscover least-worn items and monitor cost-per-wear metrics
              </p>
            </div>

            {/* Filter Tabs: 2x2 Grid on Mobile for 100% visibility, Inline Bar on Desktop */}
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-0 sm:space-x-1.5 bg-surface p-1 rounded border border-hairline font-sans w-full sm:w-auto">
              <button
                onClick={() => setActiveTab('most')}
                className={`px-3 py-1.5 rounded text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-all text-center flex items-center justify-center ${
                  activeTab === 'most'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-taupe hover:text-ink'
                }`}
              >
                Most Worn
              </button>
              <button
                onClick={() => setActiveTab('least')}
                className={`px-3 py-1.5 rounded text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-all text-center flex items-center justify-center ${
                  activeTab === 'least'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-taupe hover:text-ink'
                }`}
              >
                Least Worn
              </button>
              <button
                onClick={() => setActiveTab('never')}
                className={`px-3 py-1.5 rounded text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-all text-center flex items-center justify-center ${
                  activeTab === 'never'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-taupe hover:text-ink'
                }`}
              >
                Never Worn ({wearCounts.filter((i) => i.wear_count === 0).length})
              </button>
              <button
                onClick={() => setActiveTab('favorites')}
                className={`px-3 py-1.5 rounded text-[11px] sm:text-xs font-semibold uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 ${
                  activeTab === 'favorites'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-taupe hover:text-ink'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${activeTab === 'favorites' ? 'fill-white text-white' : 'text-brass fill-brass'}`} />
                <span>Favorites ({favorites.length})</span>
              </button>
            </div>
          </div>

          {/* Tab Content Items Grid */}
          {activeTab === 'favorites' ? (
            favorites.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 font-mono">
                {favorites.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="editorial-card rounded p-4 flex flex-col justify-between space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-hairline pb-2 text-xs">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest bg-bg text-brass border border-hairline">
                        {outfit.occasion_tag}
                      </span>
                      <button
                        onClick={() => toggleFavoriteInHistory(outfit.id)}
                        className="p-1.5 rounded hover:bg-surface border border-transparent hover:border-hairline transition-all flex items-center space-x-1 text-brass font-bold text-[10px]"
                        title="Remove from favorites"
                      >
                        <Heart className="w-4 h-4 fill-brass text-brass" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                            className="aspect-square bg-[#FAF8F5] rounded p-2 flex flex-col items-center justify-center space-y-1 text-center border border-hairline/40"
                          >
                            {fullImg ? (
                              <img
                                src={fullImg}
                                alt={outfitItem.closet_item.category}
                                className="max-h-full max-w-full object-contain filter drop-shadow-sm"
                              />
                            ) : (
                              <Shirt className="w-6 h-6 text-taupe stroke-[1.5]" />
                            )}
                            <span className="text-[9px] font-bold text-ink uppercase tracking-wider truncate w-full">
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
              <div className="editorial-card rounded p-12 text-center text-taupe font-mono space-y-2">
                <Heart className="w-8 h-8 mx-auto text-brass opacity-60 stroke-[1.5]" />
                <p className="text-xs">No favorited outfits yet.</p>
                <p className="text-[11px] text-taupe/80">Compose recommendations and tap the heart icon to bookmark your favorites here!</p>
              </div>
            )
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredItems.map((item) => {
                const img = item.processed_image_url || item.original_image_url;
                const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;
                const cpwItem = costPerWear.find((c) => c.id === item.id);

                return (
                  <div
                    key={item.id}
                    className="editorial-card rounded p-4 flex flex-col justify-between space-y-3 font-mono"
                  >
                    {/* Image Container */}
                    <div className="aspect-square relative bg-[#FAF8F5] rounded overflow-hidden flex items-center justify-center p-3">
                      {fullImg ? (
                        <img
                          src={fullImg}
                          alt={item.category}
                          className="max-h-full max-w-full object-contain filter drop-shadow-sm"
                        />
                      ) : (
                        <Shirt className="w-8 h-8 text-taupe stroke-[1.5]" />
                      )}

                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest bg-bg text-brass border border-hairline">
                        {item.category}
                      </span>
                    </div>

                    {/* Meta info */}
                    <div className="space-y-2 pt-1 border-t border-hairline">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-ink truncate capitalize">{item.color_name || 'Garment'}</span>
                        <span className="font-semibold text-brass bg-bg px-2 py-0.5 rounded border border-hairline text-[10px]">
                          Worn {item.wear_count}x
                        </span>
                      </div>

                      {item.purchase_price && (
                        <div className="flex items-center justify-between text-[10px] text-taupe border-t border-hairline/60 pt-1.5">
                          <span>Price: ${item.purchase_price}</span>
                          <span className="font-bold text-accent">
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
            <div className="editorial-card rounded p-12 text-center text-taupe font-mono space-y-2">
              <Shirt className="w-8 h-8 mx-auto text-taupe opacity-50 stroke-[1.5]" />
              <p className="text-xs">No garments found in this category tab.</p>
            </div>
          )}
        </motion.section>
      </main>

      {/* Logged Day Detail Modal (Mobile Bottom Sheet Presentation) */}
      <AnimatePresence>
        {selectedLog && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-ink/60 backdrop-blur-xs">
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-bg rounded-t-2xl md:rounded-xl max-w-lg w-full p-5 sm:p-6 border-t md:border border-hairline shadow-2xl relative space-y-5 max-h-[90vh] overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6"
            >
              {/* Drag handle */}
              <div className="w-10 h-1 bg-hairline rounded-full mx-auto -mt-2 mb-2 md:hidden" />

              <div className="absolute top-4 right-4 flex items-center space-x-2">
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
                  className="p-1.5 rounded bg-surface text-taupe hover:text-ink border border-hairline transition-colors flex items-center space-x-1"
                  title={selectedLog.outfit.is_favorite ? 'Unfavorite Outfit' : 'Favorite Outfit'}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      selectedLog.outfit.is_favorite ? 'fill-brass text-brass' : 'text-taupe'
                    }`}
                  />
                </button>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="p-1.5 rounded bg-surface text-taupe hover:text-ink border border-hairline"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <span className="font-mono text-[10px] font-bold text-brass uppercase tracking-widest">
                  Outfit History Logged On
                </span>
                <h3 className="text-xl sm:text-2xl font-display font-semibold italic text-ink">
                  {new Date(selectedLog.worn_date).toLocaleDateString('default', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </h3>
              </div>

              <div className="space-y-3 font-mono">
                <p className="text-[10px] font-bold text-taupe uppercase tracking-widest">Outfit Garments Worn:</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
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
                        className="editorial-card rounded p-2.5 text-center space-y-2"
                      >
                        <div className="aspect-square bg-[#FAF8F5] rounded flex items-center justify-center p-2">
                          {fullImg ? (
                            <img
                              src={fullImg}
                              alt={outfitItem.closet_item.category}
                              className="max-h-full max-w-full object-contain"
                            />
                          ) : (
                            <Shirt className="w-6 h-6 text-taupe stroke-[1.5]" />
                          )}
                        </div>
                        <p className="text-[10px] font-bold text-ink uppercase tracking-wider truncate">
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
