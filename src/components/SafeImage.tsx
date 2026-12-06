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
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFC] via-[#F1F5F9] to-[#E2E8F0] text-slate-700 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-xl bg-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center mb-1.5">
          <Package size={Math.max(16, iconSize - 6)} className="text-slate-900" />
        </div>
        {fallbackLabel ? (
          <span className="px-3 text-center text-[11px] font-bold text-slate-700 line-clamp-2">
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
