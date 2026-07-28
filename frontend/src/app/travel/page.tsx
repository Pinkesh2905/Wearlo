'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plane,
  Calendar,
  MapPin,
  Sparkles,
  CloudSun,
  CloudRain,
  Thermometer,
  AlertTriangle,
  Shirt,
  Plus,
  Loader2,
  Check,
  Compass,
  Globe,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useTravelStore, TravelPlan } from '@/store/travelStore';
import { OCCASIONS, Occasion } from '@/lib/constants';
import { CustomDateRangePicker } from '@/components/CustomDatePicker';
import { DestinationMapPicker } from '@/components/DestinationMapPicker';
import { SeasonalRecommendations } from '@/components/SeasonalRecommendations';

export default function TravelPage() {
  const router = useRouter();
  const { user, isInitialized } = useAuthStore();
  const {
    plans,
    activePackingList,
    isLoadingPlans,
    isCreatingPlan,
    isLoadingPackingList,
    error,
    fetchPlans,
    createPlan,
    fetchPackingList,
  } = useTravelStore();

  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOccasions, setSelectedOccasions] = useState<Occasion[]>(['Casual']);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);

  useEffect(() => {
    if (isInitialized && !user) {
      router.push('/login');
    }
  }, [isInitialized, user, router]);

  useEffect(() => {
    if (user) {
      fetchPlans();
    }
  }, [user, fetchPlans]);

  const toggleOccasion = (occ: Occasion) => {
    if (selectedOccasions.includes(occ)) {
      if (selectedOccasions.length > 1) {
        setSelectedOccasions(selectedOccasions.filter((o) => o !== occ));
      }
    } else {
      setSelectedOccasions([...selectedOccasions, occ]);
    }
  };

  const handleCreateTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination || !startDate || !endDate) return;

    try {
      const newPlan = await createPlan({
        destination,
        start_date: startDate,
        end_date: endDate,
        occasions: selectedOccasions,
      });
      setSelectedPlanId(newPlan.id);
      await fetchPackingList(newPlan.id);
      setDestination('');
    } catch {
      // Error handled in store
    }
  };

  const handleSelectPlan = (planId: number) => {
    setSelectedPlanId(planId);
    fetchPackingList(planId);
  };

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
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-2"
        >
          <div className="inline-flex items-center space-x-1.5 bg-surface border border-hairline px-3 py-1 rounded font-mono text-[10px] font-bold text-brass uppercase tracking-widest mb-1 shadow-sm">
            <Plane className="w-3.5 h-3.5" />
            <span>Travel Itinerary Engine</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-semibold italic text-ink">
            Trip Packing Planner
          </h1>
          <p className="font-mono text-xs text-taupe max-w-xl mx-auto">
            Generate weather-aware multi-day packing itineraries with occasion filters and top de-duplication rules.
          </p>
        </motion.div>

        {/* Trip Creation Form */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="editorial-card rounded p-4 sm:p-8 space-y-5 sm:space-y-6"
        >
          <h2 className="text-lg sm:text-xl font-display font-semibold italic text-ink flex items-center space-x-2">
            <Plus className="w-5 h-5 text-accent" />
            <span>Create New Travel Plan</span>
          </h2>

          {error && (
            <div className="p-3.5 rounded bg-red-50 border border-red-200 text-red-700 font-mono text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleCreateTrip} className="space-y-5 sm:space-y-6 font-mono">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Destination */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[10px] font-bold text-taupe uppercase tracking-widest">
                    Destination
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className="text-[10px] text-brass hover:text-accent font-bold uppercase tracking-wider flex items-center space-x-1 transition-colors"
                  >
                    <Compass className="w-3 h-3" />
                    <span>Open Map</span>
                  </button>
                </div>
                <div className="relative flex items-center">
                  <MapPin className="w-4 h-4 text-taupe absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paris, Tokyo, London"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 rounded bg-bg border border-hairline text-xs text-ink focus:outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className="absolute right-2 p-1.5 text-taupe hover:text-brass transition-colors"
                    title="Pin on interactive map"
                  >
                    <Globe className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Modern Custom Date Range Picker */}
              <div className="sm:col-span-2">
                <CustomDateRangePicker
                  startDate={startDate}
                  endDate={endDate}
                  onChange={(start, end) => {
                    setStartDate(start);
                    setEndDate(end);
                  }}
                  startLabel="Start Date"
                  endLabel="End Date"
                />
              </div>
            </div>

            {/* Seasonal Destination Recommendations */}
            <SeasonalRecommendations
              startDate={startDate}
              selectedDestination={destination}
              onSelect={(dest) => setDestination(dest)}
            />

            {/* Occasion Multi-Select */}
            <div>
              <label className="block text-[10px] font-bold text-taupe mb-2 uppercase tracking-widest">
                Planned Trip Occasions
              </label>
              <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none font-sans">
                {OCCASIONS.map((occ) => {
                  const isSelected = selectedOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => toggleOccasion(occ)}
                      className={`px-4 py-2 sm:py-1.5 rounded text-xs font-semibold uppercase tracking-wider border flex items-center space-x-1.5 transition-all whitespace-nowrap min-h-[38px] sm:min-h-[34px] flex-shrink-0 ${
                        isSelected
                          ? 'bg-accent text-white border-accent shadow-sm'
                          : 'bg-surface text-taupe border-hairline hover:border-ink hover:text-ink'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{occ}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isCreatingPlan}
              className="w-full sm:w-auto px-8 py-3.5 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest shadow-sm transition-all flex items-center justify-center space-x-2"
            >
              {isCreatingPlan ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Packing List...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Multi-Day Packing List</span>
                </>
              )}
            </button>
          </form>

          {/* Destination Map Picker Modal */}
          <DestinationMapPicker
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            currentDestination={destination}
            onSelectDestination={(destStr) => setDestination(destStr)}
          />
        </motion.section>

        {/* Saved Trips Selector */}
        {plans.length > 0 && (
          <section className="space-y-3 font-mono">
            <h3 className="text-[10px] font-bold text-taupe uppercase tracking-widest">
              Saved Travel Itineraries ({plans.length})
            </h3>
            <div className="flex items-center space-x-3 overflow-x-auto pb-2 scrollbar-none font-mono">
              {plans.map((p) => {
                const isSelected = selectedPlanId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPlan(p.id)}
                    className={`px-4 py-3 rounded border text-left transition-all min-w-[200px] flex-shrink-0 ${
                      isSelected
                        ? 'bg-surface border-accent text-ink shadow-sm'
                        : 'bg-surface border-hairline text-taupe hover:border-ink hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center space-x-2 font-bold text-xs text-ink mb-1 truncate">
                      <MapPin className="w-3.5 h-3.5 text-brass shrink-0" />
                      <span className="truncate">{p.destination}</span>
                    </div>
                    <p className="text-[10px] text-taupe truncate">
                      {p.start_date} → {p.end_date}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Multi-Day Packing List Results */}
        <AnimatePresence mode="wait">
          {isLoadingPackingList ? (
            <div className="py-16 text-center text-taupe font-mono text-xs animate-pulse flex flex-col items-center space-y-3">
              <Loader2 className="w-6 h-6 text-accent animate-spin" />
              <span>Fetching destination weather & building itinerary...</span>
            </div>
          ) : activePackingList ? (
            <motion.section
              key={activePackingList.travel_plan_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Trip Header Banner */}
              <div className="editorial-card rounded p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono">
                <div>
                  <span className="text-[10px] font-bold text-brass uppercase tracking-widest">
                    Packing Itinerary For
                  </span>
                  <h2 className="text-xl sm:text-2xl font-display font-semibold italic text-ink flex items-center space-x-2">
                    <Plane className="w-5 h-5 text-accent shrink-0" />
                    <span>{activePackingList.destination}</span>
                  </h2>
                  <p className="text-xs text-taupe mt-1">
                    {activePackingList.start_date} to {activePackingList.end_date} • {activePackingList.days.length} Days Trip
                  </p>
                </div>

                {/* Repeated Item Warning Banner */}
                {activePackingList.has_repeats && (
                  <div className="flex items-center space-x-2 bg-brass/10 border border-brass/40 px-3.5 py-2 rounded text-brass text-xs font-semibold">
                    <AlertTriangle className="w-4 h-4 text-brass shrink-0" />
                    <span>Limited wardrobe: Item repeated on consecutive days</span>
                  </div>
                )}
              </div>

              {/* Days List */}
              <div className="space-y-6 font-mono">
                {activePackingList.days.map((day, idx) => (
                  <div
                    key={day.date}
                    className="editorial-card rounded p-4 sm:p-6 space-y-4"
                  >
                    {/* Day Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-3">
                      <div className="flex items-center space-x-3">
                        <span className="w-7 h-7 rounded bg-bg text-brass font-bold text-xs flex items-center justify-center border border-hairline shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-ink">
                            Day {idx + 1} ({new Date(day.date).toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric' })})
                          </h3>
                          <span className="text-[10px] text-taupe uppercase tracking-widest">Occasion: {day.occasion}</span>
                        </div>
                      </div>

                      {/* Weather Info */}
                      <div className="flex items-center space-x-3 bg-bg px-3 py-1.5 rounded border border-hairline text-xs self-start sm:self-auto">
                        <div className="flex items-center space-x-1.5 text-ink">
                          {day.weather.is_rainy ? (
                            <CloudRain className="w-4 h-4 text-accent" />
                          ) : (
                            <CloudSun className="w-4 h-4 text-brass" />
                          )}
                          <span className="capitalize">{day.weather.description}</span>
                        </div>
                        <div className="flex items-center space-x-1 font-bold text-ink">
                          <Thermometer className="w-3.5 h-3.5 text-taupe" />
                          <span>{Math.round(day.weather.temp_celsius)}°C</span>
                        </div>
                      </div>
                    </div>

                    {/* Day Outfit Item Cards Grid: 1 col (<480px), 2 cols (480-767px), 3/4 cols (768px+) */}
                    {day.items.length > 0 ? (
                      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {day.items.map((pi) => {
                          const item = pi.closet_item;
                          const img = item.processed_image_url || item.original_image_url;
                          const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;

                          return (
                            <div
                              key={pi.id}
                              className="editorial-card rounded p-3 space-y-2 relative overflow-hidden"
                            >
                              {/* Image Container */}
                              <div className="aspect-square bg-[#FAF8F5] rounded overflow-hidden flex items-center justify-center p-2">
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

                                {pi.is_repeated && (
                                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest bg-brass/15 text-brass border border-brass">
                                    Repeat
                                  </span>
                                )}
                              </div>

                              {/* Item label */}
                              <div className="flex items-center justify-between text-xs pt-1 uppercase">
                                <span className="font-bold text-ink truncate">{item.color_name || 'Garment'}</span>
                                {item.brand && <span className="text-[10px] text-taupe truncate max-w-[70px]">{item.brand}</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-taupe italic">No garments generated for this day (wardrobe too small).</p>
                    )}
                  </div>
                ))}
              </div>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main>
    </div>
  );
}
