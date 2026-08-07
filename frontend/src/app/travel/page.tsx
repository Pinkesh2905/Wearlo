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
  Square,
  X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useTravelStore, TravelPlan } from '@/store/travelStore';
import { useClosetStore } from '@/store/closetStore';
import { OCCASIONS, Occasion } from '@/lib/constants';
import { CustomDateRangePicker } from '@/components/CustomDatePicker';
import { DestinationMapPicker } from '@/components/DestinationMapPicker';
import { SeasonalRecommendations } from '@/components/SeasonalRecommendations';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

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
    togglePackedItem,
    addPackingItem,
  } = useTravelStore();

  const { items: closetItems, fetchItems: fetchClosetItems } = useClosetStore();

  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedOccasions, setSelectedOccasions] = useState<Occasion[]>(['Casual']);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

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
      fetchPackingList(newPlan.id);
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

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans">
      <Navbar />

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-10 pb-28 md:pb-12 flex-1 space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2 border-b border-hairline pb-6"
        >
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-bg border border-hairline text-brass font-mono text-[10px] font-bold uppercase tracking-wider">
            <Plane className="w-3.5 h-3.5" />
            <span>Smart Packing Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold italic text-ink tracking-tight">
            Travel Packing Planner
          </h1>
          <p className="font-mono text-xs text-taupe max-w-xl">
            Input your destination and dates to generate a weather-tailored packing list from your personal wardrobe.
          </p>
        </motion.div>

        {/* Seasonal Recommendations Widget */}
        <SeasonalRecommendations
          onSelect={(dest) => setDestination(dest)}
        />

        {/* Trip Creation Card */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="editorial-card rounded p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded bg-bg border border-hairline text-accent">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-display font-semibold italic text-ink">Plan a New Trip</h2>
              <p className="font-mono text-xs text-taupe">Define dates, destination, and planned activities</p>
            </div>
          </div>

          <form onSubmit={handleCreateTrip} className="space-y-6 font-mono text-xs">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Destination Input with Map button */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase font-bold text-taupe tracking-wider">
                    Destination City
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className="flex items-center space-x-1 text-[10px] text-accent font-bold hover:underline"
                  >
                    <Globe className="w-3 h-3" />
                    <span>Pick on Map</span>
                  </button>
                </div>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-taupe absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paris, Tokyo, Malé"
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    className="w-full bg-bg border border-hairline rounded pl-9 pr-4 py-2.5 text-ink placeholder:text-taupe focus:border-accent focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Custom Date Range Picker */}
              <CustomDateRangePicker
                startDate={startDate}
                endDate={endDate}
                onChange={(start, end) => {
                  setStartDate(start);
                  setEndDate(end);
                }}
              />
            </div>

            {/* Destination Map Picker Modal */}
            <DestinationMapPicker
              isOpen={isMapOpen}
              onClose={() => setIsMapOpen(false)}
              onSelectDestination={(dest) => {
                setDestination(dest);
                setIsMapOpen(false);
              }}
            />

            {/* Occasions Selector */}
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold text-taupe tracking-wider">
                Planned Occasions & Activities
              </label>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((occ) => {
                  const isSelected = selectedOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => toggleOccasion(occ)}
                      className={`px-3 py-1.5 rounded border transition-all text-xs font-bold flex items-center space-x-1.5 ${
                        isSelected
                          ? 'bg-brass text-bg border-brass'
                          : 'bg-bg text-taupe border-hairline hover:border-ink hover:text-ink'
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
              disabled={isCreatingPlan || !destination || !startDate || !endDate}
              className="w-full bg-accent text-bg py-3 rounded font-bold uppercase tracking-wider text-xs hover:bg-accent/90 disabled:opacity-50 transition-all flex items-center justify-center space-x-2"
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
        </motion.section>

        {/* Existing Travel Plans Drawer / Selector */}
        {plans.length > 0 && (
          <section className="editorial-card rounded p-4 sm:p-6 space-y-3 font-mono">
            <h3 className="text-xs font-bold uppercase tracking-widest text-taupe flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-brass" />
              <span>Your Saved Trip Plans</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {plans.map((p) => {
                const isSelected = selectedPlanId === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPlan(p.id)}
                    className={`p-3 rounded border text-left transition-all ${
                      isSelected
                        ? 'bg-surface border-accent text-ink shadow-sm'
                        : 'bg-surface border-hairline text-taupe hover:border-ink hover:text-ink'
                    }`}
                  >
                    <div className="font-bold text-xs truncate">{p.destination}</div>
                    <div className="text-[10px] text-taupe">{p.start_date} - {p.end_date}</div>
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

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  {/* Repeated Item Warning Banner */}
                  {activePackingList.has_repeats && (
                    <div className="flex items-center space-x-2 bg-brass/10 border border-brass/40 px-3 py-1.5 rounded text-brass text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 text-brass shrink-0" />
                      <span>Limited wardrobe: Item repeated</span>
                    </div>
                  )}

                  {/* Add Extra Item from Closet Button */}
                  <button
                    onClick={() => {
                      fetchClosetItems();
                      setIsAddModalOpen(true);
                    }}
                    className="flex items-center space-x-1.5 bg-accent text-bg px-3 py-1.5 rounded text-xs font-bold font-mono hover:bg-accent/90 transition-all shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add item from closet</span>
                  </button>
                </div>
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

                    {/* Day Outfit Item Cards Grid */}
                    {day.items.length > 0 ? (
                      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {day.items.map((pi) => {
                          const item = pi.closet_item;
                          const img = item.processed_image_url || item.original_image_url;
                          const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;

                          return (
                            <div
                              key={pi.id}
                              className={`editorial-card rounded p-3 space-y-3 relative overflow-hidden transition-all border ${
                                pi.is_packed ? 'border-brass/40' : 'opacity-60 border-hairline bg-bg/40'
                              }`}
                            >
                              {/* Image Container */}
                              <div className="aspect-square bg-[#FAF8F5] rounded overflow-hidden flex items-center justify-center p-2 relative">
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

                              {/* Item label */}
                              <div className="flex items-center justify-between text-xs uppercase">
                                <span className="font-bold text-ink truncate">{item.color_name || 'Garment'}</span>
                                {item.brand && <span className="text-[10px] text-taupe truncate max-w-[70px]">{item.brand}</span>}
                              </div>

                              {/* Interactive Packed Checkbox Toggle */}
                              <button
                                onClick={() => togglePackedItem(pi.id, !pi.is_packed)}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all border ${
                                  pi.is_packed
                                    ? 'bg-brass/10 border-brass text-brass hover:bg-brass/20'
                                    : 'bg-bg/60 border-hairline text-taupe hover:border-ink hover:text-ink'
                                }`}
                              >
                                <div className="flex items-center space-x-1.5">
                                  {pi.is_packed ? (
                                    <Check className="w-3.5 h-3.5 text-brass stroke-[2.5]" />
                                  ) : (
                                    <Square className="w-3.5 h-3.5 text-taupe stroke-[1.5]" />
                                  )}
                                  <span>{pi.is_packed ? 'Packed' : 'Unpacked'}</span>
                                </div>
                                <span className="text-[9px] text-taupe font-normal">{pi.is_packed ? 'In Bag' : 'Left Home'}</span>
                              </button>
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

        {/* Add Item From Closet Modal */}
        <AnimatePresence>
          {isAddModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-xs font-mono">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-bg border border-hairline rounded-lg max-w-2xl w-full p-6 space-y-5 max-h-[85vh] flex flex-col shadow-2xl"
              >
                <div className="flex items-center justify-between border-b border-hairline pb-4">
                  <div>
                    <h3 className="text-lg font-display font-semibold italic text-ink">Add Closet Item to Packing List</h3>
                    <p className="text-xs text-taupe">Select an item from your digital closet to pack for this trip</p>
                  </div>
                  <button
                    onClick={() => setIsAddModalOpen(false)}
                    className="p-1 text-taupe hover:text-ink transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto pr-1">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {closetItems.map((ci) => {
                      const img = ci.processed_image_url || ci.original_image_url;
                      const fullImg = img ? (img.startsWith('http') ? img : `${API_URL}${img}`) : null;

                      return (
                        <div
                          key={ci.id}
                          className="editorial-card rounded p-2.5 space-y-2 flex flex-col justify-between"
                        >
                          <div className="aspect-square bg-[#FAF8F5] rounded overflow-hidden flex items-center justify-center p-1.5 relative">
                            {fullImg ? (
                              <img
                                src={fullImg}
                                alt={ci.category}
                                className="max-h-full max-w-full object-contain filter drop-shadow-xs"
                              />
                            ) : (
                              <Shirt className="w-6 h-6 text-taupe" />
                            )}
                            <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest bg-bg text-brass border border-hairline">
                              {ci.category}
                            </span>
                          </div>

                          <div className="text-[10px] font-bold uppercase text-ink truncate">
                            {ci.color_name} {ci.brand ? `• ${ci.brand}` : ''}
                          </div>

                          <button
                            onClick={async () => {
                              if (selectedPlanId) {
                                await addPackingItem(selectedPlanId, ci.id);
                                setIsAddModalOpen(false);
                              }
                            }}
                            className="w-full bg-brass text-bg py-1 rounded text-[10px] font-bold uppercase tracking-wider hover:bg-brass/90 transition-all flex items-center justify-center space-x-1"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Pack Item</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
