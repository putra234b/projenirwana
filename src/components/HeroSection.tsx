import React, { useState } from 'react';
import { ArrowRight, Clock, MapPin, Search } from 'lucide-react';
import { BusinessSettings } from '../types';
import { BrandLogo } from './BrandLogo';
import { OperationalStatusBadge, useOperationalStatus } from './OperationalStatusBadge';

interface HeroSectionProps {
  headline: string;
  description: string;
  heroImageUrl: string;
  logoUrl?: string;
  address: string;
  restaurant?: BusinessSettings['restaurant'];
  onExploreMenu: () => void;
  onOrderNow: () => void;
  onOpenTrackOrder: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  headline,
  description,
  heroImageUrl,
  logoUrl,
  address,
  restaurant,
  onExploreMenu,
  onOrderNow,
  onOpenTrackOrder,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const opStatus = useOperationalStatus(restaurant);

  return (
    <section
      id="beranda"
      className="relative overflow-hidden bg-gradient-to-b from-white via-[#F8FBF8] to-[#EAF4EC]/50 border-b border-[#D5E9D8]/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#246B45] mb-4">
              <span>Nirwana River Cafe &amp; Resto</span>
              <span aria-hidden="true">·</span>
              <span>Cipanas, Lebak, Banten</span>
              <OperationalStatusBadge isOpen={opStatus.isOpen} label={opStatus.label} compact />
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#174B32] leading-[1.12] tracking-tight mb-5">
              {headline}
            </h1>

            <p className="text-base sm:text-lg text-[#24352B]/80 leading-relaxed max-w-xl mb-8">
              {description}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mb-8">
              <button
                type="button"
                onClick={onExploreMenu}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Jelajahi Menu</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOrderNow}
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl text-sm font-semibold text-[#174B32] bg-white border border-[#D5E9D8] hover:bg-[#EAF4EC] transition-colors cursor-pointer whitespace-nowrap"
              >
                Pesan Sekarang
              </button>

              <button
                type="button"
                onClick={onOpenTrackOrder}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-sm font-medium text-[#246B45] hover:bg-[#EAF4EC]/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                <span>Lacak Pesanan</span>
              </button>
            </div>

            <div className="pt-6 border-t border-[#D5E9D8] space-y-4 text-sm text-[#24352B]/80">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#246B45] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#174B32] text-xs mb-0.5">Lokasi Restoran</p>
                    <span className="leading-snug text-xs sm:text-sm block">{address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#246B45] shrink-0 mt-0.5" />
                  <div className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <p className="font-semibold text-[#174B32] text-xs">Jam Operasional</p>
                      <span className="text-[11px] font-medium text-[#246B45]">WIB</span>
                    </div>
                    <div className="space-y-0.5 text-xs tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#24352B]/70">Senin – Jumat</span>
                        <span className="font-semibold text-[#174B32]">
                          {opStatus.schedule.weekdayHours}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#24352B]/70">Sabtu – Minggu</span>
                        <span className="font-semibold text-[#174B32]">
                          {opStatus.schedule.weekendHours}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAF4EC] text-xs text-[#24352B]/75">
                <span className="font-semibold text-[#174B32]">Layanan Pemesanan:</span>
                <span>Dine In / Makan di Tempat · Bungkus / Take Away · Delivery</span>
              </div>
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[280px] sm:min-h-[380px] lg:min-h-full rounded-2xl overflow-hidden border border-[#D5E9D8] shadow-md bg-[#EAF4EC]">
              {heroImageUrl && !imgFailed ? (
                <img
                  src={heroImageUrl}
                  alt="Suasana Nirwana River Cafe & Resto"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-8 text-center text-[#174B32]">
                  <div>
                    <p className="font-serif text-2xl font-semibold">Nirwana River Cafe &amp; Resto</p>
                    <p className="text-sm text-[#246B45] mt-1">Experience the Taste of Nature</p>
                  </div>
                </div>
              )}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#174B32]/30 via-transparent to-transparent pointer-events-none"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-sm border border-[#D5E9D8] rounded-2xl px-4 py-2.5 shadow-md flex items-center gap-3 max-w-xs">
                <BrandLogo logoUrl={logoUrl} alt="Nirwana River Cafe & Resto" size="md" />
                <div className="min-w-0">
                  <p className="font-serif text-sm font-bold text-[#174B32] truncate">
                    Nirwana River
                  </p>
                  <p className="text-[11px] font-medium text-[#246B45] truncate">
                    Resto &amp; Cafe · Cipanas, Lebak
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
