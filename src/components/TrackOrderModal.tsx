import React, { useState } from 'react';
import { X, Search, PackageCheck, CreditCard } from 'lucide-react';
import { formatPaymentMethodLabel, formatRupiah } from '../utils/format';

interface TrackedOrder {
  orderNumber: string;
  customerInitial: string;
  method: string;
  paymentMethod: string;
  orderStatus: string;
  paymentStatus: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    itemName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
  }>;
}

interface TrackOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TrackOrderModal: React.FC<TrackOrderModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedOrder | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Pesanan tidak ditemukan.');
        return;
      }
      setResult(data.order);
    } catch {
      setError('Gagal mengambil data pesanan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#174B32]/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-order-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-[#D5E9D8] shadow-2xl max-w-lg w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#D5E9D8] bg-[#F8FBF8] flex items-center justify-between">
          <div>
            <h2 id="track-order-title" className="font-serif text-xl font-bold text-[#174B32]">
              Lacak Status Pesanan
            </h2>
            <p className="text-xs text-[#246B45]">
              Masukkan nomor pesanan Anda (contoh: NR-20261127-001)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pelacakan pesanan"
            className="w-8 h-8 rounded-lg border border-[#D5E9D8] bg-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="NR-YYYYMMDD-001"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
              required
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#246B45] hover:bg-[#174B32] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Mencari...' : 'Cek'}</span>
            </button>
          </form>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#EAF4EC] border border-[#D5E9D8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-base text-[#174B32]">
                    {result.orderNumber}
                  </span>
                  <span className="text-xs text-[#24352B]/70">
                    {result.method} · {formatPaymentMethodLabel(result.paymentMethod, result.method)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#D5E9D8]">
                  <div className="flex items-start gap-2">
                    <PackageCheck className="w-4 h-4 text-[#246B45] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#24352B]/70">Status Pesanan</p>
                      <p className="text-sm font-semibold text-[#174B32]">{result.orderStatus}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CreditCard className="w-4 h-4 text-[#246B45] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] text-[#24352B]/70">Status Pembayaran</p>
                      <p className="text-sm font-semibold text-[#174B32]">{result.paymentStatus}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#D5E9D8] p-4 space-y-2 text-sm">
                {result.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {it.quantity}× {it.itemName}
                    </span>
                    <span className="font-medium tabular-nums">{formatRupiah(it.subtotal)}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-[#EAF4EC] flex justify-between font-bold text-[#174B32]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatRupiah(result.total)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
