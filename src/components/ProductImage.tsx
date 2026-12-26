import { useState } from 'react';
import { IceCreamCone } from 'lucide-react';
import { sanitizeImageUrl } from '../lib/pricing.ts';

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  accentHex?: string;
  className?: string;
  aspectClass?: string;
}

export function ProductImage({
  src,
  alt,
  accentHex = '#F2D4A0',
  className = '',
  aspectClass = 'aspect-[4/3]',
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeImageUrl(src);

  if (!safeSrc || failed) {
    return (
      <div
        className={`${aspectClass} w-full flex flex-col items-center justify-center gap-2 text-[#75472E]/80 bg-[#F7F2E9] ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 30% 25%, ${accentHex}45, transparent 62%), radial-gradient(circle at 80% 80%, #F2D4A055, transparent 60%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <IceCreamCone className="w-8 h-8 opacity-75" strokeWidth={1.5} />
        <span className="text-xs font-medium tracking-wide text-[#75472E]/70 px-4 text-center line-clamp-1">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`${aspectClass} w-full overflow-hidden bg-[#F7F2E9] ${className}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
