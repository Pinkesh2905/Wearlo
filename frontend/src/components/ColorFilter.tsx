'use client';

import React from 'react';
import { COLOR_OPTIONS } from '@/lib/constants';
import { useClosetStore } from '@/store/closetStore';
import { RotateCcw } from 'lucide-react';

export const ColorFilter: React.FC = () => {
  const { filters, setColorFilter } = useClosetStore();

  return (
    <div className="flex items-center space-x-sp-1 overflow-x-auto pb-1 scrollbar-none text-xs">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-secondary mr-1">Colors:</span>
      
      {filters.color_name && (
        <button
          onClick={() => setColorFilter('')}
          className="flex items-center space-x-sp-1 px-2.5 py-1 rounded-full text-xs bg-[#F5F5F7] text-secondary hover:text-ink border border-hairline transition-colors"
          title="Clear color filter"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Clear</span>
        </button>
      )}

      {COLOR_OPTIONS.map((c) => {
        const isActive = filters.color_name.toLowerCase() === c.name.toLowerCase();
        return (
          <button
            key={c.name}
            onClick={() => setColorFilter(isActive ? '' : c.name)}
            className={`group relative flex items-center justify-center w-7 h-7 sm:w-6 sm:h-6 rounded-full transition-transform duration-200 flex-shrink-0 ${
              isActive ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-white' : 'hover:scale-105'
            }`}
            title={c.name}
          >
            <span
              className="w-5 h-5 sm:w-4.5 sm:h-4.5 rounded-full border border-hairline shrink-0"
              style={{ backgroundColor: c.hex }}
            />
            <span className="absolute -bottom-6 hidden group-hover:block px-1.5 py-0.5 text-[10px] uppercase font-semibold bg-ink text-white rounded whitespace-nowrap z-20 pointer-events-none shadow-xs">
              {c.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
