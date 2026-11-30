export enum OrderMethod {
  DELIVERY = 'Delivery',
  PICKUP = 'Bungkus / Take Away',
  DINE_IN = 'Dine In / Makan di Tempat',
}

export enum PaymentMethod {
  COD = 'COD',
  CASH = 'Cash',
  QRIS = 'QRIS',
}

export enum OrderStatus {
  MENUNGGU_KONFIRMASI = 'Menunggu Konfirmasi',
  PESANAN_DIKONFIRMASI = 'Pesanan Dikonfirmasi',
  MENUNGGU_PEMBAYARAN = 'Menunggu Pembayaran',
  PEMBAYARAN_DIVERIFIKASI = 'Pembayaran Diverifikasi',
  SEDANG_DIPROSES = 'Sedang Diproses',
  SIAP_DIAMBIL = 'Siap Diambil',
  SEDANG_DIANTAR = 'Sedang Diantar',
  SELESAI = 'Selesai',
  DIBATALKAN = 'Dibatalkan',
}

export enum PaymentStatus {
  BELUM_DIBAYAR = 'Belum Dibayar',
  MENUNGGU_VERIFIKASI = 'Menunggu Verifikasi',
  SUDAH_DIBAYAR = 'Sudah Dibayar',
  DIBATALKAN = 'Dibatalkan',
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  categoryId: string;
  categoryName?: string;
  name: string;
  price: number;
  description: string;
  imageUrl: string;
  isBestSeller: boolean;
  isFeatured: boolean;
  isAvailable: boolean;
  subGroup?: string;
  sortOrder: number;
}

export interface CartItem {
  menuItemId: string;
  name: string;
  price: number;
  imageUrl: string;
  categoryName: string;
  quantity: number;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  minOrder: number;
  minOrderEnabled: boolean;
  estimatedTime: string;
  isActive: boolean;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  method: OrderMethod;
  paymentMethod: PaymentMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryAddress: string;
  deliveryDistrict: string;
  deliveryZoneId: string;
  deliveryLandmark: string;
  courierNotes: string;
  pickupTime: string;
  dineInGuests: number | null;
  tableNumber: string;
  generalNotes: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  sortOrder: number;
}

export interface BusinessSettings {
  restaurant: {
    name: string;
    logoUrl: string;
    address: string;
    phone: string;
    whatsapp: string;
    email: string;
    mapsUrl: string;
    instagram: string;
    openTime: string;
    closeTime: string;
    weekdayOpenTime: string;
    weekdayCloseTime: string;
    weekendOpenTime: string;
    weekendCloseTime: string;
  };
  payment: {
    codEnabled: boolean;
    qrisEnabled: boolean;
    qrisImageUrl: string;
    qrisInstructions: string;
  };
  orderConfig: {
    prefix: string;
    dateFormat: string;
  };
  website: {
    heroHeadline: string;
    heroDescription: string;
    heroImageUrl: string;
    aboutTitle: string;
    aboutDescription: string;
    footerDescription: string;
  };
}

export interface DashboardStats {
  totalOrders: number;
  todayOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  totalMenuItems: number;
  availableMenuItems: number;
  topProducts: Array<{
    itemName: string;
    totalQty: number;
    totalSales: number;
  }>;
}
