import React, { useEffect, useState } from 'react';
import { BusinessSettings } from '../types';
import { getOperationalStatusWIB, OperationalStatusInfo } from '../utils/format';

export function useOperationalStatus(
  restaurant?: Partial<BusinessSettings['restaurant']>
): OperationalStatusInfo {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return getOperationalStatusWIB(restaurant, now);
}

interface OperationalStatusBadgeProps {
  isOpen: boolean;
  label: 'Sedang Buka' | 'Sedang Tutup';
  compact?: boolean;
}

export const OperationalStatusBadge: React.FC<OperationalStatusBadgeProps> = ({
  isOpen,
  label,
  compact = false,
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border whitespace-nowrap ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${
        isOpen
          ? 'bg-[#EAF4EC] text-[#174B32] border-[#B7DFC1]'
          : 'bg-[#F4F5F4] text-[#4B5B52] border-[#D7DDD9]'
      }`}
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {isOpen && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#246B45] opacity-60" />
        )}
        <span
          className={`relative inline-flex rounded-full h-2 w-2 ${
            isOpen ? 'bg-[#246B45]' : 'bg-[#7A8B82]'
          }`}
        />
      </span>
      <span>{label}</span>
    </span>
  );
};
