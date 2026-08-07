'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface EditorialTooltipProps {
  text: string;
  tag?: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
  className?: string;
}

export const EditorialTooltip: React.FC<EditorialTooltipProps> = ({
  text,
  tag,
  position = 'bottom',
  children,
  className = '',
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => setIsVisible(true);
  const handleMouseLeave = () => setIsVisible(false);

  const handleTouchStart = () => {
    touchTimerRef.current = setTimeout(() => {
      setIsVisible(true);
    }, 200);
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
    }
    setTimeout(() => {
      setIsVisible(false);
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
    };
  }, []);

  return (
    <div
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {children}

      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{
              opacity: 0,
              y: position === 'top' ? 4 : -4,
              scale: 0.95,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: position === 'top' ? 4 : -4,
              scale: 0.95,
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={`absolute z-50 pointer-events-none whitespace-nowrap left-1/2 -translate-x-1/2 ${
              position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            <div className="bg-surface border border-hairline px-2.5 py-1 rounded shadow-paper flex items-center space-x-1.5 backdrop-blur-xs">
              {tag && (
                <span className="font-mono text-[9px] font-bold text-brass uppercase tracking-wider">
                  {tag}
                </span>
              )}
              <span className="font-mono text-[11px] text-ink font-medium leading-none">
                {text}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
