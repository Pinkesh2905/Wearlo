'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import { X, UploadCloud, Loader2, Sparkles } from 'lucide-react';
import { FIXED_TAXONOMY, OCCASIONS, Occasion, SEASONS, Season } from '@/lib/constants';
import { useClosetStore } from '@/store/closetStore';

interface UploadModalProps {
  onClose: () => void;
}

export const UploadModal: React.FC<UploadModalProps> = ({ onClose }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('top');
  const [occasionTags, setOccasionTags] = useState<Occasion[]>([]);
  const [seasonTags, setSeasonTags] = useState<Season[]>([]);
  const [brand, setBrand] = useState<string>('');
  const [price, setPrice] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { uploadItem, fetchItems } = useClosetStore();

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selected = acceptedFiles[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    maxFiles: 1,
  });

  const extractErrorMessage = (err: any): string => {
    if (!err.response?.data) return 'Upload failed. Please check your connection and try again.';
    const data = err.response.data;
    if (typeof data === 'string') return data;
    if (data.detail) return data.detail;
    if (typeof data === 'object') {
      const messages: string[] = [];
      for (const [key, val] of Object.entries(data)) {
        const label = key.replace(/_/g, ' ');
        if (Array.isArray(val)) {
          messages.push(`${label}: ${val.join(', ')}`);
        } else if (typeof val === 'string') {
          messages.push(`${label}: ${val}`);
        }
      }
      if (messages.length > 0) return messages.join(' | ');
    }
    return 'Upload failed. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an image to upload.');
      return;
    }
    if (!category) {
      setError('Please select a category.');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('original_image', file);
      formData.append('category', category);
      formData.append('occasion_tags', JSON.stringify(occasionTags));
      formData.append('season_tags', JSON.stringify(seasonTags));
      if (brand) formData.append('brand', brand);
      if (price) formData.append('purchase_price', price);

      await uploadItem(formData);
      
      // Refresh items list
      fetchItems();
      onClose();

      // Set up a short polling check to catch when background removal completes
      const pollInterval = setInterval(async () => {
        await fetchItems();
      }, 3000);

      // Stop polling after 15 seconds
      setTimeout(() => clearInterval(pollInterval), 15000);

    } catch (err: any) {
      setError(extractErrorMessage(err));
    } finally {
      setIsUploading(false);
    }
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
          <div>
            <div className="flex items-center space-x-sp-1 text-secondary text-[11px] uppercase tracking-wide mb-0.5 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span>Archival Cataloging</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight">
              Upload Closet Item
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-secondary hover:text-ink rounded-full bg-[#F5F5F7] border border-hairline transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-sp-3 sm:p-sp-4 space-y-sp-3 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-sp-3">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border border-dashed rounded-xl p-sp-4 text-center cursor-pointer transition-all duration-200 ${
              isDragActive
                ? 'border-ink bg-[#F5F5F7]'
                : preview
                ? 'border-hairline bg-white'
                : 'border-hairline hover:border-secondary bg-[#F5F5F7]'
            }`}
          >
            <input {...getInputProps()} />

            {preview ? (
              <div className="relative aspect-square max-h-48 mx-auto flex items-center justify-center">
                <img src={preview} alt="Upload preview" className="max-h-full max-w-full object-contain rounded-lg" />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setPreview(null);
                  }}
                  className="absolute top-2 right-2 p-1.5 bg-black text-white rounded-full hover:bg-red-600 transition-colors shadow-sm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center py-sp-3">
                <div className="w-10 h-10 rounded-full bg-white border border-hairline flex items-center justify-center text-ink mb-3 shadow-xs">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-ink">
                  {isDragActive ? 'Drop garment photo here' : 'Drag & drop garment photo'}
                </p>
                <p className="text-xs text-secondary mt-1">Supports PNG, JPG, WEBP</p>
              </div>
            )}
          </div>

          {/* Category Chips Selection */}
          <div>
            <label className="block text-[11px] font-semibold text-secondary mb-2 uppercase tracking-wide">
              Category <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-sp-1">
              {FIXED_TAXONOMY.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors border uppercase tracking-wider ${
                    category === cat.value
                      ? 'bg-ink text-white border-ink'
                      : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline hover:bg-white'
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
                        : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline hover:bg-white'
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
                        : 'bg-[#F5F5F7] text-secondary hover:text-ink border-hairline hover:bg-white'
                    }`}
                  >
                    {season}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Brand & Price optional fields */}
          <div className="grid grid-cols-2 gap-sp-2">
            <div>
              <label className="block text-[11px] font-semibold text-secondary mb-1 uppercase tracking-wide">
                Brand (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Zara, Nike"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:bg-white focus:outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-secondary mb-1 uppercase tracking-wide">
                Price (optional)
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g. 59.99"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F5F5F7] border border-hairline text-xs text-ink placeholder:text-secondary/60 focus:bg-white focus:outline-none focus:border-ink tabular-nums"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isUploading}
            className="w-full py-3 rounded-full bg-ink hover:bg-black text-white font-semibold text-xs uppercase tracking-wider transition-colors duration-200 flex items-center justify-center space-x-sp-1 shadow-sm"
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing & Cataloging...</span>
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" />
                <span>Add to Wardrobe</span>
              </>
            )}
          </button>
        </form>
        </div>
      </motion.div>
    </div>
  );
};
