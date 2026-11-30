import React from 'react';
import { Clock, Lock } from 'lucide-react';
import { BusinessSettings } from '../types';
import { BrandLogo } from './BrandLogo';
import { OperationalStatusBadge, useOperationalStatus } from './OperationalStatusBadge';

interface FooterProps {
  settings: BusinessSettings;
  onNavigateSection: (sectionId: string) => void;
  onOpenTrackOrder: () => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigateSection,
  onOpenTrackOrder,
  onOpenAdmin,
}) => {
  const waClean = settings.restaurant.whatsapp.replace(/[^0-9]/g, '') || '6285881330390';
  const opStatus = useOperationalStatus(settings.restaurant);

  return (
    <footer className="bg-[#EAF4EC]/60 border-t border-[#D5E9D8] text-[#24352B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <BrandLogo
                logoUrl={settings.restaurant.logoUrl}
                alt={settings.restaurant.name}
                size="md"
              />
              <div>
                <h2 className="font-serif text-2xl font-bold text-[#174B32] leading-tight">
                  {settings.restaurant.name}
                </h2>
                <span className="text-xs font-medium text-[#246B45]">Resto &amp; Cafe</span>
              </div>
            </div>
            <p className="text-sm text-[#24352B]/80 leading-relaxed max-w-md">
              {settings.website.footerDescription}
            </p>
            <p className="text-xs text-[#246B45] font-medium pt-1">
              {settings.restaurant.address}
            </p>
          </div>

          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#174B32]">Navigasi</h3>
            <ul className="space-y-2 text-sm text-[#24352B]/80">
              {[
                { id: 'beranda', label: 'Beranda' },
                { id: 'menu', label: 'Daftar Menu' },
                { id: 'tentang-kami', label: 'Tentang Kami' },
                { id: 'galeri', label: 'Galeri Foto' },
                { id: 'lokasi-kontak', label: 'Lokasi & Kontak' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(link.id)}
                    className="hover:text-[#246B45] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#174B32] inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#246B45]" />
                <span>Jam Operasional</span>
              </h3>
              <OperationalStatusBadge isOpen={opStatus.isOpen} label={opStatus.label} compact />
            </div>
            <div className="rounded-xl bg-white/80 border border-[#D5E9D8] p-3 space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#24352B]/75">Senin – Jumat</span>
                <span className="font-semibold text-[#174B32]">
                  {opStatus.schedule.weekdayHours}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EAF4EC]">
                <span className="text-[#24352B]/75">Sabtu – Minggu</span>
                <span className="font-semibold text-[#174B32]">
                  {opStatus.schedule.weekendHours}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-[#24352B]/65">
              Format 24 jam · Zona waktu WIB ({opStatus.currentTimeWIB})
            </p>
          </div>

          <div className="lg:col-span-3 space-y-2.5">
            <h3 className="text-xs font-semibold text-[#174B32]">Pemesanan &amp; Layanan</h3>
            <ul className="space-y-2 text-sm text-[#24352B]/80">
              <li>
                <a
                  href={`https://wa.me/${waClean}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#246B45] font-medium"
                >
                  WhatsApp: +{waClean}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTrackOrder}
                  className="hover:text-[#246B45] cursor-pointer"
                >
                  Lacak Status Pesanan
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#D5E9D8] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#24352B]/70">
          <p>
            &copy; {new Date().getFullYear()} {settings.restaurant.name}. Seluruh hak cipta dilindungi.
          </p>
          <div className="flex items-center gap-4">
            <span>Talagahiyang, Cipanas, Kabupaten Lebak, Banten</span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1 text-[#246B45]/80 hover:text-[#174B32] font-medium transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Dashboard Admin</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
