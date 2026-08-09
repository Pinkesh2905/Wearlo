'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Shirt, Sparkles, Filter, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useClosetStore } from '@/store/closetStore';
import { Navbar } from '@/components/Navbar';
import { CategoryChips } from '@/components/CategoryChips';
import { ColorFilter } from '@/components/ColorFilter';
import { ItemCard } from '@/components/ItemCard';
import { UploadModal } from '@/components/UploadModal';
import { SplashScreen } from '@/components/SplashScreen';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function ClosetPage() {
  const router = useRouter();
  const { user, accessToken, isInitialized } = useAuthStore();
  const { items, isLoading, fetchItems, filters, setSearchFilter } = useClosetStore();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    if (isInitialized) {
      if (!accessToken || !user) {
        router.push('/login');
      } else {
        fetchItems();
      }
    }
  }, [isInitialized, accessToken, user, router, fetchItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFilter(searchInput);
  };

  if (!isInitialized || (!accessToken && !user)) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center">
        <SplashScreen duration={2000} title="Loading digital wardrobe..." />
        <LoadingSpinner size="lg" label="Cataloging wardrobe..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans">
      {/* 2-Second Main Closet Open Splash Screen */}
      <SplashScreen duration={2000} title="Curating your wardrobe..." />

      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-sp-3 sm:px-sp-4 lg:px-sp-5 pt-sp-5 md:pt-sp-6 pb-sp-8 space-y-sp-5 sm:space-y-sp-6">
        {/* Header & Desktop Upload Action */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-sp-3 sm:gap-sp-4 pb-sp-4 border-b border-hairline">
          <div>
            <div className="text-secondary text-xs font-semibold uppercase tracking-wide mb-1">
              Digital Wardrobe Archive
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-ink">
              My Closet
            </h1>
            <p className="text-sm text-secondary mt-1.5 tabular-nums font-medium">
              {items.length} {items.length === 1 ? 'garment' : 'garments'} cataloged
            </p>
          </div>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="hidden md:flex items-center justify-center space-x-sp-1 px-6 py-3 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors duration-200 shadow-sm"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Garment</span>
          </button>
        </div>

        {/* Search & Filters Panel */}
        <div className="bg-[#F5F5F7] border border-hairline p-sp-3 sm:p-sp-4 rounded-2xl space-y-sp-3 sm:space-y-sp-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-sp-2">
            {/* Search form */}
            <form onSubmit={handleSearch} className="relative flex-1">
              <Search className="w-4 h-4 text-secondary absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search brand, category, color..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:outline-none focus:border-ink transition-colors"
              />
            </form>
          </div>

          {/* Category Chips & Color Filter */}
          <div className="space-y-sp-3 pt-sp-3 border-t border-hairline">
            <CategoryChips />
            <ColorFilter />
          </div>
        </div>

        {/* Responsive Item Grid: 1 col (<480px), 2 cols (480px-767px), 3 cols (768px-1023px), 4 cols (1024px+) */}
        {isLoading ? (
          <div className="py-sp-8 flex flex-col items-center justify-center">
            <Loader2 className="w-6 h-6 text-accent animate-spin mb-3" />
            <p className="text-xs text-secondary">Fetching wardrobe archives...</p>
          </div>
        ) : items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="py-sp-6 sm:py-sp-8 bg-white border border-hairline rounded-2xl text-center flex flex-col items-center justify-center p-sp-4 sm:p-sp-5 shadow-xs"
          >
            <div className="w-14 h-14 rounded-full bg-[#F5F5F7] border border-hairline flex items-center justify-center text-secondary mb-4">
              <Shirt className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h3 className="text-2xl font-semibold text-ink mb-1 tracking-tight">Your wardrobe is empty</h3>
            <p className="text-xs text-secondary max-w-md mb-6 leading-relaxed">
              {filters.category || filters.color_name || filters.search
                ? 'No garments match your active filters. Try clearing filters or searching for another tag.'
                : 'Upload your first garment photo to generate background removal, color extraction, and rule-based outfit recommendations!'}
            </p>
            <button
              onClick={() => setIsUploadOpen(true)}
              className="px-6 py-2.5 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors shadow-sm"
            >
              Upload First Garment
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-sp-3 sm:gap-sp-4">
            <AnimatePresence>
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Floating Action Button (FAB) for Mobile Add Garment — signature accent moment */}
      <button
        onClick={() => setIsUploadOpen(true)}
        className="md:hidden fixed bottom-20 right-4 z-30 bg-accent hover:bg-accent-hover text-white p-3.5 rounded-full flex items-center justify-center space-x-sp-1 border border-white/20 active:scale-95 transition-all shadow-lg"
        title="Add Garment"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
        <span className="font-semibold text-xs uppercase tracking-wider pr-1">Add</span>
      </button>

      {/* Upload Modal */}
      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </div>
  );
}
