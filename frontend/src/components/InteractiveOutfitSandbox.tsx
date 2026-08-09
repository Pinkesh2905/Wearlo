'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Sun,
  CloudSun,
  Flame,
  Shirt,
  Layers,
  Thermometer,
  ArrowRight,
} from 'lucide-react';

interface GarmentSlot {
  slot: string;
  category: string;
  name: string;
  colorName: string;
  colorHex: string;
  fabric: string;
  image: string;
  ruleExplanation: string;
}

interface OutfitPreset {
  id: string;
  occasion: string;
  weather: string;
  temp: string;
  harmonyScore: number;
  paletteType: string;
  items: GarmentSlot[];
}

const PRESETS: OutfitPreset[] = [
  {
    id: 'casual',
    occasion: 'Weekend Casual',
    weather: 'Partly Cloudy',
    temp: '22°C',
    harmonyScore: 98,
    paletteType: 'Complementary Earth Tones',
    items: [
      {
        slot: '01',
        category: 'Top',
        name: 'Sage Linen Overshirt',
        colorName: 'Sage Olive',
        colorHex: '#6B7E68',
        fabric: '100% French Linen',
        image: '/images/items/linen_overshirt.png',
        ruleExplanation: 'Breathable weave optimized for 19–24°C range',
      },
      {
        slot: '02',
        category: 'Bottom',
        name: 'Dark Indigo Selvedge',
        colorName: 'Raw Navy',
        colorHex: '#1B263B',
        fabric: '13.5oz Kurabo Denim',
        image: '/images/items/raw_denim.png',
        ruleExplanation: 'High contrast anchor with neutral undertone',
      },
      {
        slot: '03',
        category: 'Shoes',
        name: 'Off-White Minimalist Low',
        colorName: 'Warm Cream',
        colorHex: '#EAE6DF',
        fabric: 'Italian Nappa Leather',
        image: '/images/items/leather_sneakers.png',
        ruleExplanation: 'Clean palette lift • CIEDE2000 harmony ΔE < 12',
      },
    ],
  },
  {
    id: 'chilly',
    occasion: 'Chilly Layers',
    weather: 'Overcast & Crisp',
    temp: '15°C',
    harmonyScore: 96,
    paletteType: 'Warm Monochromatic',
    items: [
      {
        slot: '01',
        category: 'Top',
        name: 'Ribbed Merino Knit',
        colorName: 'Oatmeal Beige',
        colorHex: '#D6C7B2',
        fabric: '100% Merino Wool',
        image: '/images/items/wool_sweater.png',
        ruleExplanation: 'Thermal insulation trigger (&lt; 18°C auto-assigned)',
      },
      {
        slot: '02',
        category: 'Bottom',
        name: 'Dark Indigo Selvedge',
        colorName: 'Raw Navy',
        colorHex: '#1B263B',
        fabric: '13.5oz Kurabo Denim',
        image: '/images/items/raw_denim.png',
        ruleExplanation: 'Structured heavy bottom balancing soft knitwear',
      },
      {
        slot: '03',
        category: 'Shoes',
        name: 'Off-White Minimalist Low',
        colorName: 'Warm Cream',
        colorHex: '#EAE6DF',
        fabric: 'Italian Nappa Leather',
        image: '/images/items/leather_sneakers.png',
        ruleExplanation: 'Light focal point keeping silhouette modern',
      },
    ],
  },
  {
    id: 'work',
    occasion: 'Office & Travel',
    weather: 'Sunny & Mild',
    temp: '20°C',
    harmonyScore: 99,
    paletteType: 'Quiet Luxury Analogous',
    items: [
      {
        slot: '01',
        category: 'Top',
        name: 'Sage Linen Overshirt',
        colorName: 'Sage Olive',
        colorHex: '#6B7E68',
        fabric: '100% French Linen',
        image: '/images/items/linen_overshirt.png',
        ruleExplanation: 'Smart-casual collar profile with wrinkle resistance',
      },
      {
        slot: '02',
        category: 'Bottom',
        name: 'Dark Indigo Selvedge',
        colorName: 'Raw Navy',
        colorHex: '#1B263B',
        fabric: '13.5oz Kurabo Denim',
        image: '/images/items/raw_denim.png',
        ruleExplanation: 'Tailored taper fit matching workplace dress codes',
      },
      {
        slot: '03',
        category: 'Shoes',
        name: 'Off-White Minimalist Low',
        colorName: 'Warm Cream',
        colorHex: '#EAE6DF',
        fabric: 'Italian Nappa Leather',
        image: '/images/items/leather_sneakers.png',
        ruleExplanation: 'All-day commuter comfort with clean leather finish',
      },
    ],
  },
];

export const InteractiveOutfitSandbox: React.FC = () => {
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [isLogged, setIsLogged] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);

  const currentPreset = PRESETS[activePresetIndex];

  const handleShuffle = () => {
    setIsShuffling(true);
    setIsLogged(false);
    setTimeout(() => {
      setActivePresetIndex((prev) => (prev + 1) % PRESETS.length);
      setIsShuffling(false);
    }, 280);
  };

  const handleLogWorn = () => {
    setIsLogged(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className="mt-12 sm:mt-16 bg-white border border-hairline rounded-3xl p-sp-3 sm:p-sp-5 lg:p-sp-6 shadow-md relative overflow-hidden"
    >
      {/* Header Bar: Status & Weather */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-hairline pb-4 mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink">
              Live Outfit Engine Sandbox
            </span>
          </div>
          <span className="text-hairline hidden sm:inline">|</span>
          <span className="text-[11px] text-secondary font-medium hidden sm:inline">
            Deterministic rule-based composition
          </span>
        </div>

        {/* Live Weather & Harmony Badge */}
        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-[#F5F5F7] border border-hairline text-xs font-semibold text-ink tabular-nums">
            <CloudSun className="w-3.5 h-3.5 text-accent" />
            <span>{currentPreset.temp} • {currentPreset.weather}</span>
          </span>

          <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-xs font-bold text-accent tabular-nums">
            <Sparkles className="w-3 h-3 text-accent" />
            <span>{currentPreset.harmonyScore}% Match</span>
          </span>
        </div>
      </div>

      {/* Interactive Controls: Occasion Pills + Shuffle Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {PRESETS.map((preset, idx) => {
            const isActive = idx === activePresetIndex;
            return (
              <button
                key={preset.id}
                onClick={() => {
                  setActivePresetIndex(idx);
                  setIsLogged(false);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-200 border ${
                  isActive
                    ? 'bg-ink text-white border-ink shadow-xs scale-100'
                    : 'bg-[#F5F5F7] text-secondary hover:text-ink hover:bg-white border-transparent hover:border-hairline'
                }`}
              >
                {preset.occasion}
              </button>
            );
          })}
        </div>

        <button
          onClick={handleShuffle}
          disabled={isShuffling}
          className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-ink hover:text-white text-ink text-xs font-semibold uppercase tracking-wider transition-all border border-hairline shadow-xs group"
        >
          <RefreshCw className={`w-3.5 h-3.5 transition-transform duration-300 ${isShuffling ? 'rotate-180 text-accent' : 'group-hover:rotate-45'}`} />
          <span>Shuffle Match</span>
        </button>
      </div>

      {/* Garment Slots Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5">
        <AnimatePresence mode="wait">
          {currentPreset.items.map((item) => (
            <motion.div
              key={`${currentPreset.id}-${item.slot}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="bg-[#F5F5F7] border border-hairline rounded-2xl p-4 flex flex-col justify-between space-y-4 hover:border-accent/40 transition-colors group"
            >
              {/* Slot Header */}
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-hairline text-[10px] font-bold uppercase tracking-wider text-ink shadow-2xs">
                  {item.slot} • {item.category}
                </span>

                <div className="flex items-center space-x-1.5">
                  <span
                    className="w-3 h-3 rounded-full border border-black/10 shadow-2xs"
                    style={{ backgroundColor: item.colorHex }}
                    title={item.colorName}
                  />
                  <span className="text-[10px] font-medium text-secondary">{item.colorName}</span>
                </div>
              </div>

              {/* Garment Image Showcase */}
              <div className="aspect-[4/3] bg-white rounded-xl flex items-center justify-center relative overflow-hidden p-3 border border-hairline group-hover:shadow-xs transition-shadow">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                />

                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-xs border border-hairline text-[9px] font-semibold text-secondary uppercase tracking-wider">
                  {item.fabric}
                </span>
              </div>

              {/* Garment Metadata */}
              <div className="space-y-1">
                <div className="font-semibold text-sm text-ink">{item.name}</div>
                <div className="text-[11px] text-secondary leading-relaxed font-sans">
                  {item.ruleExplanation}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Action Footer */}
      <div className="mt-6 pt-4 border-t border-hairline flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2 text-xs text-secondary font-medium">
          <span className="font-serif italic text-base text-ink">{currentPreset.paletteType}</span>
          <span className="text-hairline">•</span>
          <span>Zero third-party AI vision calls</span>
        </div>

        <div>
          {isLogged ? (
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full bg-accent/10 border border-accent/20 text-accent font-semibold text-xs uppercase tracking-wider"
            >
              <CheckCircle2 className="w-4 h-4 text-accent" />
              <span>Logged to Wardrobe Streak 🔥</span>
            </motion.div>
          ) : (
            <button
              onClick={handleLogWorn}
              className="px-6 py-2.5 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-xs hover:shadow-sm flex items-center space-x-2"
            >
              <span>Log as Worn Today</span>
              <Flame className="w-3.5 h-3.5 text-accent" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
