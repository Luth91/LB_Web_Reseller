import React, { useState } from 'react';
import { Layers } from 'lucide-react';
import { sanitizeExternalUrl } from '../types/reseller';

interface ProductIconProps {
  src?: string;
  alt: string;
  sizeClass?: string;
  accentColor?: string;
}

export const ProductIcon: React.FC<ProductIconProps> = ({
  src,
  alt,
  sizeClass = 'w-11 h-11',
  accentColor = 'var(--brand-primary, #0f766e)',
}) => {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeExternalUrl(src);

  if (!safeSrc || hasError) {
    return (
      <div
        className={`${sizeClass} rounded-xl flex items-center justify-center shrink-0 border border-slate-200/80 bg-slate-50`}
        style={{ color: accentColor }}
        aria-label={alt}
      >
        <Layers className="w-5 h-5" strokeWidth={1.8} />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-xl flex items-center justify-center shrink-0 border border-slate-200/80 bg-white overflow-hidden p-1.5`}
    >
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
