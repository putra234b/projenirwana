import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, Star } from 'lucide-react';
import { MenuItem } from '../types';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface ProductModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onAddToCart: (item: MenuItem, quantity: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  item,
  onClose,
  onAddToCart,
}) => {
  const [qty, setQty] = useState(1);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#174B32]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-[#D5E9D8] shadow-xl max-w-2xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Image */}
        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[340px] bg-[#EAF4EC]">
          <DishImage
            src={item.imageUrl}
            alt={item.name}
            categoryName={item.categoryName}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="md:hidden absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 border border-[#D5E9D8] flex items-center justify-center text-[#174B32] shadow-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Right Details */}
        <div className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="text-xs font-medium text-[#246B45] flex items-center gap-2">
                <span>{item.categoryName}</span>
                {item.subGroup && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{item.subGroup}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup detail produk"
                className="hidden md:flex w-8 h-8 rounded-lg border border-[#D5E9D8] items-center justify-center text-[#24352B] hover:bg-[#EAF4EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2
              id="product-modal-title"
              className="font-serif text-2xl font-bold text-[#174B32] mt-2"
            >
              {item.name}
            </h2>

            {item.isBestSeller && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#246B45] mt-1.5">
                <Star className="w-3.5 h-3.5 fill-[#246B45]" />
                <span>Favorit Pelanggan · Best Seller</span>
              </div>
            )}

            <p className="text-xl font-bold text-[#246B45] mt-4 tabular-nums">
              {item.price > 0 ? formatRupiah(item.price) : 'Hubungi Restoran untuk Harga'}
            </p>

            <p className="text-sm text-[#24352B]/80 leading-relaxed mt-3">
              {item.description}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EAF4EC] space-y-4">
            {item.isAvailable ? (
              item.price > 0 ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#24352B]">Jumlah Pesanan</span>
                    <div className="flex items-center border border-[#D5E9D8] rounded-xl bg-[#F8FBF8]">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-9 h-9 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-l-xl cursor-pointer"
                        aria-label="Kurangi jumlah"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.min(99, q + 1))}
                        className="w-9 h-9 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-r-xl cursor-pointer"
                        aria-label="Tambah jumlah"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(item, qty);
                      setQty(1);
                      onClose();
                    }}
                    className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Tambah ke Keranjang · {formatRupiah(item.price * qty)}</span>
                  </button>
                </>
              ) : (
                <a
                  href={`https://wa.me/6285881330390?text=${encodeURIComponent(`Halo Nirwana River Cafe & Resto, saya ingin menanyakan harga dan memesan paket ${item.name}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
                >
                  <span>Tanya Harga &amp; Pesan via WhatsApp</span>
                </a>
              )
            ) : (
              <div className="py-3 px-4 rounded-xl bg-[#EAF4EC] text-center text-sm font-semibold text-[#174B32]">
                Maaf, menu ini sedang tidak tersedia saat ini.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
