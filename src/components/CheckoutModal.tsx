import React, { useMemo, useState } from 'react';
import { X, Truck, Store, Utensils, AlertCircle, QrCode, Banknote, MessageCircle } from 'lucide-react';
import {
  BusinessSettings,
  CartItem,
  DeliveryZone,
  Order,
  OrderMethod,
  PaymentMethod,
} from '../types';
import { formatRupiah } from '../utils/format';

interface CheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  deliveryZones: DeliveryZone[];
  settings: BusinessSettings;
  onClose: () => void;
  onOrderCreated: (order: Order) => void;
  onShowToast: (type: 'success' | 'error', msg: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  items,
  deliveryZones,
  settings,
  onClose,
  onOrderCreated,
  onShowToast,
}) => {
  const [method, setMethod] = useState<OrderMethod>(OrderMethod.PICKUP);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.payment.codEnabled ? PaymentMethod.CASH : PaymentMethod.QRIS
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Delivery fields
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDistrict, setDeliveryDistrict] = useState('');
  const [deliveryZoneId, setDeliveryZoneId] = useState('');
  const [deliveryLandmark, setDeliveryLandmark] = useState('');
  const [courierNotes, setCourierNotes] = useState('');

  // Pickup fields
  const [pickupTime, setPickupTime] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');

  // Dine In fields
  const [dineInGuests, setDineInGuests] = useState('2');
  const [tableNumber, setTableNumber] = useState('');

  const [showQrisPreview, setShowQrisPreview] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + it.price * it.quantity, 0),
    [items]
  );

  const selectedZone = useMemo(
    () => deliveryZones.find((z) => z.id === deliveryZoneId) || null,
    [deliveryZones, deliveryZoneId]
  );

  const shippingFee = method === OrderMethod.DELIVERY && selectedZone ? selectedZone.fee : 0;
  const total = subtotal + shippingFee;

  if (!isOpen) return null;

  const activeZonesAvailable = deliveryZones.length > 0;
  const minOrderBlocked =
    method === OrderMethod.DELIVERY &&
    selectedZone &&
    selectedZone.minOrderEnabled &&
    subtotal < selectedZone.minOrder;

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (items.length === 0) {
      setFormError('Keranjang Anda kosong.');
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('Nama lengkap / penerima wajib diisi.');
      return;
    }
    if (method === OrderMethod.DELIVERY && !/^[0-9+\-\s]{8,20}$/.test(customerPhone.trim())) {
      setFormError('Nomor WhatsApp / telepon wajib diisi untuk Delivery (8–20 digit).');
      return;
    }

    if (method === OrderMethod.DELIVERY) {
      if (!activeZonesAvailable) {
        setFormError(
          'Wilayah pengiriman belum tersedia. Silakan hubungi restoran via WhatsApp atau pilih Bungkus / Take Away atau Dine In / Makan di Tempat.'
        );
        return;
      }
      if (!selectedZone) {
        setFormError('Silakan pilih wilayah pengiriman terlebih dahulu.');
        return;
      }
      if (deliveryAddress.trim().length < 5) {
        setFormError('Alamat lengkap pengiriman wajib diisi.');
        return;
      }
      if (minOrderBlocked && selectedZone) {
        setFormError(
          `Minimum pembelian untuk wilayah ${selectedZone.name} adalah ${formatRupiah(selectedZone.minOrder)}.`
        );
        return;
      }
    } else if (method === OrderMethod.PICKUP) {
      if (!pickupTime.trim()) {
        setFormError('Waktu pengambilan pesanan wajib diisi.');
        return;
      }
    } else if (method === OrderMethod.DINE_IN) {
      const guestsNum = Number(dineInGuests);
      if (!Number.isInteger(guestsNum) || guestsNum < 1 || guestsNum > 100) {
        setFormError('Jumlah orang wajib diisi (1–100).');
        return;
      }
    }

    const effectivePaymentMethod =
      paymentMethod === PaymentMethod.COD || paymentMethod === PaymentMethod.CASH
        ? method === OrderMethod.DELIVERY
          ? PaymentMethod.COD
          : PaymentMethod.CASH
        : paymentMethod;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: method === OrderMethod.DELIVERY ? customerPhone.trim() : '',
          method,
          paymentMethod: effectivePaymentMethod,
          deliveryAddress: deliveryAddress.trim(),
          deliveryDistrict: deliveryDistrict.trim() || selectedZone?.name || '',
          deliveryZoneId: selectedZone?.id || '',
          deliveryLandmark: deliveryLandmark.trim(),
          courierNotes: courierNotes.trim(),
          pickupTime: pickupTime.trim(),
          dineInGuests: method === OrderMethod.DINE_IN ? Number(dineInGuests) : null,
          tableNumber: tableNumber.trim(),
          generalNotes: generalNotes.trim(),
          items: items.map((it) => ({
            menuItemId: it.menuItemId,
            quantity: it.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Gagal membuat pesanan.');
        return;
      }

      onShowToast('success', `Pesanan ${data.order.orderNumber} berhasil dibuat.`);
      onOrderCreated(data.order);
    } catch {
      setFormError('Gagal menghubungi server. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const waClean = settings.restaurant.whatsapp.replace(/[^0-9]/g, '') || '6285881330390';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#174B32]/40 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="bg-white rounded-2xl border border-[#D5E9D8] shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#D5E9D8] flex items-center justify-between bg-[#F8FBF8]">
          <div>
            <h2
              id="checkout-modal-title"
              className="font-serif text-xl sm:text-2xl font-bold text-[#174B32]"
            >
              Checkout Pesanan
            </h2>
            <p className="text-xs text-[#246B45]">
              Lengkapi data pemesanan dan pilih metode pembayaran
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup checkout"
            className="w-9 h-9 rounded-xl border border-[#D5E9D8] bg-white flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={validateAndSubmit} className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Form Column */}
            <div className="lg:col-span-7 space-y-6">
              {formError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Method Selector */}
              <div>
                <label className="block text-sm font-semibold text-[#174B32] mb-2.5">
                  1. Pilih Metode Pengambilan
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { value: OrderMethod.DELIVERY, label: 'Delivery', Icon: Truck },
                    { value: OrderMethod.PICKUP, label: 'Bungkus / Take Away', Icon: Store },
                    { value: OrderMethod.DINE_IN, label: 'Dine In / Makan di Tempat', Icon: Utensils },
                  ].map(({ value, label, Icon }) => {
                    const active = method === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setMethod(value);
                          if (
                            paymentMethod === PaymentMethod.COD ||
                            paymentMethod === PaymentMethod.CASH
                          ) {
                            setPaymentMethod(
                              value === OrderMethod.DELIVERY
                                ? PaymentMethod.COD
                                : PaymentMethod.CASH
                            );
                          }
                        }}
                        className={`py-3 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#246B45] text-white border-[#246B45] shadow-xs'
                            : 'bg-white text-[#24352B] border-[#D5E9D8] hover:bg-[#EAF4EC]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Customer Contact */}
              <div className={`grid grid-cols-1 ${method === OrderMethod.DELIVERY ? 'sm:grid-cols-2' : ''} gap-4`}>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                    {method === OrderMethod.DELIVERY ? 'Nama Penerima *' : 'Nama Lengkap *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30 focus:border-[#246B45]"
                  />
                </div>
                {method === OrderMethod.DELIVERY && (
                  <div>
                    <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                      Nomor WhatsApp / Telepon *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Contoh: 085812345678"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30 focus:border-[#246B45]"
                    />
                  </div>
                )}
              </div>

              {/* Dynamic Method Fields */}
              {method === OrderMethod.DELIVERY && (
                <div className="space-y-4 p-4 rounded-2xl bg-[#F8FBF8] border border-[#D5E9D8]">
                  <h3 className="text-sm font-semibold text-[#174B32]">
                    Detail Pengiriman (Delivery)
                  </h3>

                  {!activeZonesAvailable ? (
                    <div className="p-4 rounded-xl bg-white border border-[#D5E9D8] text-sm text-[#24352B] space-y-2.5">
                      <p className="font-semibold text-[#174B32]">
                        Wilayah pengiriman &amp; tarif ongkir belum tersedia saat ini.
                      </p>
                      <p className="text-xs text-[#24352B]/75 leading-relaxed">
                        Untuk pengantaran ke lokasi Anda, silakan hubungi restoran langsung melalui WhatsApp resmi kami, atau pilih metode Bungkus / Take Away atau Dine In / Makan di Tempat.
                      </p>
                      <a
                        href={`https://wa.me/${waClean}?text=${encodeURIComponent('Halo Nirwana River Cafe & Resto, saya ingin menanyakan ketersediaan dan biaya pengiriman ke lokasi saya.')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#246B45] hover:bg-[#174B32]"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Hubungi Restoran ({settings.restaurant.phone})</span>
                      </a>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                          Pilih Wilayah Pengiriman *
                        </label>
                        <select
                          value={deliveryZoneId}
                          onChange={(e) => {
                            const zId = e.target.value;
                            setDeliveryZoneId(zId);
                            const z = deliveryZones.find((item) => item.id === zId);
                            if (z) setDeliveryDistrict(z.name);
                          }}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30 focus:border-[#246B45]"
                        >
                          <option value="">-- Pilih Wilayah --</option>
                          {deliveryZones.map((zone) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.name} — Ongkir {formatRupiah(zone.fee)}
                              {zone.estimatedTime ? ` (Est. ${zone.estimatedTime})` : ''}
                            </option>
                          ))}
                        </select>
                        {selectedZone && (
                          <div className="mt-2 text-xs text-[#246B45] flex flex-wrap gap-x-3 gap-y-1">
                            <span>Ongkir: {formatRupiah(selectedZone.fee)}</span>
                            {selectedZone.estimatedTime && (
                              <span>Estimasi: {selectedZone.estimatedTime}</span>
                            )}
                            {selectedZone.minOrderEnabled && (
                              <span>
                                Min. Pembelian: {formatRupiah(selectedZone.minOrder)}
                              </span>
                            )}
                          </div>
                        )}
                        {minOrderBlocked && selectedZone && (
                          <p className="mt-1.5 text-xs font-medium text-red-700">
                            Subtotal Anda belum mencapai minimum pembelian ({formatRupiah(selectedZone.minOrder)}).
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                          Alamat Lengkap *
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="Jalan, RT/RW, Nomor Rumah, Desa/Kelurahan"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30 focus:border-[#246B45]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                            Kecamatan
                          </label>
                          <input
                            type="text"
                            value={deliveryDistrict}
                            onChange={(e) => setDeliveryDistrict(e.target.value)}
                            placeholder="Contoh: Cipanas"
                            className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                            Patokan Lokasi
                          </label>
                          <input
                            type="text"
                            value={deliveryLandmark}
                            onChange={(e) => setDeliveryLandmark(e.target.value)}
                            placeholder="Contoh: Dekat Masjid / Gerbang Hijau"
                            className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                          Catatan Kurir
                        </label>
                        <input
                          type="text"
                          value={courierNotes}
                          onChange={(e) => setCourierNotes(e.target.value)}
                          placeholder="Contoh: Hubungi via WhatsApp saat tiba"
                          className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              {method === OrderMethod.PICKUP && (
                <div className="space-y-4 p-4 rounded-2xl bg-[#F8FBF8] border border-[#D5E9D8]">
                  <h3 className="text-sm font-semibold text-[#174B32]">
                    Detail Bungkus / Take Away
                  </h3>
                  <div>
                    <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                      Waktu Pengambilan *
                    </label>
                    <input
                      type="text"
                      required
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      placeholder="Contoh: Hari ini jam 13:30 / 30 menit lagi"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                      Catatan Pesanan
                    </label>
                    <input
                      type="text"
                      value={generalNotes}
                      onChange={(e) => setGeneralNotes(e.target.value)}
                      placeholder="Contoh: Sambal dipisah, tidak pedas"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                    />
                  </div>
                </div>
              )}

              {method === OrderMethod.DINE_IN && (
                <div className="space-y-4 p-4 rounded-2xl bg-[#F8FBF8] border border-[#D5E9D8]">
                  <h3 className="text-sm font-semibold text-[#174B32]">
                    Detail Dine In / Makan di Tempat
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                        Jumlah Orang *
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        required
                        value={dineInGuests}
                        onChange={(e) => setDineInGuests(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                        Nomor Meja (jika tersedia)
                      </label>
                      <input
                        type="text"
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        placeholder="Contoh: Meja 04 / Saung Sungai"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                      Catatan Pesanan
                    </label>
                    <input
                      type="text"
                      value={generalNotes}
                      onChange={(e) => setGeneralNotes(e.target.value)}
                      placeholder="Contoh: Catatan khusus hidangan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                    />
                  </div>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-semibold text-[#174B32] mb-2.5">
                  2. Metode Pembayaran
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {settings.payment.codEnabled && (
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethod(
                          method === OrderMethod.DELIVERY
                            ? PaymentMethod.COD
                            : PaymentMethod.CASH
                        )
                      }
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        paymentMethod === PaymentMethod.COD ||
                        paymentMethod === PaymentMethod.CASH
                          ? 'border-[#246B45] bg-[#EAF4EC]/70'
                          : 'border-[#D5E9D8] bg-white hover:bg-[#F8FBF8]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-sm text-[#174B32]">
                        <Banknote className="w-4 h-4 text-[#246B45]" />
                        <span>{method === OrderMethod.DELIVERY ? 'COD' : 'Cash'}</span>
                      </div>
                      <p className="text-xs text-[#24352B]/75 mt-1">
                        {method === OrderMethod.PICKUP
                          ? 'Bayar cash langsung saat mengambil pesanan di restoran.'
                          : method === OrderMethod.DINE_IN
                          ? 'Bayar cash langsung di kasir restoran.'
                          : 'Bayar di tempat saat pesanan diterima di alamat tujuan.'}
                      </p>
                    </button>
                  )}

                  {settings.payment.qrisEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod(PaymentMethod.QRIS)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        paymentMethod === PaymentMethod.QRIS
                          ? 'border-[#246B45] bg-[#EAF4EC]/70'
                          : 'border-[#D5E9D8] bg-white hover:bg-[#F8FBF8]'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-semibold text-sm text-[#174B32]">
                        <QrCode className="w-4 h-4 text-[#246B45]" />
                        <span>QRIS</span>
                      </div>
                      <p className="text-xs text-[#24352B]/75 mt-1">
                        Scan QRIS resmi restoran dan kirim bukti pembayaran via WhatsApp.
                      </p>
                    </button>
                  )}
                </div>

                {/* QRIS Preview Info Box */}
                {paymentMethod === PaymentMethod.QRIS && (
                  <div className="mt-3 p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8]">
                    {settings.payment.qrisImageUrl ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#174B32]">
                            Pembayaran QRIS Tersedia
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowQrisPreview((p) => !p)}
                            className="text-xs font-semibold text-[#246B45] underline cursor-pointer"
                          >
                            {showQrisPreview ? 'Sembunyikan QRIS' : 'Lihat QRIS'}
                          </button>
                        </div>
                        {showQrisPreview && (
                          <div className="flex justify-center p-3 bg-white rounded-xl border border-[#D5E9D8]">
                            <img
                              src={settings.payment.qrisImageUrl}
                              alt="QRIS Nirwana River Cafe"
                              referrerPolicy="no-referrer"
                              className="w-full max-w-[280px] h-auto object-contain rounded-lg"
                            />
                          </div>
                        )}
                        <p className="text-xs text-[#24352B]/75 leading-relaxed">
                          {settings.payment.qrisInstructions}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-[#174B32]">
                        Informasi QRIS akan segera tersedia.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Order Summary Column */}
            <div className="lg:col-span-5">
              <div className="bg-[#F8FBF8] rounded-2xl border border-[#D5E9D8] p-5 sticky top-0 space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#174B32]">
                  Ringkasan Pesanan
                </h3>

                <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
                  {items.map((it) => (
                    <div
                      key={it.menuItemId}
                      className="flex items-start justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#24352B] truncate">{it.name}</p>
                        <p className="text-xs text-[#24352B]/65 tabular-nums">
                          {it.quantity} × {formatRupiah(it.price)}
                        </p>
                      </div>
                      <span className="font-semibold text-[#174B32] tabular-nums shrink-0">
                        {formatRupiah(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-[#D5E9D8] space-y-2 text-sm">
                  <div className="flex justify-between text-[#24352B]/80">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium">{formatRupiah(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#24352B]/80">
                    <span>Ongkos Kirim</span>
                    <span className="tabular-nums font-medium">
                      {method === OrderMethod.DELIVERY
                        ? selectedZone
                          ? formatRupiah(shippingFee)
                          : 'Pilih wilayah'
                        : 'Rp0'}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#174B32] pt-2 border-t border-[#D5E9D8]">
                    <span>Total Pembayaran</span>
                    <span className="tabular-nums">{formatRupiah(total)}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white border border-[#D5E9D8] text-xs text-[#24352B]/80 leading-relaxed">
                  Pesanan belum dianggap diterima dan pembayaran belum dianggap berhasil sampai dikonfirmasi oleh pihak restoran.
                </div>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    (method === OrderMethod.DELIVERY && (!activeZonesAvailable || Boolean(minOrderBlocked)))
                  }
                  className="w-full py-3.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-sm"
                >
                  {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan & Lanjut ke WhatsApp'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
