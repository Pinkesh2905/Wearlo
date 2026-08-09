'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Search,
  X,
  Compass,
  Check,
  Globe,
  Loader2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

interface DestinationMapPickerProps {
  selectedDestination?: string;
  onSelect: (destName: string, lat: number, lon: number) => void;
}

interface PopularLocation {
  name: string;
  country: string;
  lat: number;
  lon: number;
  vibe: string;
}

const POPULAR_LOCATIONS: PopularLocation[] = [
  { name: 'Malé', country: 'Maldives', lat: 4.1755, lon: 73.5093, vibe: 'Tropical Beach' },
  { name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503, vibe: 'Urban & Fashion' },
  { name: 'Paris', country: 'France', lat: 48.8566, lon: 2.3522, vibe: 'Chic Editorial' },
  { name: 'Kyoto', country: 'Japan', lat: 35.0116, lon: 135.7681, vibe: 'Cultural Autumn' },
  { name: 'Amalfi', country: 'Italy', lat: 40.634, lon: 14.6027, vibe: 'Mediterranean Coastal' },
  { name: 'Zermatt', country: 'Switzerland', lat: 46.0207, lon: 7.7491, vibe: 'Alpine Winter' },
  { name: 'New York', country: 'USA', lat: 40.7128, lon: -74.006, vibe: 'Metropolitan Classic' },
  { name: 'Santorini', country: 'Greece', lat: 36.3932, lon: 25.4615, vibe: 'Island Romance' },
];

export const DestinationMapPicker: React.FC<DestinationMapPickerProps> = ({
  selectedDestination = '',
  onSelect,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<{
    name: string;
    lat: number;
    lon: number;
  } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(4);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lon: number }>({
    lat: 48.8566,
    lon: 2.3522,
  });
  const [isResolvingCoord, setIsResolvingCoord] = useState(false);

  // Synchronize when current destination exists
  useEffect(() => {
    if (selectedDestination) {
      const match = POPULAR_LOCATIONS.find(
        (loc) => `${loc.name}, ${loc.country}`.toLowerCase() === selectedDestination.toLowerCase()
      );
      if (match) {
        setSelectedLocation({ name: `${match.name}, ${match.country}`, lat: match.lat, lon: match.lon });
        setMapCenter({ lat: match.lat, lon: match.lon });
      }
    }
  }, [selectedDestination]);

  // Search geocoding via OpenStreetMap Nominatim
  const handleSearch = async (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery
        )}&limit=5`
      );
      const data = await res.json();
      setSearchResults(data);
    } catch {
      // Error handling
    } finally {
      setIsSearching(false);
    }
  };

  // Reverse geocode when map coordinates are clicked
  const handleMapClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const latDelta = (0.5 - y / rect.height) * (180 / Math.pow(2, zoomLevel));
    const lonDelta = (x / rect.width - 0.5) * (360 / Math.pow(2, zoomLevel));

    const clickedLat = Math.min(85, Math.max(-85, mapCenter.lat + latDelta));
    const clickedLon = Math.min(180, Math.max(-180, mapCenter.lon + lonDelta));

    setIsResolvingCoord(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${clickedLat}&lon=${clickedLon}&zoom=10`
      );
      const data = await res.json();

      let placeName = '';
      if (data.address) {
        const city =
          data.address.city ||
          data.address.town ||
          data.address.village ||
          data.address.county ||
          data.address.state;
        const country = data.address.country;
        if (city && country) {
          placeName = `${city}, ${country}`;
        } else if (data.display_name) {
          const parts = data.display_name.split(',');
          placeName = parts.slice(0, 2).join(',').trim();
        }
      }

      if (!placeName) {
        placeName = `${clickedLat.toFixed(2)}°, ${clickedLon.toFixed(2)}°`;
      }

      setSelectedLocation({
        name: placeName,
        lat: clickedLat,
        lon: clickedLon,
      });
      setMapCenter({ lat: clickedLat, lon: clickedLon });
      onSelect(placeName, clickedLat, clickedLon);
    } catch {
      const fallbackName = `${clickedLat.toFixed(2)}°, ${clickedLon.toFixed(2)}°`;
      setSelectedLocation({
        name: fallbackName,
        lat: clickedLat,
        lon: clickedLon,
      });
      onSelect(fallbackName, clickedLat, clickedLon);
    } finally {
      setIsResolvingCoord(false);
    }
  };

  const handleSelectSearchResult = (result: any) => {
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);

    const displayNameParts = result.display_name.split(',');
    const city = displayNameParts[0].trim();
    const country = displayNameParts[displayNameParts.length - 1].trim();
    const name = `${city}, ${country}`;

    setSelectedLocation({ name, lat, lon });
    setMapCenter({ lat, lon });
    setSearchResults([]);
    setSearchQuery('');
    onSelect(name, lat, lon);
  };

  return (
    <div className="w-full bg-white rounded-2xl overflow-hidden border border-hairline shadow-xs font-sans text-ink">
      {/* Header */}
      <div className="p-sp-3 sm:p-sp-4 border-b border-hairline flex items-center justify-between">
        <div className="flex items-center space-x-sp-1.5">
          <div className="w-8 h-8 rounded-full bg-[#F5F5F7] border border-hairline flex items-center justify-center text-ink">
            <Compass className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm sm:text-base text-ink tracking-tight">
              Interactive Destination Map
            </h3>
            <p className="text-xs text-secondary">
              Search, click anywhere on the map, or pick a curated travel hotspot.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="flex flex-col md:flex-row overflow-hidden">
        {/* Left Sidebar / Search & Quick Picks */}
        <div className="w-full md:w-80 p-sp-3 border-b md:border-b-0 md:border-r border-hairline bg-[#F5F5F7] space-y-sp-3 overflow-y-auto">
          {/* Search Input */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-secondary uppercase tracking-wide">
              Search City or Region
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-secondary absolute left-3 top-3" />
              <input
                type="text"
                placeholder="e.g. Paris, Kyoto, Malé"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch(e);
                  }
                }}
                className="w-full pl-8 pr-8 py-2 rounded-xl bg-white border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:outline-none focus:border-ink transition-colors"
              />
              {isSearching && (
                <Loader2 className="w-3.5 h-3.5 text-ink animate-spin absolute right-3 top-3" />
              )}
            </div>
          </div>

          {/* Search Results Dropdown */}
          {searchResults.length > 0 && (
            <div className="bg-white rounded-xl border border-hairline shadow-xs p-2 space-y-1 text-xs">
              <span className="text-[10px] font-semibold text-secondary uppercase tracking-wider block px-2 py-1">
                Matching Locations
              </span>
              {searchResults.map((r, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSearchResult(r)}
                  className="w-full text-left p-2 rounded-lg hover:bg-[#F5F5F7] transition-colors flex items-start space-x-2 text-ink"
                >
                  <MapPin className="w-3.5 h-3.5 text-ink shrink-0 mt-0.5" />
                  <span className="line-clamp-2 text-xs">
                    {r.display_name}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Curated Hotspots */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-secondary uppercase tracking-wide block">
              Featured Destinations
            </span>
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
              {POPULAR_LOCATIONS.map((loc) => {
                const isSelected =
                  selectedLocation &&
                  selectedLocation.name === `${loc.name}, ${loc.country}`;
                return (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => {
                      const fullLocName = `${loc.name}, ${loc.country}`;
                      setSelectedLocation({
                        name: fullLocName,
                        lat: loc.lat,
                        lon: loc.lon,
                      });
                      setMapCenter({ lat: loc.lat, lon: loc.lon });
                      onSelect(fullLocName, loc.lat, loc.lon);
                    }}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-white border-ink text-ink font-semibold shadow-xs'
                        : 'bg-white border-hairline text-ink hover:border-secondary hover:bg-[#F5F5F7]'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-1.5 text-xs font-semibold">
                        <MapPin className="w-3.5 h-3.5 text-secondary" />
                        <span>
                          {loc.name}, {loc.country}
                        </span>
                      </div>
                      <span className="text-[10px] text-secondary block">
                        {loc.vibe}
                      </span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-ink" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Section: Interactive Canvas/OpenStreetMap Interactive Area */}
        <div className="flex-1 relative bg-[#F5F5F7] min-h-[280px] sm:min-h-[360px] overflow-hidden group">
          <div
            onClick={handleMapClick}
            className="absolute inset-0 cursor-crosshair transition-transform duration-300"
          >
            <iframe
              title="Interactive Map"
              className="w-full h-full border-none opacity-90 pointer-events-auto"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                mapCenter.lon - 30 / Math.pow(2, zoomLevel - 1)
              }%2C${mapCenter.lat - 15 / Math.pow(2, zoomLevel - 1)}%2C${
                mapCenter.lon + 30 / Math.pow(2, zoomLevel - 1)
              }%2C${
                mapCenter.lat + 15 / Math.pow(2, zoomLevel - 1)
              }&layer=mapnik&marker=${mapCenter.lat}%2C${mapCenter.lon}`}
            />
          </div>

          {/* Map Controls */}
          <div className="absolute top-4 right-4 z-10 flex flex-col space-y-1 bg-white border border-hairline rounded-xl shadow-xs p-1">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(z + 1, 12))}
              className="p-1.5 text-secondary hover:text-ink hover:bg-[#F5F5F7] rounded-lg transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(z - 1, 2))}
              className="p-1.5 text-secondary hover:text-ink hover:bg-[#F5F5F7] rounded-lg transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMapCenter({ lat: 48.8566, lon: 2.3522 });
                setZoomLevel(4);
              }}
              className="p-1.5 text-secondary hover:text-ink hover:bg-[#F5F5F7] rounded-lg transition-colors"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Instruction Overlay Banner */}
          <div className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-xs border border-hairline rounded-full px-3 py-1 text-[11px] text-ink shadow-xs flex items-center space-x-1.5 font-medium">
            <Globe className="w-3.5 h-3.5 text-secondary" />
            <span>Click anywhere on map to pin coordinates</span>
          </div>

          {/* Loading Indicator for Geocoding */}
          {isResolvingCoord && (
            <div className="absolute bottom-4 left-4 z-10 bg-white border border-hairline rounded-full px-3 py-1.5 text-xs text-ink shadow-xs flex items-center space-x-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-ink" />
              <span>Resolving location...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
