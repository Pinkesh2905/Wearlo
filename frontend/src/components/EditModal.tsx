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
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-sp-3 bg-black/40 backdrop-blur-xs">
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', damping: 30, stiffness: 200 }}
        className="w-full max-w-lg bg-white rounded-t-2xl md:rounded-2xl overflow-hidden border-t md:border border-hairline shadow-2xl relative flex flex-col max-h-[92vh] md:max-h-[85vh] my-0 md:my-auto pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:pb-0"
      >
        {/* Mobile drag handle */}
        <div className="w-10 h-1 bg-hairline rounded-full mx-auto my-2 md:hidden shrink-0" />
        {/* Header */}
        <div className="p-sp-3 sm:p-sp-4 border-b border-hairline flex items-center justify-between shrink-0">
          <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
            Edit Garment Details
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-secondary hover:text-ink rounded-full bg-[#F5F5F7] border border-hairline transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-sp-3 sm:p-sp-4 space-y-sp-3 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {error}
            </div>
          )}

          {/* AI Suggestion Banners */}
          {item.ai_suggested_category && item.ai_suggested_category !== category && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-accent/5 border border-accent/20 mb-1">
              <div className="flex items-center space-x-sp-1 text-xs text-ink">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>
                  AI suggests: <strong className="text-accent capitalize">{item.ai_suggested_category}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCategory(item.ai_suggested_category as string)}
                className="text-xs font-semibold text-accent hover:text-accent-hover uppercase tracking-wider bg-accent/10 hover:bg-accent/20 px-2.5 py-1 rounded-full transition-colors"
              >
                Apply
              </button>
            </div>
          )}
          {item.ai_suggested_occasions && item.ai_suggested_occasions.length > 0 && (
            <div className="flex items-center justify-between p-3 rounded-lg bg-accent/5 border border-accent/20 mb-1">
              <div className="flex items-center space-x-sp-1 text-xs text-ink">
                <Sparkles className="w-4 h-4 text-accent" />
                <span>
                  AI suggests occasions: <strong className="text-accent">{item.ai_suggested_occasions.join(', ')}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOccasionTags(item.ai_suggested_occasions as Occasion[])}
                className="text-xs font-semibold text-accent hover:text-accent-hover uppercase tracking-wider bg-accent/10 hover:bg-accent/20 px-2.5 py-1 rounded-full transition-colors"
              >
                Apply
              </button>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-sp-3">
            {/* Category */}
            <div>
              <label className="block text-[11px] font-semibold text-secondary mb-2 uppercase tracking-wide">
                Category
              </label>
              <div className="grid grid-cols-3 gap-sp-1">
                {FIXED_TAXONOMY.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-semibold border uppercase tracking-wider transition-colors ${
                      category === cat.value
                        ? 'bg-ink text-white border-ink'
                        : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Occasion Tags Multi-Select */}
            <div>
              <label className="block text-[11px] font-semibold text-secondary mb-2 uppercase tracking-wide">
                Occasion Tags
              </label>
              <div className="flex flex-wrap gap-sp-1">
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
                      className={`py-1.5 px-3 rounded-full text-xs font-semibold border transition-colors ${
                        isSelected
                          ? 'bg-ink text-white border-ink'
                          : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline'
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
              <label className="block text-[11px] font-semibold text-secondary mb-2 uppercase tracking-wide">
                Season Tags
              </label>
              <div className="flex flex-wrap gap-sp-1">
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
                      className={`py-1.5 px-3 rounded-full text-xs font-semibold border transition-colors ${
                        isSelected
                          ? 'bg-ink text-white border-ink'
                          : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline'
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
              <label className="block text-[11px] font-semibold text-secondary mb-2 uppercase tracking-wide">
                Color Tag ({colorName})
              </label>
              <div className="grid grid-cols-6 gap-sp-1">
                {COLOR_OPTIONS.map((c) => {
                  const isSelected = colorName.toLowerCase() === c.name.toLowerCase();
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => handleColorSelect(c.name, c.hex)}
                      className={`h-8 rounded-lg flex items-center justify-center border transition-all ${
                        isSelected ? 'ring-2 ring-ink border-ink scale-105' : 'border-hairline hover:border-secondary'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  );
                })}
              </div>
            </div>

            {/* Brand & Price */}
            <div className="grid grid-cols-2 gap-sp-2">
              <div>
                <label className="block text-[11px] font-semibold text-secondary mb-1 uppercase tracking-wide">Brand</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink focus:bg-white focus:outline-none focus:border-ink transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-secondary mb-1 uppercase tracking-wide">Purchase Price ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink focus:bg-white focus:outline-none focus:border-ink transition-colors tabular-nums"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-sp-2 flex items-center justify-end space-x-sp-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full text-xs font-semibold text-secondary hover:text-ink border border-hairline bg-white hover:bg-[#F5F5F7] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors flex items-center space-x-sp-1"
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
