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
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center font-mono">
        <Loader2 className="w-6 h-6 text-accent animate-spin mb-2" />
        <span className="text-xs text-taupe">Cataloging wardrobe...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header & Upload Action */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-hairline">
          <div>
            <div className="flex items-center space-x-2 text-brass font-mono text-[10px] font-bold uppercase tracking-widest mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Digital Wardrobe Archive</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-semibold italic text-ink tracking-tight">
              My Closet
            </h1>
            <p className="font-mono text-xs text-taupe mt-1">
              {items.length} {items.length === 1 ? 'garment' : 'garments'} cataloged
            </p>
          </div>

          <button
            onClick={() => setIsUploadOpen(true)}
            className="flex items-center justify-center space-x-2 px-6 py-3 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest shadow-sm transition-all duration-200"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Garment</span>
          </button>
        </div>

        {/* Search & Filters Panel */}
        <div className="editorial-card p-5 rounded space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search form */}
            <form onSubmit={handleSearch} className="relative flex-1 max-w-md font-mono">
              <Search className="w-4 h-4 text-taupe absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search brand, category, color..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded bg-bg border border-hairline text-xs text-ink placeholder-taupe/60 focus:outline-none focus:border-accent transition-colors"
              />
            </form>
          </div>

          {/* Category Chips & Color Filter */}
          <div className="space-y-4 pt-4 border-t border-hairline">
            <CategoryChips />
            <ColorFilter />
          </div>
        </div>

        {/* Asymmetric Masonry Item Grid */}
        {isLoading ? (
          <div className="py-24 flex flex-col items-center justify-center font-mono">
            <Loader2 className="w-6 h-6 text-accent animate-spin mb-3" />
            <p className="text-xs text-taupe">Fetching wardrobe archives...</p>
          </div>
        ) : items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-20 editorial-card rounded text-center flex flex-col items-center justify-center p-8"
          >
            <div className="w-14 h-14 rounded-full bg-bg border border-hairline flex items-center justify-center text-taupe mb-4">
              <Shirt className="w-7 h-7 stroke-[1.5]" />
            </div>
            <h3 className="text-xl font-display font-semibold italic text-ink mb-1">Your wardrobe is empty</h3>
            <p className="font-mono text-xs text-taupe max-w-md mb-6">
              {filters.category || filters.color_name || filters.search
                ? 'No garments match your active filters. Try clearing filters or searching for another tag.'
                : 'Upload your first garment photo to generate background removal, color extraction, and rule-based outfit recommendations!'}
            </p>
            <button
              onClick={() => setIsUploadOpen(true)}
              className="px-6 py-2.5 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest shadow-sm transition-all"
            >
              Upload First Garment
            </button>
          </motion.div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
            <AnimatePresence>
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Upload Modal */}
      {isUploadOpen && <UploadModal onClose={() => setIsUploadOpen(false)} />}
    </div>
  );
}
