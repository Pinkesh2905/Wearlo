'use client';

import React from 'react';
import { COLOR_OPTIONS } from '@/lib/constants';
import { useClosetStore } from '@/store/closetStore';
import { RotateCcw } from 'lucide-react';

export const ColorFilter: React.FC = () => {
  const { filters, setColorFilter } = useClosetStore();

  return (
    <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none font-mono text-xs">
      <span className="text-[10px] font-bold uppercase tracking-widest text-taupe mr-1">Colors:</span>
      
      {filters.color_name && (
        <button
          onClick={() => setColorFilter('')}
          className="flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition-colors"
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
            className={`group relative flex items-center justify-center w-8 h-8 sm:w-7 sm:h-7 rounded-full transition-transform duration-200 flex-shrink-0 ${
              isActive ? 'scale-110 ring-2 ring-accent ring-offset-2 ring-offset-bg' : 'hover:scale-105'
            }`}
            title={c.name}
          >
            <span
              className="w-6 h-6 sm:w-5 sm:h-5 rounded-full border border-hairline shadow-sm shrink-0"
              style={{ backgroundColor: c.hex }}
            />
            <span className="absolute -bottom-6 hidden group-hover:block px-1.5 py-0.5 text-[9px] font-mono uppercase bg-ink text-white rounded whitespace-nowrap z-20 pointer-events-none">
              {c.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
