'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Search,
  X,
  Compass,
  Check,
  Globe,
  Loader2,
  Navigation,
  Sparkles,
  Map as MapIcon,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

interface DestinationMapPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDestination: (cityCountry: string, lat?: number, lon?: number) => void;
  currentDestination?: string;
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
  isOpen,
  onClose,
  onSelectDestination,
  currentDestination = '',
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
    if (currentDestination) {
      const match = POPULAR_LOCATIONS.find(
        (loc) => `${loc.name}, ${loc.country}`.toLowerCase() === currentDestination.toLowerCase()
      );
      if (match) {
        setSelectedLocation({ name: `${match.name}, ${match.country}`, lat: match.lat, lon: match.lon });
        setMapCenter({ lat: match.lat, lon: match.lon });
      }
    }
  }, [currentDestination]);

  // Search geocoding via OpenStreetMap Nominatim
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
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

    // Convert click coordinates to lat/lon approximation based on center and zoom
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
    } catch {
      setSelectedLocation({
        name: `${clickedLat.toFixed(2)}°, ${clickedLon.toFixed(2)}°`,
        lat: clickedLat,
        lon: clickedLon,
      });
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
  };

  const handleConfirmSelection = () => {
    if (selectedLocation) {
      onSelectDestination(selectedLocation.name, selectedLocation.lat, selectedLocation.lon);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/70 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="w-full max-w-4xl bg-bg rounded-2xl overflow-hidden border border-hairline shadow-2xl relative flex flex-col max-h-[90vh]"
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-6 bg-surface border-b border-hairline flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-ink">
                Interactive Travel Location Map
              </h2>
              <p className="font-mono text-xs text-taupe">
                Search, click anywhere on the map grid, or pick a curated travel hotspot.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-taupe hover:text-ink rounded-lg bg-bg border border-hairline transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left Sidebar / Search & Quick Picks */}
          <div className="w-full md:w-80 p-4 border-b md:border-b-0 md:border-r border-hairline bg-surface/50 space-y-4 overflow-y-auto font-mono">
            {/* Search Input */}
            <form onSubmit={handleSearch} className="space-y-2">
              <label className="block text-[10px] font-bold text-taupe uppercase tracking-widest">
                Search City or Region
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-taupe absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="e.g. Paris, Kyoto, Malé"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-8 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink placeholder-taupe/60 focus:outline-none focus:border-accent"
                />
                {isSearching && (
                  <Loader2 className="w-3.5 h-3.5 text-accent animate-spin absolute right-3 top-3" />
                )}
              </div>
            </form>

            {/* Search Results Dropdown */}
            {searchResults.length > 0 && (
              <div className="bg-surface rounded-lg border border-hairline shadow-md p-2 space-y-1 text-xs">
                <span className="text-[10px] font-bold text-brass uppercase tracking-wider block px-2 py-1">
                  Matching Locations
                </span>
                {searchResults.map((r, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSearchResult(r)}
                    className="w-full text-left p-2 rounded hover:bg-bg transition-colors flex items-start space-x-2 text-ink"
                  >
                    <MapPin className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                    <span className="line-clamp-2 text-[11px] font-mono">
                      {r.display_name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Curated Hotspots */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-taupe uppercase tracking-widest block">
                Featured Destinations
              </span>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {POPULAR_LOCATIONS.map((loc) => {
                  const isSelected =
                    selectedLocation &&
                    selectedLocation.name === `${loc.name}, ${loc.country}`;
                  return (
                    <button
                      key={loc.name}
                      type="button"
                      onClick={() => {
                        setSelectedLocation({
                          name: `${loc.name}, ${loc.country}`,
                          lat: loc.lat,
                          lon: loc.lon,
                        });
                        setMapCenter({ lat: loc.lat, lon: loc.lon });
                      }}
                      className={`w-full p-2.5 rounded-lg border text-left transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-accent/10 border-accent text-accent font-bold shadow-sm'
                          : 'bg-surface border-hairline text-ink hover:border-taupe hover:bg-bg/50'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-1.5 text-xs font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-brass" />
                          <span>
                            {loc.name}, {loc.country}
                          </span>
                        </div>
                        <span className="text-[10px] text-taupe block">
                          {loc.vibe}
                        </span>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-accent" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Section: Interactive Canvas/OpenStreetMap Interactive Area */}
          <div className="flex-1 relative bg-[#e5e3df] min-h-[320px] sm:min-h-[420px] overflow-hidden group">
            {/* Map Canvas Background */}
            <div
              onClick={handleMapClick}
              className="absolute inset-0 cursor-crosshair transition-transform duration-300"
              style={{
                backgroundImage: `url('https://tile.openstreetmap.org/${zoomLevel}/${Math.floor(
                  ((mapCenter.lon + 180) / 360) * Math.pow(2, zoomLevel)
                )}/${Math.floor(
                  ((1 -
                    Math.log(
                      Math.tan((mapCenter.lat * Math.PI) / 180) +
                        1 / Math.cos((mapCenter.lat * Math.PI) / 180)
                    ) /
                      Math.PI) /
                    2) *
                    Math.pow(2, zoomLevel)
                )}.png')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            >
              {/* Tile Overlay with OpenStreetMap Imagery */}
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
            <div className="absolute top-4 right-4 z-10 flex flex-col space-y-1 bg-surface border border-hairline rounded-lg shadow-lg p-1 font-mono">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(z + 1, 12))}
                className="p-2 text-taupe hover:text-ink hover:bg-bg rounded transition-colors"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(z - 1, 2))}
                className="p-2 text-taupe hover:text-ink hover:bg-bg rounded transition-colors"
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
                className="p-2 text-taupe hover:text-ink hover:bg-bg rounded transition-colors"
                title="Reset View"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Instruction Overlay Banner */}
            <div className="absolute top-4 left-4 z-10 bg-surface/90 backdrop-blur-sm border border-hairline rounded-lg px-3 py-1.5 text-[11px] font-mono text-ink shadow-md flex items-center space-x-2">
              <Globe className="w-3.5 h-3.5 text-accent animate-pulse" />
              <span>Click anywhere on map to pin custom coordinates</span>
            </div>

            {/* Loading Indicator for Geocoding */}
            {isResolvingCoord && (
              <div className="absolute bottom-4 left-4 z-10 bg-surface border border-hairline rounded-lg px-3 py-2 text-xs font-mono text-accent shadow-lg flex items-center space-x-2">
                <Loader2 className="w-4 h-4 animate-spin text-accent" />
                <span>Resolving location details...</span>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer with Selected Location Summary */}
        <div className="p-4 sm:p-6 bg-surface border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-mono">
          <div>
            <span className="text-[10px] font-bold text-taupe uppercase tracking-widest block">
              Selected Location
            </span>
            {selectedLocation ? (
              <div className="flex items-center space-x-2 text-ink font-semibold text-sm">
                <MapPin className="w-4 h-4 text-brass" />
                <span>{selectedLocation.name}</span>
                <span className="text-[10px] text-taupe bg-bg border border-hairline px-2 py-0.5 rounded font-mono">
                  {selectedLocation.lat.toFixed(3)}°, {selectedLocation.lon.toFixed(3)}°
                </span>
              </div>
            ) : (
              <span className="text-xs text-taupe italic">
                No location pinned yet. Click map or select a hotspot above.
              </span>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-hairline text-taupe hover:text-ink text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedLocation}
              onClick={handleConfirmSelection}
              className="px-6 py-2.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md flex items-center space-x-2"
            >
              <Check className="w-4 h-4" />
              <span>Use This Destination</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
