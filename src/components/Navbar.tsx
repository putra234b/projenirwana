import React, { useState } from 'react';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  restaurantName: string;
  logoUrl?: string;
  cartCount: number;
  onOpenCart: () => void;
  onOrderNow: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenTrackOrder: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  restaurantName,
  logoUrl,
  cartCount,
  onOpenCart,
  onOrderNow,
  onNavigateSection,
  onOpenTrackOrder,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'menu', label: 'Menu' },
    { id: 'tentang-kami', label: 'Tentang Kami' },
    { id: 'galeri', label: 'Galeri' },
    { id: 'lokasi-kontak', label: 'Lokasi' },
  ];

  const handleLinkClick = (id: string) => {
    setMobileMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D5E9D8]/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#beranda"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('beranda');
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#246B45] rounded-md"
        >
          <BrandLogo logoUrl={logoUrl} alt={restaurantName} size="sm" />
          <div className="flex flex-col leading-tight">
            <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#174B32]">
              Nirwana River
            </span>
            <span className="text-[10px] font-medium tracking-wide text-[#246B45]">
              Resto &amp; Cafe
            </span>
          </div>
        </a>

        {/* Zone 2: Clean Single-Line Text Navigation */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#24352B]/80"
        >
          {navLinks.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(link.id);
              }}
              className="hover:text-[#246B45] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#246B45]/40"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Cart & Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Buka keranjang belanja, ${cartCount} item`}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#D5E9D8] bg-[#F8FBF8] text-[#174B32] hover:bg-[#EAF4EC] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#246B45] text-white text-[11px] font-semibold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOrderNow}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
          >
            Pesan Sekarang
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[#D5E9D8] text-[#174B32] hover:bg-[#EAF4EC] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-[#D5E9D8] px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#24352B] hover:bg-[#EAF4EC] hover:text-[#174B32] transition-colors"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenTrackOrder();
            }}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-[#246B45] hover:bg-[#EAF4EC] transition-colors"
          >
            Lacak Status Pesanan
          </button>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOrderNow();
              }}
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32]"
            >
              Pesan Sekarang
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
