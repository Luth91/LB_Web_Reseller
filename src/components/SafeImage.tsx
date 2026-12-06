import React, {useState} from 'react';
import {Package} from 'lucide-react';
import {sanitizeHttpUrl} from '../utils/security';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  iconSize?: number;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  iconSize = 28,
}) => {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeHttpUrl(src);

  if (!safeSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 text-slate-500 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/80 shadow-sm flex items-center justify-center mb-2">
          <Package size={Math.max(18, iconSize - 4)} className="text-slate-400" />
        </div>
        {fallbackLabel ? (
          <span className="px-4 text-center text-xs font-medium text-slate-400 line-clamp-1">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
