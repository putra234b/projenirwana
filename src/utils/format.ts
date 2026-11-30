import { BusinessSettings, Order } from '../types';

export function formatRupiah(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}

export interface OperationalScheduleDisplay {
  weekdayHours: string;
  weekendHours: string;
  weekdayOpenRaw: string;
  weekdayCloseRaw: string;
  weekendOpenRaw: string;
  weekendCloseRaw: string;
}

export interface OperationalStatusInfo {
  isOpen: boolean;
  label: 'Sedang Buka' | 'Sedang Tutup';
  dayName: string;
  isWeekend: boolean;
  todayHours: string;
  currentTimeWIB: string;
  schedule: OperationalScheduleDisplay;
}

export function normalizeTime24h(raw: string | undefined, fallback: string): string {
  const cleaned = String(raw || '').trim().replace(/\s*WIB$/i, '').replace('.', ':');
  const match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallback;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallback;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDot(hhmm: string): string {
  return hhmm.replace(':', '.');
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getOperationalSchedule(
  restaurant?: Partial<BusinessSettings['restaurant']>
): OperationalScheduleDisplay {
  const weekdayOpenRaw = normalizeTime24h(
    restaurant?.weekdayOpenTime || restaurant?.openTime,
    '10:00'
  );
  const weekdayCloseRaw = normalizeTime24h(
    restaurant?.weekdayCloseTime || restaurant?.closeTime,
    '22:00'
  );
  const weekendOpenRaw = normalizeTime24h(restaurant?.weekendOpenTime, '10:00');
  const weekendCloseRaw = normalizeTime24h(restaurant?.weekendCloseTime, '00:00');

  return {
    weekdayHours: `${formatTimeDot(weekdayOpenRaw)} – ${formatTimeDot(weekdayCloseRaw)} WIB`,
    weekendHours: `${formatTimeDot(weekendOpenRaw)} – ${formatTimeDot(weekendCloseRaw)} WIB`,
    weekdayOpenRaw,
    weekdayCloseRaw,
    weekendOpenRaw,
    weekendCloseRaw,
  };
}

const WEEKDAY_INDONESIAN_MAP: Record<string, { name: string; index: number }> = {
  Sun: { name: 'Minggu', index: 0 },
  Mon: { name: 'Senin', index: 1 },
  Tue: { name: 'Selasa', index: 2 },
  Wed: { name: 'Rabu', index: 3 },
  Thu: { name: 'Kamis', index: 4 },
  Fri: { name: 'Jumat', index: 5 },
  Sat: { name: 'Sabtu', index: 6 },
};

export function getOperationalStatusWIB(
  restaurant?: Partial<BusinessSettings['restaurant']>,
  now: Date = new Date()
): OperationalStatusInfo {
  const schedule = getOperationalSchedule(restaurant);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekdayShort = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value || '0');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value || '0');
  const nowMinutes = hour * 60 + minute;

  const dayMeta = WEEKDAY_INDONESIAN_MAP[weekdayShort] || WEEKDAY_INDONESIAN_MAP.Mon;
  const isWeekend = dayMeta.index === 0 || dayMeta.index === 6;

  const todayOpen = toMinutes(isWeekend ? schedule.weekendOpenRaw : schedule.weekdayOpenRaw);
  const todayClose = toMinutes(isWeekend ? schedule.weekendCloseRaw : schedule.weekdayCloseRaw);

  const yesterdayIndex = (dayMeta.index + 6) % 7;
  const wasYesterdayWeekend = yesterdayIndex === 0 || yesterdayIndex === 6;
  const prevOpen = toMinutes(
    wasYesterdayWeekend ? schedule.weekendOpenRaw : schedule.weekdayOpenRaw
  );
  const prevClose = toMinutes(
    wasYesterdayWeekend ? schedule.weekendCloseRaw : schedule.weekdayCloseRaw
  );

  let isOpen = false;
  if (todayClose > todayOpen) {
    isOpen = nowMinutes >= todayOpen && nowMinutes < todayClose;
  } else if (todayClose === 0 && todayOpen > 0) {
    // Closing at 00:00 means midnight at the end of that day (10:00 - 24:00)
    isOpen = nowMinutes >= todayOpen && nowMinutes < 1440;
  } else if (todayClose < todayOpen) {
    // Explicitly configured overnight shift past 00:00 (e.g. 10:00 - 02:00)
    isOpen = nowMinutes >= todayOpen;
  }

  // Carry-over from previous day only if previous close was strictly past midnight (00:01..open-1)
  if (!isOpen && prevClose > 0 && prevClose < prevOpen && nowMinutes < prevClose) {
    isOpen = true;
  }

  const currentTimeWIB = `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')} WIB`;

  return {
    isOpen,
    label: isOpen ? 'Sedang Buka' : 'Sedang Tutup',
    dayName: dayMeta.name,
    isWeekend,
    todayHours: isWeekend ? schedule.weekendHours : schedule.weekdayHours,
    currentTimeWIB,
    schedule,
  };
}

export function formatPaymentMethodLabel(
  paymentMethod: string,
  orderMethod?: string
): string {
  if (paymentMethod === 'Cash') return 'Cash';
  if (paymentMethod === 'COD') {
    if (orderMethod && orderMethod !== 'Delivery') {
      return 'Cash';
    }
    return 'COD';
  }
  return paymentMethod || '-';
}

export function buildWhatsAppOrderUrl(
  whatsappNumber: string,
  order: Order
): string {
  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '') || '6285881330390';

  const productLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.itemName}\n   Jumlah: ${item.quantity}\n   Harga: ${formatRupiah(item.unitPrice)}\n   Subtotal: ${formatRupiah(item.subtotal)}`
    )
    .join('\n');

  let addressBlock = '-';
  if (order.method === 'Delivery') {
    const parts = [
      order.deliveryAddress,
      order.deliveryDistrict ? `Kec./Wilayah: ${order.deliveryDistrict}` : '',
      order.deliveryLandmark ? `Patokan: ${order.deliveryLandmark}` : '',
    ].filter(Boolean);
    addressBlock = parts.join(' | ');
  } else if (order.method === 'Bungkus / Take Away' || String(order.method) === 'Pickup') {
    addressBlock = `Bungkus / Take Away (Waktu Pengambilan: ${order.pickupTime || '-'})`;
  } else if (order.method === 'Dine In / Makan di Tempat' || String(order.method) === 'Dine In') {
    addressBlock = `Dine In / Makan di Tempat (${order.dineInGuests || 1} orang${order.tableNumber ? `, Meja ${order.tableNumber}` : ''})`;
  }

  const noteParts = [order.courierNotes, order.generalNotes].filter(Boolean);
  const notesBlock = noteParts.length > 0 ? noteParts.join(' | ') : '-';

  const ongkirText =
    order.method === 'Delivery' ? formatRupiah(order.shippingFee) : 'Rp0 (Non-Delivery)';

  const phoneLine =
    order.method === 'Delivery' && order.customerPhone
      ? `\nNomor HP: ${order.customerPhone}`
      : '';

  const message = `HALO NIRWANA RIVER CAFE & RESTO

Saya ingin melakukan pemesanan.

Nomor Pesanan: ${order.orderNumber}

Nama: ${order.customerName}${phoneLine}
Metode: ${order.method}
Pembayaran: ${formatPaymentMethodLabel(order.paymentMethod, order.method)}

DETAIL PESANAN:

${productLines}

Subtotal: ${formatRupiah(order.subtotal)}
Ongkir: ${ongkirText}
TOTAL: ${formatRupiah(order.total)}

Alamat: ${addressBlock}
Catatan: ${notesBlock}

Mohon konfirmasi pesanan saya.

Terima kasih.`;

  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppPaymentConfirmUrl(
  whatsappNumber: string,
  order: Order
): string {
  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '') || '6285881330390';
  const message = `HALO NIRWANA RIVER CAFE & RESTO

Saya ingin mengonfirmasi pembayaran QRIS untuk pesanan:

Nomor Pesanan: ${order.orderNumber}
Nama: ${order.customerName}
Total Pembayaran: ${formatRupiah(order.total)}

Berikut saya lampirkan bukti pembayarannya. Mohon diverifikasi. Terima kasih.`;

  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}
