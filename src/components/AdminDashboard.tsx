import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  Settings,
  Globe,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Upload,
  ArrowLeft,
  ShieldCheck,
  Image as ImageIcon,
  X,
  RefreshCw,
  Clock,
} from 'lucide-react';
import {
  BusinessSettings,
  Category,
  DashboardStats,
  DeliveryZone,
  GalleryItem,
  MenuItem,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../types';
import { formatPaymentMethodLabel, formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';
import { BrandLogo } from './BrandLogo';
import { OperationalStatusBadge, useOperationalStatus } from './OperationalStatusBadge';

type AdminTab = 'dashboard' | 'menu' | 'orders' | 'business' | 'website';

interface AdminDashboardProps {
  categories: Category[];
  menuItems: MenuItem[];
  galleryItems: GalleryItem[];
  settings: BusinessSettings;
  onExitAdmin: () => void;
  onRefreshPublicData: () => Promise<void>;
  onShowToast: (type: 'success' | 'error', msg: string) => void;
}

const ORDER_STATUS_LIST: OrderStatus[] = [
  OrderStatus.MENUNGGU_KONFIRMASI,
  OrderStatus.PESANAN_DIKONFIRMASI,
  OrderStatus.MENUNGGU_PEMBAYARAN,
  OrderStatus.PEMBAYARAN_DIVERIFIKASI,
  OrderStatus.SEDANG_DIPROSES,
  OrderStatus.SIAP_DIAMBIL,
  OrderStatus.SEDANG_DIANTAR,
  OrderStatus.SELESAI,
  OrderStatus.DIBATALKAN,
];

const PAYMENT_STATUS_LIST: PaymentStatus[] = [
  PaymentStatus.BELUM_DIBAYAR,
  PaymentStatus.MENUNGGU_VERIFIKASI,
  PaymentStatus.SUDAH_DIBAYAR,
  PaymentStatus.DIBATALKAN,
];

async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file.'));
    reader.readAsDataURL(file);
  });
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  categories,
  menuItems,
  galleryItems,
  settings,
  onExitAdmin,
  onRefreshPublicData,
  onShowToast,
}) => {
  // Auth state (Bearer token kept strictly in React memory)
  const [token, setToken] = useState<string>('');
  const [authChecking, setAuthChecking] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [envLocked, setEnvLocked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [claimConfirmPassword, setClaimConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Active tab & admin data
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  // Menu filter & modal state
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCatFilter, setMenuCatFilter] = useState('all');
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [isAddingMenu, setIsAddingMenu] = useState(false);
  const [menuForm, setMenuForm] = useState({
    name: '',
    categoryId: categories[0]?.id || '',
    price: '',
    description: '',
    subGroup: '',
    imageUrl: '',
    isBestSeller: false,
    isFeatured: false,
    isAvailable: true,
  });
  const [newCategoryName, setNewCategoryName] = useState('');

  // Order filter & detail modal
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Business & Website Settings draft
  const [settingsDraft, setSettingsDraft] = useState<BusinessSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const previewOpStatus = useOperationalStatus(settingsDraft.restaurant);

  // Delivery Zone Form
  const [zoneForm, setZoneForm] = useState({
    id: '',
    name: '',
    fee: '',
    minOrder: '0',
    minOrderEnabled: false,
    estimatedTime: '',
    isActive: true,
  });

  // Gallery upload form
  const [galTitle, setGalTitle] = useState('');
  const [galCategory, setGalCategory] = useState('Hidangan');
  const [galImageUrl, setGalImageUrl] = useState('');

  // Change credentials form
  const [newUsername, setNewUsername] = useState('');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const checkAuthStatus = useCallback(async (currentToken: string) => {
    setAuthChecking(true);
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : {},
      });
      const data = await res.json();
      setAuthConfigured(Boolean(data.configured));
      setEnvLocked(Boolean(data.envLocked));
      setAuthenticated(Boolean(data.authenticated));
    } catch {
      setAuthError('Gagal memeriksa status autentikasi.');
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus(token);
  }, [checkAuthStatus, token]);

  const fetchAdminData = useCallback(async (authToken: string) => {
    if (!authToken) return;
    setLoadingAdminData(true);
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [dashRes, ordRes, zoneRes] = await Promise.all([
        fetch('/api/admin/dashboard', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/delivery-zones', { headers }),
      ]);
      if (dashRes.status === 401 || ordRes.status === 401) {
        setToken('');
        setAuthenticated(false);
        return;
      }
      const [dashData, ordData, zoneData] = await Promise.all([
        dashRes.json(),
        ordRes.json(),
        zoneRes.json(),
      ]);
      setStats(dashData.stats || null);
      setOrders(ordData.orders || []);
      setDeliveryZones(zoneData.zones || []);
    } catch {
      onShowToast('error', 'Gagal memuat data dashboard.');
    } finally {
      setLoadingAdminData(false);
    }
  }, [onShowToast]);

  useEffect(() => {
    if (authenticated && token) {
      fetchAdminData(token);
    }
  }, [authenticated, token, fetchAdminData]);

  const uploadImageFile = async (file: File): Promise<string | null> => {
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type)) {
      onShowToast('error', 'Format gambar harus PNG, JPG, atau WebP.');
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      onShowToast('error', 'Ukuran gambar maksimal 5 MB.');
      return null;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal mengunggah gambar.');
        return null;
      }
      return data.url;
    } catch {
      onShowToast('error', 'Terjadi kesalahan saat mengunggah gambar.');
      return null;
    }
  };

  // Auth handlers
  const handleClaimPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (loginUsername.trim().length < 3) {
      setAuthError('Username minimal 3 karakter.');
      return;
    }
    if (loginPassword.length < 8) {
      setAuthError('Password minimal 8 karakter.');
      return;
    }
    if (loginPassword !== claimConfirmPassword) {
      setAuthError('Konfirmasi password tidak cocok.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Gagal membuat akun admin.');
        return;
      }
      setToken(data.token);
      setAuthenticated(true);
      setAuthConfigured(true);
      setLoginUsername('');
      setLoginPassword('');
      setClaimConfirmPassword('');
      onShowToast('success', 'Akun admin berhasil dibuat dan Anda telah masuk.');
    } catch {
      setAuthError('Gagal terhubung ke server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginUsername.trim()) {
      setAuthError('Username wajib diisi.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginUsername.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Login gagal.');
        return;
      }
      setToken(data.token);
      setAuthenticated(true);
      setLoginUsername('');
      setLoginPassword('');
      onShowToast('success', 'Selamat datang di Dashboard Admin.');
    } catch {
      setAuthError('Gagal terhubung ke server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // Menu CRUD handlers
  const openAddMenu = () => {
    setEditingMenu(null);
    setIsAddingMenu(true);
    setMenuForm({
      name: '',
      categoryId: categories[0]?.id || '',
      price: '',
      description: '',
      subGroup: '',
      imageUrl: '',
      isBestSeller: false,
      isFeatured: false,
      isAvailable: true,
    });
  };

  const openEditMenu = (item: MenuItem) => {
    setIsAddingMenu(false);
    setEditingMenu(item);
    setMenuForm({
      name: item.name,
      categoryId: item.categoryId,
      price: String(item.price),
      description: item.description,
      subGroup: item.subGroup || '',
      imageUrl: item.imageUrl,
      isBestSeller: item.isBestSeller,
      isFeatured: item.isFeatured,
      isAvailable: item.isAvailable,
    });
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: menuForm.name.trim(),
      categoryId: menuForm.categoryId,
      price: Number(menuForm.price),
      description: menuForm.description.trim(),
      subGroup: menuForm.subGroup.trim(),
      imageUrl: menuForm.imageUrl.trim(),
      isBestSeller: menuForm.isBestSeller,
      isFeatured: menuForm.isFeatured,
      isAvailable: menuForm.isAvailable,
    };

    try {
      const url = editingMenu ? `/api/admin/menu/${editingMenu.id}` : '/api/admin/menu';
      const method = editingMenu ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal menyimpan menu.');
        return;
      }
      onShowToast('success', editingMenu ? 'Menu berhasil diperbarui.' : 'Menu baru ditambahkan.');
      setEditingMenu(null);
      setIsAddingMenu(false);
      await onRefreshPublicData();
      await fetchAdminData(token);
    } catch {
      onShowToast('error', 'Terjadi kesalahan saat menyimpan menu.');
    }
  };

  const handleQuickToggleAvailable = async (item: MenuItem) => {
    try {
      const res = await fetch(`/api/admin/menu/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      if (!res.ok) {
        onShowToast('error', 'Gagal mengubah ketersediaan menu.');
        return;
      }
      await onRefreshPublicData();
      onShowToast('success', `${item.name} ${!item.isAvailable ? 'Tersedia' : 'Ditandai Habis'}.`);
    } catch {
      onShowToast('error', 'Gagal memperbarui menu.');
    }
  };

  const handleDeleteMenu = async (item: MenuItem) => {
    try {
      const res = await fetch(`/api/admin/menu/${item.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        onShowToast('error', 'Gagal menghapus menu.');
        return;
      }
      onShowToast('success', `Menu "${item.name}" dihapus.`);
      await onRefreshPublicData();
      await fetchAdminData(token);
    } catch {
      onShowToast('error', 'Gagal menghapus menu.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal menambah kategori.');
        return;
      }
      setNewCategoryName('');
      await onRefreshPublicData();
      onShowToast('success', 'Kategori ditambahkan.');
    } catch {
      onShowToast('error', 'Gagal menambah kategori.');
    }
  };

  // Order Status Update
  const handleUpdateOrderStatus = async (
    orderId: string,
    orderStatus: OrderStatus,
    paymentStatus: PaymentStatus
  ) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderStatus, paymentStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal memperbarui status.');
        return;
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(data.order);
      }
      await fetchAdminData(token);
      onShowToast('success', `Status pesanan ${data.order.orderNumber} diperbarui.`);
    } catch {
      onShowToast('error', 'Gagal memperbarui status pesanan.');
    }
  };

  // Save Business / Website Settings
  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settingsDraft),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal menyimpan pengaturan.');
        return;
      }
      setSettingsDraft(data.settings);
      await onRefreshPublicData();
      onShowToast('success', 'Pengaturan bisnis dan website berhasil disimpan.');
    } catch {
      onShowToast('error', 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Delivery Zone CRUD
  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: zoneForm.name.trim(),
      fee: Number(zoneForm.fee),
      minOrder: Number(zoneForm.minOrder || 0),
      minOrderEnabled: zoneForm.minOrderEnabled,
      estimatedTime: zoneForm.estimatedTime.trim(),
      isActive: zoneForm.isActive,
    };
    try {
      const url = zoneForm.id
        ? `/api/admin/delivery-zones/${zoneForm.id}`
        : '/api/admin/delivery-zones';
      const method = zoneForm.id ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal menyimpan wilayah delivery.');
        return;
      }
      setZoneForm({
        id: '',
        name: '',
        fee: '',
        minOrder: '0',
        minOrderEnabled: false,
        estimatedTime: '',
        isActive: true,
      });
      await fetchAdminData(token);
      await onRefreshPublicData();
      onShowToast('success', 'Wilayah delivery berhasil disimpan.');
    } catch {
      onShowToast('error', 'Gagal menyimpan wilayah delivery.');
    }
  };

  const handleDeleteZone = async (id: string) => {
    try {
      await fetch(`/api/admin/delivery-zones/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchAdminData(token);
      await onRefreshPublicData();
      onShowToast('success', 'Wilayah delivery dihapus.');
    } catch {
      onShowToast('error', 'Gagal menghapus wilayah.');
    }
  };

  // Gallery CRUD
  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galTitle.trim() || !galImageUrl.trim()) {
      onShowToast('error', 'Judul dan gambar galeri wajib diisi.');
      return;
    }
    try {
      const res = await fetch('/api/admin/gallery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: galTitle.trim(),
          category: galCategory,
          imageUrl: galImageUrl.trim(),
        }),
      });
      if (!res.ok) {
        onShowToast('error', 'Gagal menambah foto galeri.');
        return;
      }
      setGalTitle('');
      setGalImageUrl('');
      await onRefreshPublicData();
      onShowToast('success', 'Foto galeri berhasil ditambahkan.');
    } catch {
      onShowToast('error', 'Gagal menambah foto galeri.');
    }
  };

  const handleDeleteGallery = async (id: string) => {
    try {
      await fetch(`/api/admin/gallery/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await onRefreshPublicData();
      onShowToast('success', 'Foto galeri dihapus.');
    } catch {
      onShowToast('error', 'Gagal menghapus foto galeri.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: currPass,
          newPassword: newPass,
          newUsername: newUsername.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onShowToast('error', data.error || 'Gagal mengganti kredensial.');
        return;
      }
      setNewUsername('');
      setCurrPass('');
      setNewPass('');
      onShowToast('success', 'Kredensial administrator berhasil diperbarui.');
    } catch {
      onShowToast('error', 'Gagal memperbarui kredensial.');
    }
  };

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (menuCatFilter !== 'all' && m.categoryId !== menuCatFilter) return false;
      if (q && !`${m.name} ${m.categoryName || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, menuSearch, menuCatFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (
        q &&
        !`${o.orderNumber} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  // ============================================================
  // LOGIN / FIRST-RUN CLAIM VIEW
  // ============================================================
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F8FBF8] flex items-center justify-center p-4">
        <p className="text-sm text-[#246B45]">Memeriksa akses administrator...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#F8FBF8] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#D5E9D8] shadow-lg p-7 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-[#174B32]">
              <BrandLogo logoUrl={settings.restaurant.logoUrl} alt={settings.restaurant.name} size="sm" />
              <div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#246B45]" />
                  <span className="font-serif text-lg font-bold">Dashboard &amp; Admin</span>
                </div>
                <p className="text-[11px] text-[#246B45]">{settings.restaurant.name}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="text-xs font-semibold text-[#246B45] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Ke Website</span>
            </button>
          </div>

          {!authConfigured && !envLocked ? (
            <form onSubmit={handleClaimPassword} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#EAF4EC] border border-[#D5E9D8] text-xs text-[#174B32] leading-relaxed">
                Aktivasi pertama: tetapkan username dan password administrator untuk melindungi Dashboard {settings.restaurant.name}.
              </div>
              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {authError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Username Administrator
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Masukkan username admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Password Baru (min. 8 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Konfirmasi Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={claimConfirmPassword}
                  onChange={(e) => setClaimConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] cursor-pointer"
              >
                {authSubmitting ? 'Menyimpan...' : 'Aktifkan & Masuk Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <p className="text-xs text-[#24352B]/75">
                Masukkan username dan password administrator untuk mengelola menu, gambar produk, pesanan, dan pengaturan restoran.
              </p>
              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {authError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  placeholder="Masukkan username admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Password Administrator
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5E9D8] text-sm focus:outline-none focus:ring-2 focus:ring-[#246B45]/30"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] cursor-pointer"
              >
                {authSubmitting ? 'Memverifikasi...' : 'Masuk Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ============================================================
  // AUTHENTICATED ADMIN WORKSPACE
  // ============================================================
  const navItems: Array<{ id: AdminTab; label: string; Icon: React.ElementType }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'menu', label: 'Kelola Menu & Gambar', Icon: UtensilsCrossed },
    { id: 'orders', label: 'Kelola Pesanan', Icon: ClipboardList },
    { id: 'business', label: 'Pengaturan Bisnis', Icon: Settings },
    { id: 'website', label: 'Pengaturan Website', Icon: Globe },
  ];

  return (
    <div className="min-h-screen bg-[#F8FBF8] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#D5E9D8] shrink-0 flex flex-col">
        <div className="px-5 py-4 border-b border-[#D5E9D8] flex items-center justify-between">
          <div>
            <p className="font-serif text-lg font-bold text-[#174B32]">Nirwana River</p>
            <p className="text-[11px] text-[#246B45]">Dashboard Administrator</p>
          </div>
          <button
            type="button"
            onClick={onExitAdmin}
            className="lg:hidden text-xs font-semibold text-[#246B45] inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Website</span>
          </button>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#246B45] text-white'
                    : 'text-[#24352B] hover:bg-[#EAF4EC]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-[#D5E9D8] space-y-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#174B32] bg-[#F8FBF8] border border-[#D5E9D8] hover:bg-[#EAF4EC] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Website</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setToken('');
              setAuthenticated(false);
            }}
            className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Sesi</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-6xl">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#174B32]">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h1>
          <button
            type="button"
            onClick={() => fetchAdminData(token)}
            disabled={loadingAdminData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D5E9D8] text-xs font-semibold text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
            <span>Segarkan Data</span>
          </button>
        </div>

        {/* TAB A: DASHBOARD */}
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Pesanan', val: String(stats.totalOrders) },
                { label: 'Pesanan Hari Ini', val: String(stats.todayOrders) },
                { label: 'Total Transaksi', val: formatRupiah(stats.totalRevenue) },
                { label: 'Menunggu Konfirmasi', val: String(stats.pendingOrders) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-white rounded-2xl border border-[#D5E9D8] p-5"
                >
                  <p className="text-xs font-medium text-[#246B45]">{kpi.label}</p>
                  <p className="text-2xl font-bold text-[#174B32] mt-1.5 tabular-nums">
                    {kpi.val}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-[#D5E9D8] p-5">
                <h2 className="font-serif text-lg font-bold text-[#174B32] mb-4">
                  Statistik Produk Terlaris
                </h2>
                {stats.topProducts.length === 0 ? (
                  <p className="text-sm text-[#24352B]/65">
                    Belum ada transaksi pesanan yang masuk.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#D5E9D8] text-xs text-[#246B45] text-left">
                          <th className="py-2 font-semibold">Menu</th>
                          <th className="py-2 font-semibold text-right">Terjual</th>
                          <th className="py-2 font-semibold text-right">Nilai</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAF4EC]">
                        {stats.topProducts.map((p) => (
                          <tr key={p.itemName}>
                            <td className="py-2.5 font-medium text-[#174B32]">{p.itemName}</td>
                            <td className="py-2.5 text-right tabular-nums">{p.totalQty}</td>
                            <td className="py-2.5 text-right tabular-nums font-medium">
                              {formatRupiah(p.totalSales)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#D5E9D8] p-5">
                <h2 className="font-serif text-lg font-bold text-[#174B32] mb-4">
                  Ringkasan Katalog
                </h2>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between py-2 border-b border-[#EAF4EC]">
                    <span className="text-[#24352B]/75">Total Produk Menu</span>
                    <span className="font-bold text-[#174B32] tabular-nums">
                      {stats.totalMenuItems}
                    </span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[#EAF4EC]">
                    <span className="text-[#24352B]/75">Menu Tersedia</span>
                    <span className="font-bold text-[#246B45] tabular-nums">
                      {stats.availableMenuItems}
                    </span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#24352B]/75">Total Kategori</span>
                    <span className="font-bold text-[#174B32] tabular-nums">
                      {categories.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB B: KELOLA MENU & GAMBAR */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-[#D5E9D8] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <input
                  type="search"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Cari nama menu..."
                  className="px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm flex-1"
                />
                <select
                  value={menuCatFilter}
                  onChange={(e) => setMenuCatFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm bg-white"
                >
                  <option value="all">Semua Kategori ({menuItems.length})</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={openAddMenu}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#246B45] hover:bg-[#174B32] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Menu</span>
              </button>
            </div>

            {/* Category Quick Add */}
            <form
              onSubmit={handleAddCategory}
              className="bg-white rounded-2xl border border-[#D5E9D8] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
            >
              <span className="text-xs font-semibold text-[#174B32] shrink-0">
                Tambah Kategori Baru:
              </span>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Nama kategori baru..."
                className="px-3 py-2 rounded-xl border border-[#D5E9D8] text-sm flex-1"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#174B32] bg-[#EAF4EC] border border-[#D5E9D8] hover:bg-[#D5E9D8] cursor-pointer"
              >
                Simpan Kategori
              </button>
            </form>

            {/* Menu Table */}
            <div className="bg-white rounded-2xl border border-[#D5E9D8] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F8FBF8] border-b border-[#D5E9D8] text-xs text-[#246B45] text-left">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Foto &amp; Produk</th>
                      <th className="px-4 py-3 font-semibold">Kategori</th>
                      <th className="px-4 py-3 font-semibold text-right">Harga</th>
                      <th className="px-4 py-3 font-semibold text-center">Status</th>
                      <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAF4EC]">
                    {filteredMenu.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F8FBF8]/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-11 rounded-lg overflow-hidden border border-[#D5E9D8] shrink-0">
                              <DishImage
                                src={item.imageUrl}
                                alt={item.name}
                                categoryName={item.categoryName}
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-[#174B32]">{item.name}</p>
                              <p className="text-[11px] text-[#246B45]">
                                {item.imageUrl ? 'Foto Terpasang' : 'Belum Ada Foto'}
                                {item.isBestSeller ? ' · Best Seller' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#24352B]/80">
                          {item.categoryName}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#174B32] tabular-nums">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleQuickToggleAvailable(item)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                              item.isAvailable
                                ? 'bg-[#EAF4EC] text-[#174B32]'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {item.isAvailable ? 'Tersedia' : 'Habis'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMenu(item)}
                              className="p-2 rounded-lg border border-[#D5E9D8] text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer"
                              title="Edit Menu & Kelola Gambar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMenu(item)}
                              className="p-2 rounded-lg border border-[#D5E9D8] text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Hapus Menu"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB C: KELOLA PESANAN */}
        {activeTab === 'orders' && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-[#D5E9D8] p-4 flex flex-col sm:flex-row gap-3">
              <input
                type="search"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Cari nomor pesanan, nama, atau nomor HP..."
                className="px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm flex-1"
              />
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm bg-white"
              >
                <option value="all">Semua Status Pesanan</option>
                {ORDER_STATUS_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#D5E9D8] p-12 text-center text-sm text-[#24352B]/70">
                Belum ada pesanan yang sesuai.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-2xl border border-[#D5E9D8] p-5 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#EAF4EC]">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-bold text-base text-[#174B32]">
                            {ord.orderNumber}
                          </span>
                          <span className="text-xs text-[#246B45] font-medium">
                            {ord.method} · {formatPaymentMethodLabel(ord.paymentMethod, ord.method)}
                          </span>
                        </div>
                        <p className="text-xs text-[#24352B]/70 mt-0.5">
                          {ord.customerName}
                          {ord.customerPhone ? ` (${ord.customerPhone})` : ''} ·{' '}
                          {new Date(ord.createdAt).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="text-left md:text-right flex flex-col md:items-end gap-1.5">
                        <p className="text-lg font-bold text-[#174B32] tabular-nums">
                          {formatRupiah(ord.total)}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {ord.orderStatus === OrderStatus.MENUNGGU_KONFIRMASI && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateOrderStatus(
                                  ord.id,
                                  OrderStatus.PESANAN_DIKONFIRMASI,
                                  ord.paymentStatus
                                )
                              }
                              className="px-3 py-1 rounded-lg text-xs font-semibold text-white bg-[#246B45] hover:bg-[#174B32] cursor-pointer"
                            >
                              Konfirmasi Pesanan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="text-xs font-semibold text-[#246B45] hover:underline cursor-pointer"
                          >
                            Lihat Detail Lengkap
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Status Pesanan
                        </label>
                        <select
                          value={ord.orderStatus}
                          onChange={(e) =>
                            handleUpdateOrderStatus(
                              ord.id,
                              e.target.value as OrderStatus,
                              ord.paymentStatus
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-xs font-semibold text-[#174B32]"
                        >
                          {ORDER_STATUS_LIST.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Status Pembayaran (Terpisah)
                        </label>
                        <select
                          value={ord.paymentStatus}
                          onChange={(e) =>
                            handleUpdateOrderStatus(
                              ord.id,
                              ord.orderStatus,
                              e.target.value as PaymentStatus
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-xs font-semibold text-[#174B32]"
                        >
                          {PAYMENT_STATUS_LIST.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB D: PENGATURAN BISNIS */}
        {activeTab === 'business' && (
          <div className="space-y-8">
            {/* Form Pengaturan Restoran, Pembayaran, & Nomor Pesanan */}
            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-2xl border border-[#D5E9D8] p-6 space-y-6"
            >
              <h2 className="font-serif text-xl font-bold text-[#174B32] border-b border-[#EAF4EC] pb-3">
                Informasi Restoran
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Nama Restoran
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.restaurant.name}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, name: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Logo Restoran
                  </label>
                  <div className="flex items-center gap-3">
                    <BrandLogo
                      logoUrl={settingsDraft.restaurant.logoUrl}
                      alt={settingsDraft.restaurant.name}
                      size="sm"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-xs font-semibold text-[#174B32] cursor-pointer hover:bg-[#EAF4EC]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Logo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadImageFile(file);
                          if (url) {
                            setSettingsDraft({
                              ...settingsDraft,
                              restaurant: { ...settingsDraft.restaurant, logoUrl: url },
                            });
                          }
                        }}
                      />
                    </label>
                    {settingsDraft.restaurant.logoUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setSettingsDraft({
                            ...settingsDraft,
                            restaurant: { ...settingsDraft.restaurant, logoUrl: '' },
                          })
                        }
                        className="text-xs text-red-600 cursor-pointer"
                      >
                        Hapus Logo
                      </button>
                    )}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Alamat Lengkap
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.restaurant.address}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, address: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Nomor Telepon
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.restaurant.phone}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, phone: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Nomor WhatsApp (Format 628...)
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.restaurant.whatsapp}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, whatsapp: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={settingsDraft.restaurant.email}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, email: e.target.value },
                      })
                    }
                    placeholder="email@restoran.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Instagram
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.restaurant.instagram}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, instagram: e.target.value },
                      })
                    }
                    placeholder="@nirwanariver"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Senin – Jumat: Jam Buka (WIB)
                  </label>
                  <input
                    type="time"
                    value={settingsDraft.restaurant.weekdayOpenTime || settingsDraft.restaurant.openTime || '10:00'}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: {
                          ...settingsDraft.restaurant,
                          weekdayOpenTime: e.target.value,
                          openTime: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Senin – Jumat: Jam Tutup (WIB)
                  </label>
                  <input
                    type="time"
                    value={settingsDraft.restaurant.weekdayCloseTime || settingsDraft.restaurant.closeTime || '22:00'}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: {
                          ...settingsDraft.restaurant,
                          weekdayCloseTime: e.target.value,
                          closeTime: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Sabtu – Minggu: Jam Buka (WIB)
                  </label>
                  <input
                    type="time"
                    value={settingsDraft.restaurant.weekendOpenTime || '10:00'}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: {
                          ...settingsDraft.restaurant,
                          weekendOpenTime: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Sabtu – Minggu: Jam Tutup (WIB · 00:00 = Tengah Malam)
                  </label>
                  <input
                    type="time"
                    value={settingsDraft.restaurant.weekendCloseTime || '00:00'}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: {
                          ...settingsDraft.restaurant,
                          weekendCloseTime: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Link Google Maps
                  </label>
                  <input
                    type="url"
                    value={settingsDraft.restaurant.mapsUrl}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        restaurant: { ...settingsDraft.restaurant, mapsUrl: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
              </div>

              {/* Payment Settings */}
              <h2 className="font-serif text-xl font-bold text-[#174B32] border-b border-[#EAF4EC] pb-3 pt-4">
                Pembayaran (COD / Cash &amp; QRIS)
              </h2>
              <div className="space-y-4">
                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-[#174B32] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.payment.codEnabled}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          payment: { ...settingsDraft.payment, codEnabled: e.target.checked },
                        })
                      }
                      className="w-4 h-4 accent-[#246B45]"
                    />
                    <span>Aktifkan COD (Delivery) &amp; Cash (Restoran)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-medium text-[#174B32] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.payment.qrisEnabled}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          payment: { ...settingsDraft.payment, qrisEnabled: e.target.checked },
                        })
                      }
                      className="w-4 h-4 accent-[#246B45]"
                    />
                    <span>Aktifkan Metode QRIS</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                    Upload Gambar QRIS Asli
                  </label>
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-xs font-semibold text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer">
                      <Upload className="w-4 h-4 text-[#246B45]" />
                      <span>Pilih Gambar QRIS (PNG/JPG/WebP)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadImageFile(file);
                          if (url) {
                            setSettingsDraft({
                              ...settingsDraft,
                              payment: { ...settingsDraft.payment, qrisImageUrl: url },
                            });
                            onShowToast('success', 'Gambar QRIS diunggah. Klik Simpan Pengaturan.');
                          }
                        }}
                      />
                    </label>
                    {settingsDraft.payment.qrisImageUrl && (
                      <div className="flex items-center gap-3">
                        <img
                          src={settingsDraft.payment.qrisImageUrl}
                          alt="Preview QRIS"
                          referrerPolicy="no-referrer"
                          className="w-24 h-24 object-contain rounded-xl border border-[#D5E9D8] bg-white p-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              payment: { ...settingsDraft.payment, qrisImageUrl: '' },
                            })
                          }
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          Hapus QRIS
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Instruksi Pembayaran QRIS
                  </label>
                  <textarea
                    rows={2}
                    value={settingsDraft.payment.qrisInstructions}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        payment: {
                          ...settingsDraft.payment,
                          qrisInstructions: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
              </div>

              {/* Order Number Settings */}
              <h2 className="font-serif text-xl font-bold text-[#174B32] border-b border-[#EAF4EC] pb-3 pt-4">
                Pengaturan Nomor Pesanan
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Prefix Nomor Pesanan
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.orderConfig.prefix}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        orderConfig: { ...settingsDraft.orderConfig, prefix: e.target.value },
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Format Tanggal (Otomatis Harian)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${settingsDraft.orderConfig.prefix || 'NR'}-YYYYMMDD-001`}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-sm font-mono text-[#246B45]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] cursor-pointer"
                >
                  {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Bisnis'}
                </button>
              </div>
            </form>

            {/* Delivery Zones Management */}
            <div className="bg-white rounded-2xl border border-[#D5E9D8] p-6 space-y-5">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#174B32]">
                  Wilayah &amp; Tarif Pengiriman (Delivery)
                </h2>
                <p className="text-xs text-[#24352B]/70 mt-0.5">
                  Atur kecamatan/wilayah pengantaran, tarif ongkir, minimum pembelian, dan estimasi waktu pengiriman.
                </p>
              </div>

              <form
                onSubmit={handleSaveZone}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8]"
              >
                <input
                  type="text"
                  required
                  value={zoneForm.name}
                  onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                  placeholder="Nama Wilayah / Kec."
                  className="px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={zoneForm.fee}
                  onChange={(e) => setZoneForm({ ...zoneForm, fee: e.target.value })}
                  placeholder="Tarif Ongkir (Rp)"
                  className="px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums"
                />
                <input
                  type="text"
                  value={zoneForm.estimatedTime}
                  onChange={(e) => setZoneForm({ ...zoneForm, estimatedTime: e.target.value })}
                  placeholder="Est. (cth: 20-30 mnt)"
                  className="px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={zoneForm.minOrderEnabled}
                    onChange={(e) =>
                      setZoneForm({ ...zoneForm, minOrderEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#246B45]"
                    title="Aktifkan Minimum Pembelian"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={!zoneForm.minOrderEnabled}
                    value={zoneForm.minOrder}
                    onChange={(e) => setZoneForm({ ...zoneForm, minOrder: e.target.value })}
                    placeholder="Min. Beli (Rp)"
                    className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#246B45] hover:bg-[#174B32] cursor-pointer"
                >
                  {zoneForm.id ? 'Update Wilayah' : 'Tambah Wilayah'}
                </button>
              </form>

              {deliveryZones.length === 0 ? (
                <p className="text-sm text-[#24352B]/70">
                  Belum ada wilayah pengiriman yang dikonfigurasi. Pelanggan akan diminta menghubungi WhatsApp restoran saat memilih Delivery.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#D5E9D8] text-xs text-[#246B45] text-left">
                        <th className="py-2 font-semibold">Wilayah</th>
                        <th className="py-2 font-semibold text-right">Ongkir</th>
                        <th className="py-2 font-semibold text-right">Min. Beli</th>
                        <th className="py-2 font-semibold">Estimasi</th>
                        <th className="py-2 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAF4EC]">
                      {deliveryZones.map((z) => (
                        <tr key={z.id}>
                          <td className="py-2.5 font-medium text-[#174B32]">{z.name}</td>
                          <td className="py-2.5 text-right tabular-nums">
                            {formatRupiah(z.fee)}
                          </td>
                          <td className="py-2.5 text-right tabular-nums">
                            {z.minOrderEnabled ? formatRupiah(z.minOrder) : '-'}
                          </td>
                          <td className="py-2.5 text-xs text-[#24352B]/75">
                            {z.estimatedTime || '-'}
                          </td>
                          <td className="py-2.5 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() =>
                                setZoneForm({
                                  id: z.id,
                                  name: z.name,
                                  fee: String(z.fee),
                                  minOrder: String(z.minOrder),
                                  minOrderEnabled: z.minOrderEnabled,
                                  estimatedTime: z.estimatedTime,
                                  isActive: z.isActive,
                                })
                              }
                              className="text-xs font-semibold text-[#246B45] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteZone(z.id)}
                              className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB E: PENGATURAN WEBSITE */}
        {activeTab === 'website' && (
          <div className="space-y-8">
            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-2xl border border-[#D5E9D8] p-6 space-y-5"
            >
              <h2 className="font-serif text-xl font-bold text-[#174B32] border-b border-[#EAF4EC] pb-3">
                Konten Homepage, Banner, Tentang Kami &amp; Footer
              </h2>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={settingsDraft.website.heroHeadline}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      website: { ...settingsDraft.website, heroHeadline: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Hero Deskripsi
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.website.heroDescription}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      website: { ...settingsDraft.website, heroDescription: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1.5">
                  Gambar Banner Hero
                </label>
                <div className="flex items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-xs font-semibold text-[#174B32] hover:bg-[#EAF4EC] cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Ganti Foto Banner</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImageFile(file);
                        if (url) {
                          setSettingsDraft({
                            ...settingsDraft,
                            website: { ...settingsDraft.website, heroImageUrl: url },
                          });
                        }
                      }}
                    />
                  </label>
                  {settingsDraft.website.heroImageUrl && (
                    <img
                      src={settingsDraft.website.heroImageUrl}
                      alt="Hero Preview"
                      referrerPolicy="no-referrer"
                      className="w-28 h-16 object-cover rounded-xl border border-[#D5E9D8]"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Judul Tentang Kami
                </label>
                <input
                  type="text"
                  value={settingsDraft.website.aboutTitle}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      website: { ...settingsDraft.website, aboutTitle: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Deskripsi Tentang Kami
                </label>
                <textarea
                  rows={3}
                  value={settingsDraft.website.aboutDescription}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      website: { ...settingsDraft.website, aboutDescription: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Deskripsi Footer
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.website.footerDescription}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      website: { ...settingsDraft.website, footerDescription: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              {/* Jam Operasional Restoran (Format 24 Jam WIB) */}
              <div className="pt-4 border-t border-[#EAF4EC] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-bold text-[#174B32] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#246B45]" />
                      <span>Jam Operasional Restoran (WIB)</span>
                    </h3>
                    <p className="text-xs text-[#24352B]/70 mt-0.5">
                      Perubahan di sini otomatis memperbarui informasi restoran, halaman kontak, footer, dan indikator status buka/tutup.
                    </p>
                  </div>
                  <OperationalStatusBadge
                    isOpen={previewOpStatus.isOpen}
                    label={previewOpStatus.label}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8] space-y-3">
                    <p className="text-xs font-bold text-[#174B32]">Senin – Jumat</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Jam Buka (WIB)
                        </label>
                        <input
                          type="time"
                          value={
                            settingsDraft.restaurant.weekdayOpenTime ||
                            settingsDraft.restaurant.openTime ||
                            '10:00'
                          }
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              restaurant: {
                                ...settingsDraft.restaurant,
                                weekdayOpenTime: e.target.value,
                                openTime: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Jam Tutup (WIB)
                        </label>
                        <input
                          type="time"
                          value={
                            settingsDraft.restaurant.weekdayCloseTime ||
                            settingsDraft.restaurant.closeTime ||
                            '22:00'
                          }
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              restaurant: {
                                ...settingsDraft.restaurant,
                                weekdayCloseTime: e.target.value,
                                closeTime: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#174B32]">Sabtu – Minggu</p>
                      <span className="text-[11px] text-[#246B45]">00:00 = Tengah Malam</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Jam Buka (WIB)
                        </label>
                        <input
                          type="time"
                          value={settingsDraft.restaurant.weekendOpenTime || '10:00'}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              restaurant: {
                                ...settingsDraft.restaurant,
                                weekendOpenTime: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#246B45] mb-1">
                          Jam Tutup (WIB)
                        </label>
                        <input
                          type="time"
                          value={settingsDraft.restaurant.weekendCloseTime || '00:00'}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              restaurant: {
                                ...settingsDraft.restaurant,
                                weekendCloseTime: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#EAF4EC]/60 border border-[#D5E9D8] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5 tabular-nums">
                    <span className="font-semibold text-[#174B32]">Pratinjau Tampilan Website: </span>
                    <span className="text-[#24352B]/80">
                      Senin – Jumat: <strong>{previewOpStatus.schedule.weekdayHours}</strong>
                      <span className="mx-2 text-[#246B45]">·</span>
                      Sabtu – Minggu: <strong>{previewOpStatus.schedule.weekendHours}</strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-[#246B45] font-medium whitespace-nowrap">
                    Hari ini ({previewOpStatus.dayName}) · {previewOpStatus.currentTimeWIB}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] cursor-pointer"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Website'}
              </button>
            </form>

            {/* Gallery Management */}
            <div className="bg-white rounded-2xl border border-[#D5E9D8] p-6 space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#174B32]">
                Kelola Galeri Foto
              </h2>

              <form
                onSubmit={handleAddGallery}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8]"
              >
                <input
                  type="text"
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="Judul foto..."
                  className="px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm"
                />
                <select
                  value={galCategory}
                  onChange={(e) => setGalCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm"
                >
                  <option value="Hidangan">Hidangan</option>
                  <option value="Restoran">Restoran</option>
                </select>
                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#D5E9D8] bg-white text-xs font-semibold text-[#174B32] cursor-pointer hover:bg-[#EAF4EC]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{galImageUrl ? 'Foto Siap' : 'Upload Foto'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await uploadImageFile(file);
                      if (url) setGalImageUrl(url);
                    }}
                  />
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#246B45] cursor-pointer"
                >
                  Tambah ke Galeri
                </button>
              </form>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {galleryItems.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[#D5E9D8] overflow-hidden bg-[#F8FBF8]"
                  >
                    <div className="aspect-[4/3]">
                      <img
                        src={g.imageUrl}
                        alt={g.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#174B32] truncate">{g.title}</p>
                        <p className="text-[10px] text-[#246B45]">{g.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteGallery(g.id)}
                        className="text-red-600 p-1 hover:bg-red-50 rounded cursor-pointer"
                        aria-label={`Hapus ${g.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Credentials Security */}
            {!envLocked && (
              <form
                onSubmit={handleChangePassword}
                className="bg-white rounded-2xl border border-[#D5E9D8] p-6 space-y-4 max-w-md"
              >
                <h2 className="font-serif text-lg font-bold text-[#174B32]">
                  Ubah Username &amp; Password Administrator
                </h2>
                <input
                  type="text"
                  minLength={3}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Username baru (opsional)"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
                <input
                  type="password"
                  required
                  value={currPass}
                  onChange={(e) => setCurrPass(e.target.value)}
                  placeholder="Password saat ini"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
                <input
                  type="password"
                  minLength={8}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Password baru (opsional, min. 8 karakter)"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#246B45] cursor-pointer"
                >
                  Perbarui Kredensial
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {/* MODAL: ADD / EDIT MENU & PRODUCT IMAGE MANAGEMENT */}
      {(isAddingMenu || editingMenu) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#174B32]/40 backdrop-blur-xs overflow-y-auto"
          onClick={() => {
            setIsAddingMenu(false);
            setEditingMenu(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#D5E9D8] shadow-2xl max-w-xl w-full p-6 space-y-5 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAF4EC] pb-3">
              <h3 className="font-serif text-xl font-bold text-[#174B32]">
                {editingMenu ? `Edit Menu: ${editingMenu.name}` : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsAddingMenu(false);
                  setEditingMenu(null);
                }}
                className="w-8 h-8 rounded-lg border border-[#D5E9D8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMenu} className="space-y-4">
              {/* Image Management linked to product ID */}
              <div className="p-4 rounded-xl bg-[#F8FBF8] border border-[#D5E9D8] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#174B32] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#246B45]" />
                    <span>Manajemen Foto Produk</span>
                  </span>
                  {editingMenu && (
                    <span className="font-mono text-[11px] text-[#246B45]">
                      ID: {editingMenu.id}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-28 aspect-[4/3] rounded-xl overflow-hidden border border-[#D5E9D8] bg-white shrink-0">
                    <DishImage
                      src={menuForm.imageUrl}
                      alt={menuForm.name || 'Preview Produk'}
                      categoryName={
                        categories.find((c) => c.id === menuForm.categoryId)?.name || ''
                      }
                    />
                  </div>
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#246B45] text-white text-xs font-semibold cursor-pointer hover:bg-[#174B32]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{menuForm.imageUrl ? 'Ganti Foto' : 'Upload Foto'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const url = await uploadImageFile(file);
                            if (url) {
                              setMenuForm((prev) => ({ ...prev, imageUrl: url }));
                              onShowToast('success', 'Foto produk berhasil diunggah.');
                            }
                          }}
                        />
                      </label>
                      {menuForm.imageUrl && (
                        <button
                          type="button"
                          onClick={() => setMenuForm((prev) => ({ ...prev, imageUrl: '' }))}
                          className="px-3 py-2 rounded-xl border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          Hapus Foto
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#24352B]/65">
                      Format PNG/JPG/WebP, maks 5 MB. Foto ini terikat langsung pada produk ini.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Nama Menu *
                  </label>
                  <input
                    type="text"
                    required
                    value={menuForm.name}
                    onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Harga (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={menuForm.price}
                    onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Kategori *
                  </label>
                  <select
                    value={menuForm.categoryId}
                    onChange={(e) => setMenuForm({ ...menuForm, categoryId: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] bg-white text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#174B32] mb-1">
                    Sub-Grup (opsional)
                  </label>
                  <input
                    type="text"
                    value={menuForm.subGroup}
                    onChange={(e) => setMenuForm({ ...menuForm, subGroup: e.target.value })}
                    placeholder="Contoh: Udang, Cumi"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#174B32] mb-1">
                  Deskripsi Menu
                </label>
                <textarea
                  rows={3}
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#D5E9D8] text-sm"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#174B32]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isAvailable}
                    onChange={(e) => setMenuForm({ ...menuForm, isAvailable: e.target.checked })}
                    className="w-4 h-4 accent-[#246B45]"
                  />
                  <span>Tersedia</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isBestSeller}
                    onChange={(e) => setMenuForm({ ...menuForm, isBestSeller: e.target.checked })}
                    className="w-4 h-4 accent-[#246B45]"
                  />
                  <span>Best Seller</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={menuForm.isFeatured}
                    onChange={(e) => setMenuForm({ ...menuForm, isFeatured: e.target.checked })}
                    className="w-4 h-4 accent-[#246B45]"
                  />
                  <span>Menu Unggulan</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingMenu(false);
                    setEditingMenu(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#D5E9D8] text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#246B45] hover:bg-[#174B32] cursor-pointer"
                >
                  Simpan Menu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ORDER FULL DETAILS */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#174B32]/40 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#D5E9D8] shadow-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAF4EC] pb-3">
              <div>
                <h3 className="font-mono text-lg font-bold text-[#174B32]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#246B45]">
                  {selectedOrder.method} · {formatPaymentMethodLabel(selectedOrder.paymentMethod, selectedOrder.method)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-lg border border-[#D5E9D8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 text-sm">
              <p>
                <strong>Pelanggan:</strong> {selectedOrder.customerName}
                {selectedOrder.customerPhone ? ` (${selectedOrder.customerPhone})` : ''}
              </p>
              {selectedOrder.method === 'Delivery' && (
                <>
                  <p>
                    <strong>Alamat:</strong> {selectedOrder.deliveryAddress}
                  </p>
                  <p>
                    <strong>Wilayah / Kec:</strong> {selectedOrder.deliveryDistrict || '-'}
                  </p>
                  <p>
                    <strong>Patokan:</strong> {selectedOrder.deliveryLandmark || '-'}
                  </p>
                  <p>
                    <strong>Catatan Kurir:</strong> {selectedOrder.courierNotes || '-'}
                  </p>
                </>
              )}
              {(selectedOrder.method === 'Bungkus / Take Away' || String(selectedOrder.method) === 'Pickup') && (
                <p>
                  <strong>Waktu Pengambilan:</strong> {selectedOrder.pickupTime}
                </p>
              )}
              {(selectedOrder.method === 'Dine In / Makan di Tempat' || String(selectedOrder.method) === 'Dine In') && (
                <p>
                  <strong>Tamu:</strong> {selectedOrder.dineInGuests} orang · Meja:{' '}
                  {selectedOrder.tableNumber || 'Belum ditentukan'}
                </p>
              )}
              {selectedOrder.generalNotes && (
                <p>
                  <strong>Catatan:</strong> {selectedOrder.generalNotes}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#D5E9D8] p-4 space-y-2 text-sm bg-[#F8FBF8]">
              {selectedOrder.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.quantity}× {it.itemName}
                  </span>
                  <span className="tabular-nums font-medium">{formatRupiah(it.subtotal)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-[#D5E9D8] space-y-1">
                <div className="flex justify-between text-xs">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupiah(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Ongkir</span>
                  <span className="tabular-nums">{formatRupiah(selectedOrder.shippingFee)}</span>
                </div>
                <div className="flex justify-between font-bold text-[#174B32]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatRupiah(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
