import React, { useState } from 'react';
import { Coffee, Fish, Soup, UtensilsCrossed, IceCream, Salad, Flame } from 'lucide-react';

interface DishImageProps {
  src?: string;
  alt: string;
  categoryName?: string;
  className?: string;
}

function getCategoryVisual(categoryName: string = '') {
  const lower = categoryName.toLowerCase();
  if (lower.includes('soup')) {
    return { Icon: Soup, label: 'Traditional Soup' };
  }
  if (lower.includes('seafood') || lower.includes('fish')) {
    return { Icon: Fish, label: categoryName };
  }
  if (lower.includes('beverage')) {
    return { Icon: Coffee, label: 'Beverage' };
  }
  if (lower.includes('dessert')) {
    return { Icon: IceCream, label: 'Dessert' };
  }
  if (lower.includes('garden') || lower.includes('liwet')) {
    return { Icon: Salad, label: categoryName };
  }
  if (lower.includes('chicken') || lower.includes('grill') || lower.includes('shabu')) {
    return { Icon: Flame, label: categoryName || 'Signature Grill & Chicken' };
  }
  return { Icon: UtensilsCrossed, label: categoryName || 'Kuliner Nirwana' };
}

export const DishImage: React.FC<DishImageProps> = ({
  src,
  alt,
  categoryName = '',
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  if (src && !hasError) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const { Icon, label } = getCategoryVisual(categoryName);

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-4 text-center select-none bg-gradient-to-br from-[#EAF4EC] via-[#F8FBF8] to-[#D5E9D8]/60 ${className}`}
      aria-label={alt}
    >
      <div className="w-12 h-12 rounded-2xl bg-white/90 border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shadow-xs mb-2.5">
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>
      <span className="text-xs font-semibold text-[#174B32] line-clamp-1 max-w-[90%]">
        {alt}
      </span>
      <span className="text-[11px] text-[#246B45]/75 mt-0.5 line-clamp-1">
        {label} · Foto Segera Hadir
      </span>
    </div>
  );
};
