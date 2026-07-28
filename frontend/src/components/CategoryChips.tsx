'use client';

import React from 'react';
import { CATEGORIES } from '@/lib/constants';
import { useClosetStore } from '@/store/closetStore';

export const CategoryChips: React.FC = () => {
  const { filters, setCategoryFilter } = useClosetStore();

  return (
    <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
      {CATEGORIES.map((cat) => {
        const isActive = filters.category === cat.value;
        return (
          <button
            key={cat.value || 'all'}
            onClick={() => setCategoryFilter(cat.value)}
            className={`px-4 py-2 sm:py-1.5 rounded text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all duration-200 font-sans border min-h-[38px] sm:min-h-[34px] flex items-center justify-center ${
              isActive
                ? 'bg-accent text-white border-accent shadow-sm'
                : 'bg-surface text-taupe hover:text-ink border-hairline hover:bg-bg'
            }`}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
};
