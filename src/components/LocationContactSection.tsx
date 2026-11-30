import React from 'react';
import { MapPin, Navigation, Phone, Clock, Instagram, MessageCircle, Mail } from 'lucide-react';
import { BusinessSettings } from '../types';
import { OperationalStatusBadge, useOperationalStatus } from './OperationalStatusBadge';

interface LocationContactSectionProps {
  settings: BusinessSettings;
}

export const LocationContactSection: React.FC<LocationContactSectionProps> = ({ settings }) => {
  const { restaurant } = settings;
  const waClean = restaurant.whatsapp.replace(/[^0-9]/g, '') || '6285881330390';
  const opStatus = useOperationalStatus(restaurant);

  const instagramDisplay = restaurant.instagram
    ? restaurant.instagram
    : 'Belum diatur (dapat diperbarui melalui Dashboard Admin)';

  const mapEmbedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(
    restaurant.address || 'Talagahiyang, Kec. Cipanas, Kabupaten Lebak, Banten 42372, Indonesia'
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <section
      id="lokasi-kontak"
      className="bg-white border-t border-[#D5E9D8] py-14 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <p className="text-xs font-semibold text-[#246B45] mb-1.5">
            Lokasi &amp; Kontak Resmi
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174B32]">
            Kunjungi Nirwana River Cafe &amp; Resto
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Contact Info Card */}
          <div className="lg:col-span-5 bg-[#F8FBF8] rounded-2xl border border-[#D5E9D8] p-6 sm:p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#246B45]">Alamat Resmi</h3>
                  <p className="text-sm font-medium text-[#174B32] mt-0.5 leading-relaxed">
                    {restaurant.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#246B45]">WhatsApp Pemesanan</h3>
                  <p className="text-sm font-semibold text-[#174B32] mt-0.5 tabular-nums">
                    +{waClean}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#246B45]">Jam Operasional</h3>
                    <OperationalStatusBadge isOpen={opStatus.isOpen} label={opStatus.label} compact />
                  </div>
                  <div className="mt-2 bg-white rounded-xl border border-[#D5E9D8] px-3.5 py-2.5 space-y-1.5 text-sm tabular-nums">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#24352B]/80 font-medium">Senin – Jumat</span>
                      <span className="font-semibold text-[#174B32]">
                        {opStatus.schedule.weekdayHours}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#EAF4EC]">
                      <span className="text-[#24352B]/80 font-medium">Sabtu – Minggu</span>
                      <span className="font-semibold text-[#174B32]">
                        {opStatus.schedule.weekendHours}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#24352B]/65 mt-1.5">
                    Hari ini ({opStatus.dayName}): {opStatus.todayHours} · Saat ini{' '}
                    {opStatus.currentTimeWIB}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                  <Instagram className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#246B45]">Instagram</h3>
                  {restaurant.instagram ? (
                    <a
                      href={
                        restaurant.instagram.startsWith('http')
                          ? restaurant.instagram
                          : `https://instagram.com/${restaurant.instagram.replace('@', '')}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-[#174B32] hover:underline mt-0.5 inline-block"
                    >
                      {restaurant.instagram}
                    </a>
                  ) : (
                    <p className="text-sm text-[#24352B]/70 mt-0.5">{instagramDisplay}</p>
                  )}
                </div>
              </div>

              {restaurant.email && (
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#D5E9D8] flex items-center justify-center text-[#246B45] shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#246B45]">Email</h3>
                    <p className="text-sm text-[#174B32] mt-0.5">{restaurant.email}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#D5E9D8] flex flex-col sm:flex-row gap-3">
              <a
                href={restaurant.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-[#174B32] bg-white border border-[#D5E9D8] hover:bg-[#EAF4EC] transition-colors whitespace-nowrap"
              >
                <Navigation className="w-4 h-4 text-[#246B45]" />
                <span>Petunjuk Arah</span>
              </a>

              <a
                href={`https://wa.me/${waClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Google Maps Embed */}
          <div className="lg:col-span-7 min-h-[340px] lg:min-h-full rounded-2xl overflow-hidden border border-[#D5E9D8] bg-[#EAF4EC] shadow-xs">
            <iframe
              title="Lokasi Nirwana River Cafe & Resto di Google Maps"
              src={mapEmbedSrc}
              className="w-full h-full min-h-[340px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
