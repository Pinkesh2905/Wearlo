'use client';

import React from 'react';
import { ClosetItem } from '@/store/closetStore';

interface GarmentTagProps {
  item: ClosetItem;
  onTagClick?: () => void;
}

export const GarmentTag: React.FC<GarmentTagProps> = ({ item, onTagClick }) => {
  const isUntagged = !item.occasion_tags || item.occasion_tags.length === 0;

  // Determine Contextual Fact (Priority: Cost-Per-Wear > Wear Count > Untagged prompt)
  let contextualFact: string | null = null;
  if (item.cost_per_wear_display) {
    contextualFact = `${item.cost_per_wear_display}/wear`;
  } else if (item.wear_count > 0) {
    contextualFact = `Worn ${item.wear_count}x`;
  } else if (isUntagged) {
    contextualFact = 'Tap to tag';
  } else {
    contextualFact = 'Not worn yet';
  }

  return (
    <div
      onClick={(e) => {
        if (isUntagged && onTagClick) {
          e.stopPropagation();
          onTagClick();
        }
      }}
      className={`relative group inline-flex flex-col items-center select-none shadow-xs transition-all duration-200 ${
        isUntagged ? 'cursor-pointer hover:scale-102' : ''
      }`}
    >
      {/* Minimal Loop / Thread */}
      <div className="w-[1px] h-2.5 bg-ink/30 -mb-[1px]" />

      {/* Swing Tag Body */}
      <div
        className={`relative px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-sm text-right transition-all border ${
          isUntagged
            ? 'bg-white border-dashed border-ink/40 text-ink hover:border-ink'
            : 'bg-white border-hairline hover:border-ink/40 text-ink shadow-[0_1px_3px_rgba(0,0,0,0.04)]'
        }`}
      >
        {/* Punch Hole Notch */}
        <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full border border-hairline bg-surface" />

        {/* Category Label */}
        <div className="pl-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-ink leading-none">
          {item.category}
        </div>

        {/* Priority Contextual Fact */}
        <div
          className={`pl-2 text-[9px] sm:text-[11px] mt-1 leading-none font-medium tabular-nums ${
            isUntagged ? 'text-secondary italic underline decoration-dotted' : 'text-secondary'
          }`}
        >
          {contextualFact}
        </div>
      </div>
    </div>
  );
};
