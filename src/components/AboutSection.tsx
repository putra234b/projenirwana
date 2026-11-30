import React, { useState } from 'react';
import { Leaf, UtensilsCrossed, ShieldCheck, Waves, Clock } from 'lucide-react';
import { BusinessSettings } from '../types';
import { OperationalStatusBadge, useOperationalStatus } from './OperationalStatusBadge';

interface AboutSectionProps {
  title: string;
  description: string;
  heroImageUrl: string;
  restaurant?: BusinessSettings['restaurant'];
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  title,
  description,
  heroImageUrl,
  restaurant,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const opStatus = useOperationalStatus(restaurant);

  const highlights = [
    {
      Icon: Leaf,
      title: 'Suasana Alam Asri',
      text: 'Area makan terbuka yang sejuk dan nyaman untuk bersantap bersama keluarga maupun rekan.',
    },
    {
      Icon: UtensilsCrossed,
      title: 'Ragam Kuliner Lengkap',
      text: 'Mulai dari Traditional Soup, Paket Liwet Sunda, Seafood, River Fish, hingga Noodle & Pasta.',
    },
    {
      Icon: Waves,
      title: 'Sajian Segar Berkualitas',
      text: 'Setiap hidangan disiapkan dengan bahan pilihan dan bumbu rempah Nusantara yang terjaga.',
    },
    {
      Icon: ShieldCheck,
      title: 'Pemesanan Fleksibel',
      text: 'Melayani Dine In / Makan di Tempat, Bungkus / Take Away, dan Delivery dengan konfirmasi via WhatsApp resmi.',
    },
  ];

  return (
    <section
      id="tentang-kami"
      className="bg-white border-t border-b border-[#D5E9D8]/80 py-14 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Photo */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[260px] sm:min-h-[340px] lg:min-h-full rounded-2xl overflow-hidden border border-[#D5E9D8] bg-[#EAF4EC]">
              {heroImageUrl && !imgFailed ? (
                <img
                  src={heroImageUrl}
                  alt="Suasana Nirwana River Cafe & Resto"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center text-[#174B32]">
                  <span className="font-serif text-xl font-semibold">
                    Nirwana River Cafe &amp; Resto
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Narrative & Highlights */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#246B45] mb-2">
              Tentang Kami · Profil &amp; Konsep Kuliner
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174B32] leading-tight mb-4">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-[#24352B]/80 leading-relaxed mb-6">
              {description}
            </p>

            {/* Unified Restaurant Operational Hours Strip */}
            <div className="mb-6 p-4 rounded-xl bg-[#EAF4EC]/55 border border-[#D5E9D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#174B32]">
                      Jam Operasional (WIB)
                    </span>
                    <OperationalStatusBadge isOpen={opStatus.isOpen} label={opStatus.label} compact />
                  </div>
                  <p className="text-xs text-[#24352B]/80 mt-1 tabular-nums">
                    Senin – Jumat: <strong className="text-[#174B32]">{opStatus.schedule.weekdayHours}</strong>
                    <span className="mx-2 text-[#D5E9D8]">|</span>
                    Sabtu – Minggu: <strong className="text-[#174B32]">{opStatus.schedule.weekendHours}</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {highlights.map(({ Icon, title: hTitle, text }) => (
                <div
                  key={hTitle}
                  className="p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8]/80 flex items-start gap-3.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#174B32]">{hTitle}</h3>
                    <p className="text-xs text-[#24352B]/75 mt-1 leading-relaxed">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
