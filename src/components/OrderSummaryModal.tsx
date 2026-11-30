import React, { useState } from 'react';
import { X, MessageCircle, QrCode, CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import { BusinessSettings, Order, PaymentMethod } from '../types';
import {
  buildWhatsAppOrderUrl,
  buildWhatsAppPaymentConfirmUrl,
  formatPaymentMethodLabel,
  formatRupiah,
} from '../utils/format';
import { BrandLogo } from './BrandLogo';

interface OrderSummaryModalProps {
  order: Order | null;
  settings: BusinessSettings;
  onClose: () => void;
  onShowToast: (type: 'success' | 'error', msg: string) => void;
}

export const OrderSummaryModal: React.FC<OrderSummaryModalProps> = ({
  order,
  settings,
  onClose,
  onShowToast,
}) => {
  const [showQrisModal, setShowQrisModal] = useState(false);

  if (!order) return null;

  const waOrderUrl = buildWhatsAppOrderUrl(settings.restaurant.whatsapp, order);
  const waPayUrl = buildWhatsAppPaymentConfirmUrl(settings.restaurant.whatsapp, order);

  const handleCopyOrderNumber = () => {
    navigator.clipboard?.writeText(order.orderNumber);
    onShowToast('success', `Nomor pesanan ${order.orderNumber} disalin.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#174B32]/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-summary-title"
    >
      <div className="bg-white rounded-2xl border border-[#D5E9D8] shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#246B45] to-[#174B32] text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo
              logoUrl={settings.restaurant.logoUrl}
              alt={settings.restaurant.name}
              size="sm"
              className="border-white/40 ring-white/20"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#EAF4EC] shrink-0" />
                <h2 id="order-summary-title" className="font-serif text-xl sm:text-2xl font-bold">
                  Ringkasan Pesanan Anda
                </h2>
              </div>
              <p className="text-xs text-[#EAF4EC] mt-0.5">
                Silakan kirim konfirmasi pesanan ke WhatsApp resmi restoran.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ringkasan pesanan"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Order Number Box */}
          <div className="p-4 rounded-2xl bg-[#EAF4EC] border border-[#D5E9D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#246B45]">Nomor Pesanan Otomatis</span>
              <p className="font-mono text-xl font-bold text-[#174B32] tracking-tight tabular-nums">
                {order.orderNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyOrderNumber}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D5E9D8] text-xs font-semibold text-[#174B32] hover:bg-[#F8FBF8] self-start sm:self-auto cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Nomor</span>
            </button>
          </div>

          {/* Mandatory Warning */}
          <div className="p-4 rounded-xl bg-[#F8FBF8] border border-[#246B45]/30 flex items-start gap-3 text-sm text-[#174B32]">
            <AlertTriangle className="w-5 h-5 text-[#246B45] shrink-0 mt-0.5" />
            <p className="font-medium leading-relaxed">
              Pesanan belum dianggap diterima dan pembayaran belum dianggap berhasil sampai dikonfirmasi oleh pihak restoran.
            </p>
          </div>

          {/* Order Info & Statuses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-white rounded-xl border border-[#D5E9D8] p-4">
            <div className="space-y-1.5">
              <p className="text-xs text-[#246B45] font-semibold">Informasi Pelanggan</p>
              <p className="font-semibold text-[#174B32]">{order.customerName}</p>
              {order.method === 'Delivery' && order.customerPhone && (
                <p className="text-[#24352B]/80 tabular-nums">{order.customerPhone}</p>
              )}
              <p className="text-xs text-[#24352B]/70">
                Metode: <strong className="text-[#174B32]">{order.method}</strong> · Pembayaran:{' '}
                <strong className="text-[#174B32]">
                  {formatPaymentMethodLabel(order.paymentMethod, order.method)}
                </strong>
              </p>
            </div>

            <div className="space-y-1.5 sm:text-right">
              <p className="text-xs text-[#246B45] font-semibold">Status Saat Ini</p>
              <p className="text-xs text-[#24352B]/70">
                Status Pesanan:{' '}
                <strong className="text-[#174B32]">{order.orderStatus}</strong>
              </p>
              <p className="text-xs text-[#24352B]/70">
                Status Pembayaran:{' '}
                <strong className="text-[#174B32]">{order.paymentStatus}</strong>
              </p>
            </div>
          </div>

          {/* QRIS Payment Box */}
          {order.paymentMethod === PaymentMethod.QRIS && (
            <div className="p-4 rounded-2xl bg-[#F8FBF8] border border-[#D5E9D8] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-sm text-[#174B32]">
                  <QrCode className="w-4 h-4 text-[#246B45]" />
                  <span>Area Pembayaran QRIS</span>
                </div>
                {settings.payment.qrisImageUrl && (
                  <button
                    type="button"
                    onClick={() => setShowQrisModal(true)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#174B32] bg-white border border-[#D5E9D8] hover:bg-[#EAF4EC] cursor-pointer"
                  >
                    Lihat QRIS
                  </button>
                )}
              </div>

              {settings.payment.qrisImageUrl ? (
                <>
                  <div className="flex justify-center p-3 bg-white rounded-xl border border-[#D5E9D8]">
                    <img
                      src={settings.payment.qrisImageUrl}
                      alt="QRIS Nirwana River Cafe & Resto"
                      referrerPolicy="no-referrer"
                      className="max-h-56 object-contain"
                    />
                  </div>
                  <p className="text-xs text-[#24352B]/80 leading-relaxed">
                    {settings.payment.qrisInstructions}
                  </p>
                  <a
                    href={waPayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-[#174B32] bg-white border border-[#246B45] hover:bg-[#EAF4EC] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#246B45]" />
                    <span>Konfirmasi &amp; Kirim Bukti Pembayaran via WhatsApp</span>
                  </a>
                </>
              ) : (
                <p className="text-sm font-medium text-[#174B32]">
                  Informasi QRIS akan segera tersedia.
                </p>
              )}
            </div>
          )}

          {/* Itemized Breakdown */}
          <div className="rounded-xl border border-[#D5E9D8] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F8FBF8] border-b border-[#D5E9D8] text-xs font-semibold text-[#174B32]">
              Detail Pesanan
            </div>
            <div className="p-4 space-y-2.5 text-sm">
              {order.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2">
                  <span className="text-[#24352B]">
                    {it.quantity}× {it.itemName}
                  </span>
                  <span className="font-semibold text-[#174B32] tabular-nums">
                    {formatRupiah(it.subtotal)}
                  </span>
                </div>
              ))}
              <div className="pt-2.5 border-t border-[#EAF4EC] space-y-1">
                <div className="flex justify-between text-[#24352B]/75">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#24352B]/75">
                  <span>Ongkir</span>
                  <span className="tabular-nums">{formatRupiah(order.shippingFee)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#174B32] pt-1">
                  <span>Total</span>
                  <span className="tabular-nums">{formatRupiah(order.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Primary WhatsApp CTA */}
          <div className="space-y-2.5 pt-1">
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity flex items-center justify-center gap-2 shadow-sm"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Kirim Pesanan via WhatsApp (0858-8133-0390)</span>
            </a>
            <p className="text-[11px] text-center text-[#24352B]/65">
              Anda akan diarahkan ke aplikasi WhatsApp resmi kami. Pastikan Anda menekan tombol Kirim di WhatsApp.
            </p>
          </div>
        </div>
      </div>

      {/* Enlarged QRIS Modal */}
      {showQrisModal && settings.payment.qrisImageUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#174B32]/60 backdrop-blur-xs"
          onClick={() => setShowQrisModal(false)}
        >
          <div
            className="bg-white rounded-2xl border border-[#D5E9D8] p-6 max-w-md w-full text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-[#174B32]">
                Scan QRIS Pembayaran
              </h3>
              <button
                type="button"
                onClick={() => setShowQrisModal(false)}
                className="w-8 h-8 rounded-lg border border-[#D5E9D8] flex items-center justify-center cursor-pointer"
                aria-label="Tutup gambar QRIS"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={settings.payment.qrisImageUrl}
              alt="QRIS Nirwana River Cafe & Resto"
              referrerPolicy="no-referrer"
              className="w-full max-h-96 object-contain rounded-xl border border-[#D5E9D8]"
            />
            <p className="text-sm font-bold text-[#174B32] tabular-nums">
              Total: {formatRupiah(order.total)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
