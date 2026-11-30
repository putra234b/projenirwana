/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useState } from 'react';
import { ArrowUp, MessageCircle, ShoppingBag } from 'lucide-react';
import { DEFAULT_SETTINGS } from './data/seedCatalog';
import {
  BusinessSettings,
  CartItem,
  Category,
  DeliveryZone,
  GalleryItem,
  MenuItem,
  Order,
} from './types';
import { formatRupiah } from './utils/format';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { MenuCatalog } from './components/MenuCatalog';
import { AboutSection } from './components/AboutSection';
import { GallerySection } from './components/GallerySection';
import { LocationContactSection } from './components/LocationContactSection';
import { Footer } from './components/Footer';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderSummaryModal } from './components/OrderSummaryModal';
import { TrackOrderModal } from './components/TrackOrderModal';
import { AdminDashboard } from './components/AdminDashboard';
import { ToastContainer, ToastMessage } from './components/Toast';

const CART_STORAGE_KEY = 'nirwana_river_cart_v1';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isAdminView, setIsAdminView] = useState<boolean>(() => {
    return typeof window !== 'undefined' && window.location.pathname === '/admin';
  });

  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [isTrackOpen, setIsTrackOpen] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadBootstrapData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('Failed to load catalog');
      const data = await res.json();
      setCategories(data.categories || []);
      setMenuItems(data.menuItems || []);
      setDeliveryZones(data.deliveryZones || []);
      setGalleryItems(data.galleryItems || []);
      if (data.settings) setSettings(data.settings);
    } catch {
      showToast('error', 'Gagal memuat data restoran. Silakan muat ulang halaman.');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadBootstrapData();
  }, [loadBootstrapData]);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota error
    }
  }, [cart]);

  // Clear any legacy #admin hash on customer landing & listen to popstate + scroll
  useEffect(() => {
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', '/');
      setIsAdminView(false);
    }
    const handlePopState = () => {
      setIsAdminView(window.location.pathname === '/admin');
    };
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 480);
    };
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleAddToCart = (item: MenuItem, quantity: number) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.menuItemId === item.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          price: item.price,
          imageUrl: item.imageUrl,
          quantity: Math.min(99, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          imageUrl: item.imageUrl,
          categoryName: item.categoryName || '',
          quantity: Math.min(99, quantity),
        },
      ];
    });
    showToast('success', `${quantity}× ${item.name} ditambahkan ke keranjang.`);
  };

  const handleUpdateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) =>
          it.menuItemId === menuItemId ? { ...it, quantity: it.quantity + delta } : it
        )
        .filter((it) => it.quantity > 0)
    );
  };

  const handleRemoveCartItem = (menuItemId: string) => {
    setCart((prev) => prev.filter((it) => it.menuItemId !== menuItemId));
  };

  const handleClearCart = () => {
    setCart([]);
    showToast('success', 'Keranjang dikosongkan.');
  };

  const navigateToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOrderNow = () => {
    if (cart.length > 0) {
      setIsCheckoutOpen(true);
    } else {
      navigateToSection('menu');
      showToast('success', 'Pilih menu terlebih dahulu untuk melanjutkan pemesanan.');
    }
  };

  const cartCount = cart.reduce((sum, it) => sum + it.quantity, 0);
  const cartSubtotal = cart.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const waClean = settings.restaurant.whatsapp.replace(/[^0-9]/g, '') || '6285881330390';

  if (isAdminView) {
    return (
      <>
        <AdminDashboard
          categories={categories}
          menuItems={menuItems}
          galleryItems={galleryItems}
          settings={settings}
          onExitAdmin={() => {
            window.history.pushState(null, '', '/');
            setIsAdminView(false);
          }}
          onRefreshPublicData={loadBootstrapData}
          onShowToast={showToast}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBF8] text-[#24352B]">
      <Navbar
        restaurantName={settings.restaurant.name}
        logoUrl={settings.restaurant.logoUrl}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOrderNow={handleOrderNow}
        onNavigateSection={navigateToSection}
        onOpenTrackOrder={() => setIsTrackOpen(true)}
      />

      <main className="flex-1">
        <HeroSection
          headline={settings.website.heroHeadline}
          description={settings.website.heroDescription}
          heroImageUrl={settings.website.heroImageUrl}
          logoUrl={settings.restaurant.logoUrl}
          address={settings.restaurant.address}
          restaurant={settings.restaurant}
          onExploreMenu={() => navigateToSection('menu')}
          onOrderNow={handleOrderNow}
          onOpenTrackOrder={() => setIsTrackOpen(true)}
        />

        {loading ? (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-[#D5E9D8] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EAF4EC]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-[#EAF4EC] rounded" />
                    <div className="h-5 w-44 bg-[#D5E9D8] rounded" />
                    <div className="h-3 w-full bg-[#EAF4EC] rounded" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <MenuCatalog
            categories={categories}
            menuItems={menuItems}
            logoUrl={settings.restaurant.logoUrl}
            onAddToCart={handleAddToCart}
            onSelectProduct={(item) => setSelectedProduct(item)}
          />
        )}

        <AboutSection
          title={settings.website.aboutTitle}
          description={settings.website.aboutDescription}
          heroImageUrl={settings.website.heroImageUrl}
          restaurant={settings.restaurant}
        />

        <GallerySection items={galleryItems} />

        <LocationContactSection settings={settings} />
      </main>

      <Footer
        settings={settings}
        onNavigateSection={navigateToSection}
        onOpenTrackOrder={() => setIsTrackOpen(true)}
        onOpenAdmin={() => {
          window.history.pushState(null, '', '/admin');
          setIsAdminView(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Floating Action Stack (Cart Indicator + WhatsApp + Back to Top) */}
      <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2.5">
        {showBackToTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Kembali ke atas"
            className="w-10 h-10 rounded-full bg-white border border-[#D5E9D8] text-[#174B32] shadow-md hover:bg-[#EAF4EC] flex items-center justify-center cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

        {cartCount > 0 && (
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-white border border-[#246B45] text-[#174B32] shadow-lg hover:bg-[#EAF4EC] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#246B45]" />
            <span className="text-xs font-bold tabular-nums">
              {cartCount} item · {formatRupiah(cartSubtotal)}
            </span>
          </button>
        )}

        <a
          href={`https://wa.me/${waClean}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Hubungi Nirwana River via WhatsApp"
          className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#246B45] to-[#174B32] text-white shadow-lg hover:opacity-95 transition-opacity"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline text-xs font-semibold">WhatsApp</span>
        </a>
      </div>

      {/* Modals & Drawers */}
      <ProductModal
        item={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onProceedCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        items={cart}
        deliveryZones={deliveryZones}
        settings={settings}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderCreated={(order) => {
          setIsCheckoutOpen(false);
          setCart([]);
          setCompletedOrder(order);
        }}
        onShowToast={showToast}
      />

      <OrderSummaryModal
        order={completedOrder}
        settings={settings}
        onClose={() => setCompletedOrder(null)}
        onShowToast={showToast}
      />

      <TrackOrderModal isOpen={isTrackOpen} onClose={() => setIsTrackOpen(false)} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
