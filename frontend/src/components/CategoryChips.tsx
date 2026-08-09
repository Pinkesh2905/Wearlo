'use client';

import React from 'react';
import { Layers, Shirt, Columns, Sparkles, CloudRain, Footprints, Watch } from 'lucide-react';
import { CATEGORIES } from '@/lib/constants';
import { useClosetStore } from '@/store/closetStore';
import { EditorialTooltip } from '@/components/EditorialTooltip';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Layers,
  Shirt,
  Columns,
  Sparkles,
  CloudRain,
  Footprints,
  Watch,
};

export const CategoryChips: React.FC = () => {
  const { filters, setCategoryFilter } = useClosetStore();

  return (
    <div className="flex items-center space-x-sp-1 overflow-x-auto pb-1 scrollbar-none">
      {CATEGORIES.map((cat) => {
        const isActive = filters.category === cat.value;
        const IconComponent = iconMap[cat.iconName] || Layers;

        return (
          <EditorialTooltip key={cat.value || 'all'} text={cat.explainer} position="bottom">
            <button
              onClick={() => setCategoryFilter(cat.value)}
              className={`px-3.5 py-2 sm:py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-colors duration-200 border min-h-[38px] sm:min-h-[34px] flex items-center justify-center space-x-sp-1 ${
                isActive
                  ? 'bg-accent text-white border-accent'
                  : 'bg-white text-secondary hover:text-ink border-hairline hover:bg-[#F5F5F7]'
              }`}
            >
              <IconComponent className="w-3.5 h-3.5 stroke-[1.75]" />
              <span>{cat.label}</span>
            </button>
          </EditorialTooltip>
        );
      })}
    </div>
  );
};
