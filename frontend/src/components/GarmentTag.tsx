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
      className={`relative group inline-flex flex-col items-center select-none shadow-tag transition-all duration-200 ${
        isUntagged ? 'cursor-pointer hover:scale-105' : ''
      }`}
    >
      {/* Brass Thread / Loop */}
      <div className="w-[1.5px] h-3 bg-brass/70 -mb-[1px]" />

      {/* Swing Tag Body */}
      <div
        className={`relative px-3 py-1.5 rounded-sm text-right font-mono transition-all border ${
          isUntagged
            ? 'bg-bg/95 border-dashed border-brass text-ink hover:border-brass/90'
            : 'bg-[#FAF8F5] border-hairline text-ink'
        }`}
      >
        {/* Punch Hole Notch */}
        <div className="absolute top-1 left-1.5 w-1.5 h-1.5 rounded-full border border-brass/60 bg-bg" />

        {/* Category Label */}
        <div className="pl-2 text-[10px] font-bold uppercase tracking-widest text-brass leading-none">
          {item.category}
        </div>

        {/* Priority Contextual Fact */}
        <div
          className={`pl-2 text-[10px] mt-0.5 leading-none font-medium ${
            isUntagged ? 'text-taupe italic underline decoration-dotted' : 'text-taupe'
          }`}
        >
          {contextualFact}
        </div>
      </div>
    </div>
  );
};
