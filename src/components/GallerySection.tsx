import React, { useMemo, useState } from 'react';
import { X, Expand } from 'lucide-react';
import { GalleryItem } from '../types';

interface GallerySectionProps {
  items: GalleryItem[];
}

export const GallerySection: React.FC<GallerySectionProps> = ({ items }) => {
  const [filter, setFilter] = useState<string>('Semua');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['Semua']);
    for (const item of items) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    if (filter === 'Semua') return items;
    return items.filter((it) => it.category === filter);
  }, [items, filter]);

  return (
    <section id="galeri" className="bg-[#F8FBF8] py-14 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-[#246B45] mb-1.5">
              Galeri Foto · Hidangan &amp; Suasana
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174B32]">
              Momen &amp; Sajian Nirwana River
            </h2>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === cat
                    ? 'bg-[#246B45] text-white'
                    : 'bg-white text-[#24352B] border border-[#D5E9D8] hover:bg-[#EAF4EC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D5E9D8] p-10 text-center text-sm text-[#24352B]/70">
            Belum ada foto pada kategori ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxItem(item)}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#D5E9D8] bg-white shadow-xs hover:shadow-md transition-all text-left cursor-pointer"
                aria-label={`Perbesar foto ${item.title}`}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#174B32]/80 via-[#174B32]/15 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-4">
                  <div className="flex justify-end">
                    <span className="w-8 h-8 rounded-full bg-white/90 text-[#174B32] flex items-center justify-center">
                      <Expand className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div className="text-white">
                    <span className="text-[11px] text-[#EAF4EC] block">{item.category}</span>
                    <span className="text-sm font-semibold line-clamp-1">{item.title}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#174B32]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#D5E9D8] max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#EAF4EC] max-h-[75vh] flex items-center justify-center overflow-hidden">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Tutup lightbox"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#D5E9D8] flex items-center justify-center text-[#174B32] shadow-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-5 py-3.5 flex items-center justify-between border-t border-[#D5E9D8]">
              <div>
                <h3 className="text-sm font-semibold text-[#174B32]">{lightboxItem.title}</h3>
                <p className="text-xs text-[#246B45]">{lightboxItem.category}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
