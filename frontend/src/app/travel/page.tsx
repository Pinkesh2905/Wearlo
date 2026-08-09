'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane,
  Sparkles,
  Calendar,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Shirt,
  AlertTriangle,
  MapPin,
  X,
  Loader2,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useTravelStore, TravelPlan } from '@/store/travelStore';
import { useClosetStore } from '@/store/closetStore';
import { OCCASIONS, Occasion } from '@/lib/constants';
import { SeasonalRecommendations } from '@/components/SeasonalRecommendations';
import { CustomDatePicker } from '@/components/CustomDatePicker';
import { DestinationMapPicker } from '@/components/DestinationMapPicker';
import { LoadingSpinner } from '@/components/LoadingSpinner';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function TravelPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const {
    plans,
    activeTrip,
    activePackingList,
    isLoadingPlans,
    isLoadingActiveTrip,
    isCreatingPlan,
    isLoadingPackingList,
    error,
    fetchPlans,
    fetchActiveTrip,
    createPlan,
    deletePlan,
    togglePackedItem,
    addPackingItem,
  } = useTravelStore();

  const { items: closetItems, fetchItems: fetchClosetItems } = useClosetStore();

  const [destination, setDestination] = useState('');
  const [destLat, setDestLat] = useState<number | null>(null);
  const [destLon, setDestLon] = useState<number | null>(null);
  const [startDate, setStartDate] = useState('');
  const [days, setDays] = useState(3);
  const [occasionPriorities, setOccasionPriorities] = useState<Occasion[]>(['Casual', 'Work']);
  const [isAddingItemModalOpen, setIsAddingItemModalOpen] = useState(false);
  const [selectedPlanIdForAdd, setSelectedPlanIdForAdd] = useState<number | null>(null);

  useEffect(() => {
    if (isInitialized && !user) {
      router.push('/login');
    }
  }, [isInitialized, user, router]);

  useEffect(() => {
    if (user) {
      fetchPlans();
      fetchActiveTrip();
      fetchClosetItems();
    }
  }, [user, fetchPlans, fetchActiveTrip, fetchClosetItems]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) return;

    const start = startDate ? new Date(startDate) : new Date();
    const end = new Date(start);
    end.setDate(start.getDate() + (days - 1));

    const startStr = start.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    try {
      await createPlan({
        destination: destination.trim(),
        start_date: startStr,
        end_date: endStr,
        occasions: occasionPriorities,
      });
    } catch {
      // Error handled in store
    }
  };

  const handleSelectSeasonal = (destStr: string, lat: number, lon: number) => {
    setDestination(destStr);
    setDestLat(lat);
    setDestLon(lon);
  };

  const handleSelectMap = (destName: string, lat: number, lon: number) => {
    setDestination(destName);
    setDestLat(lat);
    setDestLon(lon);
  };

  if (!isInitialized || !user) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <LoadingSpinner size="lg" label="Loading packing capsule engine..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink font-sans">
      <Navbar />

      <main className="max-w-5xl mx-auto w-full px-sp-3 sm:px-sp-4 lg:px-sp-5 pt-sp-5 md:pt-sp-6 pb-sp-8 space-y-sp-5 sm:space-y-sp-6">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center space-y-1.5"
        >
          <div className="text-secondary text-xs font-semibold uppercase tracking-wide mb-1">
            Smart Packing & Capsule Engine
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-ink">
            Travel & Packing
          </h1>
          <p className="text-secondary text-sm max-w-xl mx-auto leading-relaxed">
            Generate luggage-optimized packing lists based on destination weather, multi-day itinerary occasions, and rewind limits.
          </p>
        </motion.div>

        {!activeTrip && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-sp-5 sm:space-y-sp-6"
          >
            <form
              onSubmit={handleGenerate}
              className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-4 sm:p-sp-5 space-y-sp-4 text-xs"
            >
              <div className="flex items-center space-x-sp-1 border-b border-hairline pb-3">
                <Plane className="w-4 h-4 text-ink" />
                <h2 className="text-lg sm:text-xl font-semibold text-ink tracking-tight">Plan a New Trip</h2>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sp-3">
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wide">
                    Destination City or Region
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-secondary absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kyoto, Japan or Paris, France"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-sp-2">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wide">
                      Start Date
                    </label>
                    <CustomDatePicker
                      value={startDate}
                      onChange={(dateStr) => setStartDate(dateStr)}
                      placeholder="Select date"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wide">
                      Duration (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={14}
                      value={days}
                      onChange={(e) => setDays(parseInt(e.target.value, 10) || 1)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-hairline text-xs text-ink focus:outline-none focus:border-ink transition-colors tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-sp-2">
                <DestinationMapPicker
                  selectedDestination={destination}
                  onSelect={handleSelectMap}
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-hairline">
                <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wide">
                  Expected Occasions on Trip
                </label>
                <div className="flex flex-wrap gap-sp-1">
                  {OCCASIONS.map((occ) => {
                    const isSelected = occasionPriorities.includes(occ);
                    return (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setOccasionPriorities(occasionPriorities.filter((o) => o !== occ));
                          } else {
                            setOccasionPriorities([...occasionPriorities, occ]);
                          }
                        }}
                        className={`py-1.5 px-3.5 rounded-full text-xs font-semibold uppercase tracking-wider border transition-colors ${
                          isSelected
                            ? 'bg-ink text-white border-ink'
                            : 'bg-white text-secondary hover:text-ink border-hairline hover:bg-[#F5F5F7]'
                        }`}
                      >
                        {occ}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-sp-2">
                <button
                  type="submit"
                  disabled={isCreatingPlan || !destination.trim()}
                  className="w-full py-3.5 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors duration-200 flex items-center justify-center space-x-sp-1 disabled:opacity-50 shadow-sm"
                >
                  {isCreatingPlan ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Optimizing Luggage Capsule...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Packing List</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="bg-white border border-hairline rounded-2xl p-sp-4 sm:p-sp-5 shadow-xs">
              <SeasonalRecommendations
                startDate={startDate}
                selectedDestination={destination}
                onSelect={handleSelectSeasonal}
              />
            </div>
          </motion.div>
        )}

        {activeTrip && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-sp-4 sm:space-y-sp-5"
          >
            <div className="bg-[#F5F5F7] border border-hairline rounded-2xl p-sp-4 flex flex-col sm:flex-row sm:items-center justify-between gap-sp-3 shadow-xs">
              <div className="flex items-center space-x-sp-2">
                <div className="w-11 h-11 rounded-full bg-white border border-hairline flex items-center justify-center text-ink shrink-0">
                  <Plane className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
                    Active Travel Plan
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
                    {activeTrip.destination}
                  </h2>
                  <p className="text-xs text-secondary mt-0.5 tabular-nums">
                    {activeTrip.start_date} → {activeTrip.end_date}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-sp-2 self-start sm:self-auto">
                <button
                  onClick={() => router.push('/outfits')}
                  className="px-4 py-2 rounded-full bg-ink text-white font-semibold text-xs uppercase tracking-wider hover:bg-black transition-colors"
                >
                  View Outfit Picks →
                </button>
                <button
                  onClick={() => {
                    if (confirm('Delete this trip and reset packing plan?')) {
                      deletePlan(activeTrip.id);
                    }
                  }}
                  className="p-2 rounded-full text-secondary hover:text-red-600 hover:bg-red-50 transition-colors border border-hairline bg-white"
                  title="Clear Active Trip"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activePackingList?.has_repeats && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                <div className="flex items-center space-x-sp-1 font-semibold">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Capsule Optimization Notice: Limited wardrobe, items are repeated across trip days.</span>
                </div>
              </div>
            )}

            <div className="space-y-sp-4">
              {activePackingList?.days.map((dayPlan, idx) => (
                <div
                  key={dayPlan.date}
                  className="bg-white border border-hairline rounded-2xl p-sp-3 sm:p-sp-4 space-y-sp-3 shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-hairline pb-2.5 text-xs">
                    <div className="flex items-center space-x-sp-2">
                      <span className="text-xs font-bold text-accent bg-accent/10 border border-accent/20 px-2.5 py-1 rounded-full tabular-nums">
                        Day {idx + 1}
                      </span>
                      <span className="font-semibold text-ink tabular-nums">{dayPlan.date}</span>
                    </div>

                    <div className="flex items-center space-x-sp-2">
                      <button
                        onClick={() => {
                          setSelectedPlanIdForAdd(activeTrip.id);
                          setIsAddingItemModalOpen(true);
                        }}
                        className="px-3 py-1 rounded-full bg-[#F5F5F7] text-ink hover:bg-white border border-hairline font-semibold text-xs transition-colors flex items-center space-x-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Item</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-sp-2 sm:gap-sp-3">
                    {dayPlan.items.map((pi) => {
                      const item = pi.closet_item;
                      const rawImg = item.processed_image_url || item.original_image_url;
                      const fullImg = rawImg
                        ? rawImg.startsWith('http')
                          ? rawImg
                          : `${API_URL}${rawImg}`
                        : null;

                      return (
                        <div
                          key={pi.id}
                          className={`editorial-card-flat rounded-2xl p-sp-3 flex flex-col justify-between space-y-sp-2 transition-all ${
                            pi.is_packed
                              ? 'bg-accent/5 border-accent/30'
                              : 'bg-white border-hairline hover:border-secondary'
                          }`}
                        >
                          <div className="aspect-square bg-[#F5F5F7] rounded-xl overflow-hidden flex items-center justify-center p-2 relative">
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

                          <button
                            onClick={() => togglePackedItem(pi.id, !pi.is_packed)}
                            className={`w-full py-1.5 px-2.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center space-x-1 ${
                              pi.is_packed
                                ? 'bg-accent/10 border border-accent/30 text-accent'
                                : 'bg-[#F5F5F7] hover:bg-white border border-hairline text-secondary hover:text-ink'
                            }`}
                          >
                            {pi.is_packed ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Packed</span>
                              </>
                            ) : (
                              <>
                                <Circle className="w-3.5 h-3.5" />
                                <span>Unpacked</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </main>

      <AnimatePresence>
        {isAddingItemModalOpen && selectedPlanIdForAdd !== null && (
          <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-sp-3 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 30, stiffness: 200 }}
              className="bg-white rounded-t-2xl md:rounded-2xl max-w-lg w-full p-sp-3 sm:p-sp-4 border-t md:border border-hairline shadow-2xl relative space-y-sp-3 max-h-[85vh] overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6"
            >
              <div className="w-10 h-1 bg-hairline rounded-full mx-auto -mt-2 mb-2 md:hidden" />

              <div className="flex items-center justify-between border-b border-hairline pb-2">
                <div>
                  <span className="text-[11px] font-semibold text-secondary uppercase tracking-wide">
                    Add to Trip Packing Capsule
                  </span>
                  <h3 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">Select Closet Item</h3>
                </div>
                <button
                  onClick={() => setIsAddingItemModalOpen(false)}
                  className="p-1.5 rounded-full bg-[#F5F5F7] text-secondary hover:text-ink border border-hairline"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-sp-2">
                {closetItems.map((cItem) => {
                  const img = cItem.processed_image_url || cItem.original_image_url;
                  const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;

                  return (
                    <div
                      key={cItem.id}
                      className="editorial-card-flat rounded-xl p-2 flex flex-col justify-between space-y-2 border border-hairline"
                    >
                      <div className="aspect-square bg-[#F5F5F7] rounded-lg overflow-hidden flex items-center justify-center p-2">
                        {fullImg ? (
                          <img src={fullImg} alt={cItem.category} className="max-h-full max-w-full object-contain" />
                        ) : (
                          <Shirt className="w-6 h-6 text-secondary stroke-[1.5]" />
                        )}
                      </div>
                      <div className="text-center text-xs space-y-1">
                        <p className="font-semibold text-ink uppercase tracking-wider truncate text-[11px]">{cItem.category}</p>
                        <button
                          onClick={async () => {
                            await addPackingItem(selectedPlanIdForAdd, cItem.id);
                            setIsAddingItemModalOpen(false);
                          }}
                          className="w-full py-1 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors"
                        >
                          Pack Item
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
