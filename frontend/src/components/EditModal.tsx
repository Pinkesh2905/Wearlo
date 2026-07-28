'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Save, Loader2, Sparkles } from 'lucide-react';
import { FIXED_TAXONOMY, COLOR_OPTIONS, OCCASIONS, Occasion, SEASONS, Season } from '@/lib/constants';
import { ClosetItem, useClosetStore } from '@/store/closetStore';

interface EditModalProps {
  item: ClosetItem;
  onClose: () => void;
}

export const EditModal: React.FC<EditModalProps> = ({ item, onClose }) => {
  const [category, setCategory] = useState(item.category);
  const [colorName, setColorName] = useState(item.color_name || 'Black');
  const [dominantColor, setDominantColor] = useState(item.dominant_color || '#000000');
  const [occasionTags, setOccasionTags] = useState<Occasion[]>((item.occasion_tags as Occasion[]) || []);
  const [seasonTags, setSeasonTags] = useState<Season[]>((item.season_tags as Season[]) || []);
  const [brand, setBrand] = useState(item.brand || '');
  const [price, setPrice] = useState(item.purchase_price || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { updateItem } = useClosetStore();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      await updateItem(item.id, {
        category,
        color_name: colorName,
        dominant_color: dominantColor,
        occasion_tags: occasionTags,
        season_tags: seasonTags,
        brand,
        purchase_price: price || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update item.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleColorSelect = (cName: string, hex: string) => {
    setColorName(cName);
    setDominantColor(hex);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4 bg-ink/60 backdrop-blur-xs">
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="w-full max-w-lg bg-bg rounded-t-2xl md:rounded-xl overflow-hidden border-t md:border border-hairline shadow-2xl relative flex flex-col max-h-[92vh] md:max-h-[85vh] my-0 md:my-auto pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pb-0"
      >
        {/* Mobile drag handle */}
        <div className="w-10 h-1 bg-hairline rounded-full mx-auto my-2 md:hidden shrink-0" />
        {/* Header */}
        <div className="p-4 sm:p-5 bg-surface/50 border-b border-hairline flex items-center justify-between shrink-0">
          <h2 className="text-xl sm:text-2xl font-display font-semibold italic text-ink">
            Edit Garment Details
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-taupe hover:text-ink rounded bg-surface border border-hairline transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 font-mono">
          {error && (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 font-mono text-xs">
              {error}
            </div>
          )}

        {/* AI Suggestion Banners */}
          {item.ai_suggested_category && item.ai_suggested_category !== category && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-accent/5 border border-accent/20 mb-1">
              <div className="flex items-center space-x-2 text-xs font-mono text-ink">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>
                  AI suggests: <strong className="text-accent capitalize">{item.ai_suggested_category}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCategory(item.ai_suggested_category as string)}
                className="text-[10px] font-bold text-accent hover:text-accent-hover uppercase tracking-wider bg-accent/10 hover:bg-accent/20 px-2.5 py-1 rounded transition-colors"
              >
                Apply
              </button>
            </div>
          )}
          {item.ai_suggested_occasions && item.ai_suggested_occasions.length > 0 && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-brass/5 border border-brass/20 mb-1">
              <div className="flex items-center space-x-2 text-xs font-mono text-ink">
                <Sparkles className="w-4 h-4 text-brass" />
                <span>
                  AI suggests occasions: <strong className="text-brass">{item.ai_suggested_occasions.join(', ')}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOccasionTags(item.ai_suggested_occasions as Occasion[])}
                className="text-[10px] font-bold text-brass hover:text-brass/80 uppercase tracking-wider bg-brass/10 hover:bg-brass/20 px-2.5 py-1 rounded transition-colors"
              >
                Apply
              </button>
            </div>
          )}

        <form onSubmit={handleSave} className="space-y-4 font-mono">
          {/* Category */}
          <div>
            <label className="block text-[10px] font-bold text-taupe mb-2 uppercase tracking-widest">
              Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {FIXED_TAXONOMY.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`py-2 px-2.5 rounded text-xs font-semibold border font-sans uppercase tracking-wider ${
                    category === cat.value
                      ? 'bg-accent text-white border-accent shadow-sm'
                      : 'bg-surface text-taupe hover:text-ink border-hairline'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Occasion Tags Multi-Select */}
          <div>
            <label className="block text-[10px] font-bold text-taupe mb-2 uppercase tracking-widest">
              Occasion Tags
            </label>
            <div className="flex flex-wrap gap-2 font-sans">
              {OCCASIONS.map((occ) => {
                const isSelected = occasionTags.includes(occ);
                return (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setOccasionTags(occasionTags.filter((o) => o !== occ));
                      } else {
                        setOccasionTags([...occasionTags, occ]);
                      }
                    }}
                    className={`py-1.5 px-3 rounded text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'bg-brass/15 text-brass border-brass'
                        : 'bg-surface text-taupe hover:text-ink border-hairline hover:bg-bg'
                    }`}
                  >
                    {occ}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Season Tags Multi-Select */}
          <div>
            <label className="block text-[10px] font-bold text-taupe mb-2 uppercase tracking-widest">
              Season Tags
            </label>
            <div className="flex flex-wrap gap-2 font-sans">
              {SEASONS.map((season) => {
                const isSelected = seasonTags.includes(season);
                return (
                  <button
                    key={season}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSeasonTags(seasonTags.filter((s) => s !== season));
                      } else {
                        setSeasonTags([...seasonTags, season]);
                      }
                    }}
                    className={`py-1.5 px-3 rounded text-xs font-semibold border transition-all ${
                      isSelected
                        ? 'bg-accent text-white border-accent shadow-sm'
                        : 'bg-surface text-taupe hover:text-ink border-hairline hover:bg-bg'
                    }`}
                  >
                    {season}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-[10px] font-bold text-taupe mb-2 uppercase tracking-widest">
              Color Tag ({colorName})
            </label>
            <div className="grid grid-cols-6 gap-2">
              {COLOR_OPTIONS.map((c) => {
                const isSelected = colorName.toLowerCase() === c.name.toLowerCase();
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleColorSelect(c.name, c.hex)}
                    className={`h-8 rounded flex items-center justify-center border transition-all ${
                      isSelected ? 'ring-2 ring-accent border-accent scale-105' : 'border-hairline hover:border-taupe'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    title={c.name}
                  />
                );
              })}
            </div>
          </div>

          {/* Brand & Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-taupe mb-1 uppercase tracking-widest">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface border border-hairline text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-taupe mb-1 uppercase tracking-widest">Purchase Price ($)</label>
              <input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 rounded bg-surface border border-hairline text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-xs font-sans font-semibold text-taupe hover:text-ink border border-hairline bg-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded bg-accent hover:bg-accent-hover text-white font-sans font-bold text-xs uppercase tracking-widest transition-all flex items-center space-x-2 shadow-sm"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </form>
        </div>
      </motion.div>
    </div>
  );
};
