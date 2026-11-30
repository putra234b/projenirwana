import React from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { CartItem } from '../types';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (menuItemId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string) => void;
  onClearCart: () => void;
  onProceedCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onProceedCheckout,
}) => {
  if (!isOpen) return null;

  const totalItems = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#174B32]/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#D5E9D8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D5E9D8] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#174B32]">
              Keranjang Belanja
            </h2>
            <p className="text-xs text-[#246B45] tabular-nums">
              {totalItems} item dipilih
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="w-9 h-9 rounded-xl border border-[#D5E9D8] flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-[#EAF4EC] flex items-center justify-center text-[#246B45] mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-[#174B32]">
                Keranjang Anda Masih Kosong
              </h3>
              <p className="text-sm text-[#24352B]/70 mt-1 max-w-xs">
                Pilih hidangan lezat dari katalog menu kami untuk mulai memesan.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#246B45] hover:bg-[#174B32] transition-colors cursor-pointer"
              >
                Jelajahi Menu
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.menuItemId}
                className="flex gap-3.5 pb-4 border-b border-[#EAF4EC] last:border-b-0"
              >
                <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#D5E9D8] shrink-0 bg-[#EAF4EC]">
                  <DishImage
                    src={item.imageUrl}
                    alt={item.name}
                    categoryName={item.categoryName}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#174B32] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[#246B45] tabular-nums mt-0.5">
                        {formatRupiah(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.menuItemId)}
                      aria-label={`Hapus ${item.name} dari keranjang`}
                      className="text-[#24352B]/40 hover:text-red-600 p-1 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex items-center border border-[#D5E9D8] rounded-lg bg-[#F8FBF8]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.menuItemId, -1)}
                        aria-label={`Kurangi jumlah ${item.name}`}
                        className="w-7 h-7 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.menuItemId, 1)}
                        aria-label={`Tambah jumlah ${item.name}`}
                        className="w-7 h-7 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-bold text-[#174B32] tabular-nums">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Summary */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#D5E9D8] bg-[#F8FBF8] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#24352B]/80">
                <span>Jumlah Produk</span>
                <span className="font-medium tabular-nums">{totalItems} porsi</span>
              </div>
              <div className="flex items-center justify-between text-base font-bold text-[#174B32]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(subtotal)}</span>
              </div>
              <p className="text-[11px] text-[#24352B]/60">
                Biaya pengantaran (jika memilih Delivery) dihitung di halaman checkout.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClearCart}
                className="px-3.5 py-3 rounded-xl text-xs font-semibold text-[#24352B]/70 border border-[#D5E9D8] bg-white hover:bg-[#EAF4EC] transition-colors cursor-pointer"
              >
                Kosongkan
              </button>
              <button
                type="button"
                onClick={onProceedCheckout}
                className="flex-1 py-3 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>Checkout Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
