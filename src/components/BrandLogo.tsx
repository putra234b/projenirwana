import React from 'react';
import { Leaf } from 'lucide-react';

export const OFFICIAL_LOGO_ASSET = '/assets/aistudio/IMG-20261127-WA0037_2ad9ede8.jpg';

interface BrandLogoProps {
  logoUrl?: string;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'w-8 h-8',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-14 h-14',
  xl: 'w-16 h-16',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoUrl,
  alt = 'Nirwana River Cafe & Resto',
  size = 'sm',
  className = '',
}) => {
  const sizeClass = SIZE_CLASSES[size];
  const src = logoUrl?.trim();

  if (!src) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-[#EAF4EC] to-[#D5E9D8] border-2 border-[#D5E9D8] flex items-center justify-center text-[#174B32] shrink-0 shadow-xs ${className}`}
        aria-label={alt}
      >
        <Leaf className="w-1/2 h-1/2 text-[#246B45]" />
      </div>
    );
  }

  const isOfficialPosterLogo =
    src === OFFICIAL_LOGO_ASSET || src.endsWith('IMG-20261127-WA0037_2ad9ede8.jpg');

  return (
    <div
      className={`relative ${sizeClass} rounded-full overflow-hidden shrink-0 border-2 border-[#D5E9D8] ring-2 ring-[#EAF4EC] bg-[#174B32] shadow-xs ${className}`}
    >
      {isOfficialPosterLogo ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          style={{
            width: '270%',
            maxWidth: 'none',
            height: 'auto',
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-49.91%, -50.47%)',
          }}
        />
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
};
