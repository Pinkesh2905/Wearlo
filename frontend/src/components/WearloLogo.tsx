'use client';

import React from 'react';

interface WearloLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon' | 'stacked' | 'horizontal';
  showTagline?: boolean;
}

export const WearloLogo: React.FC<WearloLogoProps> = ({
  className = '',
  size = 'md',
}) => {
  const sizeMap = {
    sm: 'h-9 sm:h-12',
    md: 'h-12 sm:h-20',
    lg: 'h-16 sm:h-28',
    xl: 'h-24 sm:h-36',
  };

  const heightClass = sizeMap[size] || 'h-12 sm:h-20';

  return (
    <div className={`inline-flex items-center shrink-0 ${className}`}>
      <img
        src="/images/logo.png"
        alt="Wearlo"
        className={`${heightClass} w-auto object-contain mix-blend-multiply drop-shadow-xs transition-all duration-200`}
      />
    </div>
  );
};

export const WearloLogoIcon = WearloLogo;
