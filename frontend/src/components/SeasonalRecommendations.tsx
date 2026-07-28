'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Sun,
  Snowflake,
  CloudRain,
  Sparkles,
  MapPin,
  ArrowRight,
  Thermometer,
  Shirt,
  Check,
  Compass,
} from 'lucide-react';

export type SeasonType = 'Monsoon' | 'Summer' | 'Autumn' | 'Winter' | 'Spring';

interface RecommendedPlace {
  city: string;
  country: string;
  season: SeasonType;
  seasonBadge: string;
  avgTemp: string;
  weatherDesc: string;
  wardrobeTip: string;
  lat: number;
  lon: number;
}

const SEASONAL_PLACES: RecommendedPlace[] = [
  // Monsoon / Rainy Season (Jun - Sep)
  {
    city: 'Munnar',
    country: 'India',
    season: 'Monsoon',
    seasonBadge: '🌧️ Misty Monsoon Tea Hills',
    avgTemp: '21°C',
    weatherDesc: 'Refreshing Monsoon Showers',
    wardrobeTip: 'Waterproof jackets, quick-dry pants & sturdy boots',
    lat: 10.0889,
    lon: 77.0597,
  },
  {
    city: 'Udaipur',
    country: 'India',
    season: 'Monsoon',
    seasonBadge: '🌧️ Monsoon Palace & Lakes',
    avgTemp: '26°C',
    weatherDesc: 'Romantic Rainy Lake Views',
    wardrobeTip: 'Light trench coats, umbrellas & breathable cotton',
    lat: 24.5854,
    lon: 73.7125,
  },
  {
    city: 'Phuket',
    country: 'Thailand',
    season: 'Monsoon',
    seasonBadge: '🌧️ Tropical Green Season',
    avgTemp: '27°C',
    weatherDesc: 'Warm Tropical Showers & Spas',
    wardrobeTip: 'Rain jackets, moisture-wicking tees & sandals',
    lat: 7.8804,
    lon: 98.3923,
  },
  {
    city: 'Costa Rica',
    country: 'Central America',
    season: 'Monsoon',
    seasonBadge: '🌿 Rainforest Green Season',
    avgTemp: '24°C',
    weatherDesc: 'Lush Rainforest Canopy Rain',
    wardrobeTip: 'Waterproof ponchos, dry-fit tops & hiking shoes',
    lat: 9.7489,
    lon: -83.7534,
  },

  // Summer (Jun - Aug)
  {
    city: 'Amalfi',
    country: 'Italy',
    season: 'Summer',
    seasonBadge: '☀️ Summer Coastal Hotspot',
    avgTemp: '28°C',
    weatherDesc: 'Sunny & Coastal Breezes',
    wardrobeTip: 'Linen button-downs, light dresses & sandals',
    lat: 40.634,
    lon: 14.6027,
  },
  {
    city: 'Santorini',
    country: 'Greece',
    season: 'Summer',
    seasonBadge: '☀️ Sun-Drenched Island',
    avgTemp: '29°C',
    weatherDesc: 'Clear Skies & Warm Waters',
    wardrobeTip: 'Resort wear, sunglasses & breathable cotton',
    lat: 36.3932,
    lon: 25.4615,
  },
  {
    city: 'Bali',
    country: 'Indonesia',
    season: 'Summer',
    seasonBadge: '🌴 Tropical Dry Season',
    avgTemp: '27°C',
    weatherDesc: 'Warm & Tropical Breeze',
    wardrobeTip: 'Casual tees, linen shorts & swimwear',
    lat: -8.4095,
    lon: 115.1889,
  },

  // Autumn (Sep - Nov)
  {
    city: 'Kyoto',
    country: 'Japan',
    season: 'Autumn',
    seasonBadge: '🍂 Autumn Foliage Peak',
    avgTemp: '18°C',
    weatherDesc: 'Crisp & Vibrant Foliage',
    wardrobeTip: 'Trench coats, light knits & loafers',
    lat: 35.0116,
    lon: 135.7681,
  },
  {
    city: 'New York',
    country: 'USA',
    season: 'Autumn',
    seasonBadge: '🍂 Fall Fashion Season',
    avgTemp: '16°C',
    weatherDesc: 'Cool Breezes & Clear Days',
    wardrobeTip: 'Tailored blazers, boots & denim layers',
    lat: 40.7128,
    lon: -74.006,
  },
  {
    city: 'Munich',
    country: 'Germany',
    season: 'Autumn',
    seasonBadge: '🍺 Alpine Fall Festival',
    avgTemp: '14°C',
    weatherDesc: 'Brisk & Sunny Days',
    wardrobeTip: 'Wool sweaters, jackets & scarf layers',
    lat: 48.1351,
    lon: 11.582,
  },

  // Winter (Dec - Feb)
  {
    city: 'Zermatt',
    country: 'Switzerland',
    season: 'Winter',
    seasonBadge: '❄️ Alpine Winter Peak',
    avgTemp: '-2°C',
    weatherDesc: 'Snowy & Crisp Mountain Air',
    wardrobeTip: 'Heavy outerwear, thermal knits & snow boots',
    lat: 46.0207,
    lon: 7.7491,
  },
  {
    city: 'Malé',
    country: 'Maldives',
    season: 'Winter',
    seasonBadge: '🏝️ Winter Sun Escape',
    avgTemp: '28°C',
    weatherDesc: 'Tropical Sunshine',
    wardrobeTip: 'Light linen shorts, polo shirts & sandals',
    lat: 4.1755,
    lon: 73.5093,
  },
  {
    city: 'Niseko',
    country: 'Japan',
    season: 'Winter',
    seasonBadge: '❄️ Powder Snow Season',
    avgTemp: '-5°C',
    weatherDesc: 'Powder Snow & Thermal Onsen',
    wardrobeTip: 'Insulated parkas, fleece layers & beanies',
    lat: 42.8048,
    lon: 140.6874,
  },

  // Spring (Mar - May)
  {
    city: 'Tokyo',
    country: 'Japan',
    season: 'Spring',
    seasonBadge: '🌸 Cherry Blossom Season',
    avgTemp: '17°C',
    weatherDesc: 'Mild & Sakura Season',
    wardrobeTip: 'Light cardigans, sneakers & casual trousers',
    lat: 35.6762,
    lon: 139.6503,
  },
  {
    city: 'Paris',
    country: 'France',
    season: 'Spring',
    seasonBadge: '🌸 Springtime Fashion',
    avgTemp: '16°C',
    weatherDesc: 'Pleasant & Blooming Parks',
    wardrobeTip: 'Trench coats, tailored pants & silk scarves',
    lat: 48.8566,
    lon: 2.3522,
  },
  {
    city: 'Amsterdam',
    country: 'Netherlands',
    season: 'Spring',
    seasonBadge: '🌷 Tulip Season Bloom',
    avgTemp: '15°C',
    weatherDesc: 'Mild & Scenic Canals',
    wardrobeTip: 'Windbreakers, casual knits & comfortable shoes',
    lat: 52.3676,
    lon: 4.9041,
  },
];

const SEASON_TABS: { key: SeasonType; label: string; icon: string }[] = [
  { key: 'Monsoon', label: 'Monsoon / Rainy', icon: '🌧️' },
  { key: 'Summer', label: 'Summer', icon: '☀️' },
  { key: 'Autumn', label: 'Autumn / Fall', icon: '🍂' },
  { key: 'Winter', label: 'Winter', icon: '❄️' },
  { key: 'Spring', label: 'Spring', icon: '🌸' },
];

interface SeasonalRecommendationsProps {
  startDate?: string;
  selectedDestination?: string;
  onSelect: (destinationStr: string, lat: number, lon: number) => void;
}

export const SeasonalRecommendations: React.FC<SeasonalRecommendationsProps> = ({
  startDate,
  selectedDestination,
  onSelect,
}) => {
  // Determine default target season based on startDate or current date
  const getDefaultSeason = (): SeasonType => {
    let month = new Date().getMonth() + 1; // 1-12
    if (startDate) {
      const parts = startDate.split('-');
      if (parts.length === 3) {
        const parsedMonth = parseInt(parts[1], 10);
        if (!isNaN(parsedMonth)) month = parsedMonth;
      }
    }

    if (month >= 6 && month <= 9) return 'Monsoon'; // July/Aug/Sep is Monsoon in tropical & Asian climates
    if (month >= 10 && month <= 11) return 'Autumn';
    if (month === 12 || month === 1 || month === 2) return 'Winter';
    return 'Spring';
  };

  const [activeSeason, setActiveSeason] = useState<SeasonType>(getDefaultSeason());

  useEffect(() => {
    setActiveSeason(getDefaultSeason());
  }, [startDate]);

  const recommendedPlaces = SEASONAL_PLACES.filter(
    (p) => p.season === activeSeason
  );

  return (
    <div className="space-y-4 font-mono">
      {/* Header & Interactive Season Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-3">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-brass" />
          <h3 className="text-[11px] font-bold text-taupe uppercase tracking-widest">
            Best Places to Visit in <strong className="text-ink">{activeSeason}</strong>
          </h3>
        </div>

        {/* Season Selector Tabs */}
        <div className="flex flex-wrap gap-1 text-xs">
          {SEASON_TABS.map((tab) => {
            const isActive = activeSeason === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveSeason(tab.key)}
                className={`px-3 py-1 rounded-md text-[11px] font-mono font-medium transition-all ${
                  isActive
                    ? 'bg-accent text-white font-bold shadow-sm'
                    : 'bg-bg hover:bg-surface text-taupe hover:text-ink border border-hairline'
                }`}
              >
                <span>{tab.icon}</span> <span className="ml-1">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-sans">
        {recommendedPlaces.map((place) => {
          const destStr = `${place.city}, ${place.country}`;
          const isSelected =
            selectedDestination?.toLowerCase() === destStr.toLowerCase();

          return (
            <motion.div
              key={place.city}
              whileHover={{ y: -2 }}
              className={`p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between relative overflow-hidden group ${
                isSelected
                  ? 'bg-surface border-accent shadow-md ring-2 ring-accent/10'
                  : 'bg-surface border-hairline hover:border-taupe/60 hover:bg-bg/40'
              }`}
            >
              {/* Badge Header */}
              <div className="space-y-2 mb-3">
                <span className="text-[10px] font-mono font-bold text-accent bg-accent/10 border border-accent/20 px-2 py-0.5 rounded inline-block">
                  {place.seasonBadge}
                </span>

                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-display font-bold text-base text-ink flex items-center space-x-1.5">
                      <MapPin className="w-4 h-4 text-brass shrink-0" />
                      <span>{destStr}</span>
                    </h4>
                    <div className="flex items-center space-x-2 text-xs text-taupe font-mono mt-0.5">
                      <span className="flex items-center space-x-1 text-ink font-medium">
                        <Thermometer className="w-3.5 h-3.5 text-brass" />
                        <span>{place.avgTemp}</span>
                      </span>
                      <span>•</span>
                      <span>{place.weatherDesc}</span>
                    </div>
                  </div>
                </div>

                {/* Wardrobe Tip */}
                <div className="p-2.5 rounded-lg bg-bg border border-hairline text-xs font-mono text-ink/80 flex items-start space-x-2">
                  <Shirt className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                  <span className="line-clamp-2 text-[11px]">
                    {place.wardrobeTip}
                  </span>
                </div>
              </div>

              {/* Select Button */}
              <button
                type="button"
                onClick={() => onSelect(destStr, place.lat, place.lon)}
                className={`w-full py-2 px-3 rounded-lg text-xs font-mono font-bold uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 ${
                  isSelected
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-bg hover:bg-brass/15 border border-hairline hover:border-brass text-taupe hover:text-ink'
                }`}
              >
                {isSelected ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Selected Destination</span>
                  </>
                ) : (
                  <>
                    <span>Choose This Destination</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
