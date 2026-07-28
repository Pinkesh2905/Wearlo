'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Edit2, Trash2, Shirt } from 'lucide-react';
import { ClosetItem, useClosetStore } from '@/store/closetStore';
import { EditModal } from './EditModal';
import { GarmentTag } from './GarmentTag';

interface ItemCardProps {
  item: ClosetItem;
}

export const ItemCard: React.FC<ItemCardProps> = ({ item }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { deleteItem } = useClosetStore();

  const rawImage = item.processed_image_url || item.original_image_url;
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
  const displayImage = rawImage ? (rawImage.startsWith('http') ? rawImage : `${API_URL}${rawImage}`) : null;
  const isProcessing = item.processing_status === 'pending' || item.processing_status === 'processing';

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this item?')) {
      setIsDeleting(true);
      try {
        await deleteItem(item.id);
      } catch (err) {
        alert('Failed to delete item');
        setIsDeleting(false);
      }
    }
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.25 }}
        className="group relative editorial-card rounded-md overflow-hidden transition-all duration-300 hover:shadow-md flex flex-col justify-between"
      >
        {/* Garment Tag Anchored Top-Right */}
        <div className="absolute top-0 right-3 z-30 pointer-events-auto">
          <GarmentTag item={item} onTagClick={() => setIsEditing(true)} />
        </div>

        {/* Hero Image Container */}
        <div className="relative w-full bg-[#FAF8F5] p-4 sm:p-5 flex items-center justify-center min-h-[160px] sm:min-h-[220px] overflow-hidden">
          {displayImage ? (
            <img
              src={displayImage}
              alt={item.category}
              className="w-full h-auto max-h-[260px] sm:max-h-[320px] object-contain filter drop-shadow-sm group-hover:scale-102 transition-transform duration-300"
            />
          ) : (
            <div className="flex flex-col items-center text-taupe py-8 sm:py-12">
              <Shirt className="w-8 h-8 mb-2 stroke-[1.5]" />
              <span className="font-mono text-xs">No preview</span>
            </div>
          )}

          {/* Processing Overlay */}
          {isProcessing && (
            <div className="absolute inset-0 bg-bg/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center z-20">
              <Loader2 className="w-5 h-5 text-accent animate-spin mb-2" />
              <span className="font-mono text-xs font-semibold text-ink">Removing Background...</span>
              <span className="font-mono text-[10px] text-taupe mt-1">Analyzing color & features</span>
            </div>
          )}

          {/* Action Buttons Bar (always visible on touch/mobile, hover on desktop) */}
          <div className="absolute inset-x-0 bottom-0 p-2 sm:p-2.5 bg-gradient-to-t from-bg/90 via-bg/40 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-end space-x-1.5 z-20">
            <button
              onClick={() => setIsEditing(true)}
              className="p-1.5 rounded bg-surface hover:bg-bg text-ink border border-hairline transition-colors shadow-sm"
              title="Edit details"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 rounded bg-surface hover:bg-red-50 text-red-700 border border-hairline transition-colors shadow-sm"
              title="Delete item"
            >
              {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Quiet Sub-Image Metadata (IBM Plex Mono) */}
        <div className="p-3 border-t border-hairline bg-surface flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-taupe">
          <div className="flex items-center space-x-2 truncate">
            {item.dominant_color && (
              <span
                className="w-2.5 h-2.5 rounded-full border border-hairline flex-shrink-0"
                style={{ backgroundColor: item.dominant_color }}
              />
            )}
            <span className="truncate text-ink font-medium">
              {item.color_name || 'UNANALYZED'}
            </span>
          </div>

          <div className="truncate max-w-[110px] text-right font-medium text-taupe">
            {item.brand || item.category}
          </div>
        </div>
      </motion.div>

      {/* Edit Modal */}
      {isEditing && <EditModal item={item} onClose={() => setIsEditing(false)} />}
    </>
  );
};
