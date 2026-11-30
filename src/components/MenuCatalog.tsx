import React, { useMemo, useState } from 'react';
import { Search, Plus, Minus, ShoppingBag, Star, Sparkles, Flame, MessageCircle } from 'lucide-react';
import { Category, MenuItem } from '../types';
import { formatRupiah } from '../utils/format';
import { DishImage } from './DishImage';
import { BrandLogo } from './BrandLogo';

interface MenuCatalogProps {
  categories: Category[];
  menuItems: MenuItem[];
  logoUrl?: string;
  onAddToCart: (item: MenuItem, quantity: number) => void;
  onSelectProduct: (item: MenuItem) => void;
}

export const MenuCatalog: React.FC<MenuCatalogProps> = ({
  categories,
  menuItems,
  logoUrl,
  onAddToCart,
  onSelectProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedSauce, setSelectedSauce] = useState<string>('Black Paper Sauce');
  const [selectedShabuBroth, setSelectedShabuBroth] = useState<string>('Kuah Tomyam (+Rp10.000)');

  const getQty = (id: string) => quantities[id] ?? 1;

  const updateQty = (id: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[id] ?? 1;
      const next = Math.max(1, Math.min(99, current + delta));
      return { ...prev, [id]: next };
    });
  };

  const featuredItems = useMemo(
    () => menuItems.filter((m) => m.isFeatured && m.isAvailable).slice(0, 6),
    [menuItems]
  );

  const bestSellerItems = useMemo(
    () => menuItems.filter((m) => m.isBestSeller && m.isAvailable),
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedFilter === 'best-seller' && !item.isBestSeller) return false;
      if (
        selectedFilter !== 'all' &&
        selectedFilter !== 'best-seller' &&
        item.categoryId !== selectedFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.description} ${item.categoryName || ''} ${item.subGroup || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, selectedFilter, searchQuery]);

  // Group filtered items by category when viewing 'all' or 'best-seller' without search, or show flat grid when category selected
  const groupedByCategory = useMemo(() => {
    if (selectedFilter !== 'all' && selectedFilter !== 'best-seller') {
      const cat = categories.find((c) => c.id === selectedFilter);
      return cat ? [{ category: cat, items: filteredItems }] : [];
    }
    const groups: Array<{ category: Category; items: MenuItem[] }> = [];
    for (const cat of categories) {
      const itemsInCat = filteredItems.filter((i) => i.categoryId === cat.id);
      if (itemsInCat.length > 0) {
        groups.push({ category: cat, items: itemsInCat });
      }
    }
    return groups;
  }, [categories, filteredItems, selectedFilter]);

  const renderCard = (item: MenuItem) => {
    const qty = getQty(item.id);
    return (
      <article
        key={item.id}
        className={`group bg-white rounded-2xl border border-[#D5E9D8]/80 shadow-xs hover:scale-[1.02] hover:-translate-y-1 hover:border-[#246B45]/35 hover:shadow-[0_14px_30px_-10px_rgba(23,75,50,0.16)] transition-all duration-300 ease-out will-change-transform flex flex-col overflow-hidden ${
          !item.isAvailable ? 'opacity-70' : ''
        }`}
      >
        {/* 4:3 Image Container */}
        <button
          type="button"
          onClick={() => onSelectProduct(item)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAF4EC]/50 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#246B45]"
          aria-label={`Lihat detail ${item.name}`}
        >
          <DishImage
            src={item.imageUrl}
            alt={item.name}
            categoryName={item.categoryName}
            className="group-hover:scale-[1.03] transition-transform duration-300"
          />
          {!item.isAvailable && (
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] flex items-center justify-center">
              <span className="px-3 py-1 rounded-lg bg-white border border-[#D5E9D8] text-xs font-semibold text-[#24352B]">
                Stok Habis
              </span>
            </div>
          )}
        </button>

        {/* Card Content */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 text-xs text-[#246B45] mb-1.5">
            <span className="truncate font-medium">
              {item.categoryName}
              {item.subGroup ? ` · ${item.subGroup}` : ''}
            </span>
            {item.isBestSeller && (
              <span className="inline-flex items-center gap-1 text-[#174B32] font-semibold shrink-0">
                <Star className="w-3 h-3 fill-[#246B45] text-[#246B45]" />
                <span>Best Seller</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelectProduct(item)}
            className="text-left cursor-pointer"
          >
            <h3 className="text-base font-semibold text-[#174B32] group-hover:text-[#246B45] transition-colors line-clamp-1">
              {item.name}
            </h3>
          </button>

          <p className="text-xs sm:text-sm text-[#24352B]/70 mt-1.5 line-clamp-2 flex-1 leading-relaxed">
            {item.description}
          </p>

          <div className="mt-4 pt-3.5 border-t border-[#EAF4EC] flex items-center justify-between gap-2">
            <span className="text-base font-bold text-[#174B32] tabular-nums">
              {item.price > 0 ? formatRupiah(item.price) : 'Hubungi Restoran'}
            </span>

            {item.isAvailable ? (
              item.price > 0 ? (
                <div className="flex items-center gap-2">
                  <div className="flex items-center border border-[#D5E9D8] rounded-lg bg-[#F8FBF8]">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      aria-label={`Kurangi jumlah ${item.name}`}
                      className="w-7 h-7 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-l-lg cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#24352B]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      aria-label={`Tambah jumlah ${item.name}`}
                      className="w-7 h-7 flex items-center justify-center text-[#174B32] hover:bg-[#EAF4EC] rounded-r-lg cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(item, qty);
                      setQuantities((prev) => ({ ...prev, [item.id]: 1 }));
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Tambah</span>
                  </button>
                </div>
              ) : (
                <a
                  href={`https://wa.me/6285881330390?text=${encodeURIComponent(
                    `Halo Nirwana River Cafe & Resto, saya ingin menanyakan harga dan memesan paket ${item.name} (Pilihan saus: ${selectedSauce}${
                      item.id === 'menu-shabu-delight' ? `, Tambahan kuah: ${selectedShabuBroth}` : ''
                    }).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#246B45] to-[#174B32] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Tanya Harga</span>
                </a>
              )
            ) : (
              <span className="text-xs font-medium text-[#24352B]/50">Tidak Tersedia</span>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div id="menu" className="bg-[#F8FBF8]">
      {/* Featured Menu Showcase */}
      {featuredItems.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#246B45] mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pilihan Istimewa</span>
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#174B32]">
                Menu Unggulan &amp; Best Seller
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedFilter('best-seller')}
              className="self-start sm:self-auto text-sm font-semibold text-[#246B45] hover:text-[#174B32] underline underline-offset-4 cursor-pointer"
            >
              Lihat semua Best Seller ({bestSellerItems.length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map(renderCard)}
          </div>
        </section>
      )}

      {/* Full Digital Menu Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#D5E9D8]/60">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <BrandLogo logoUrl={logoUrl} alt="Daftar Menu Nirwana River Cafe & Resto" size="lg" />
            <div>
              <p className="text-xs font-semibold text-[#246B45] mb-1">
                Katalog Digital Lengkap · {menuItems.length} Hidangan
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174B32]">
                Daftar Menu Nirwana River
              </h2>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#246B45] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu (contoh: Soto, Gurame, Liwet)..."
              aria-label="Cari menu makanan atau minuman"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#D5E9D8] text-sm text-[#24352B] placeholder:text-[#24352B]/45 focus:outline-none focus:ring-2 focus:ring-[#246B45]/30 focus:border-[#246B45]"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter kategori menu"
          className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 scrollbar-thin"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedFilter === 'all'}
            onClick={() => setSelectedFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedFilter === 'all'
                ? 'bg-[#246B45] text-white shadow-xs'
                : 'bg-white text-[#24352B] border border-[#D5E9D8] hover:bg-[#EAF4EC]'
            }`}
          >
            Semua Menu
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={selectedFilter === 'best-seller'}
            onClick={() => setSelectedFilter('best-seller')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedFilter === 'best-seller'
                ? 'bg-[#246B45] text-white shadow-xs'
                : 'bg-white text-[#24352B] border border-[#D5E9D8] hover:bg-[#EAF4EC]'
            }`}
          >
            Best Seller
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedFilter === cat.id}
              onClick={() => setSelectedFilter(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedFilter === cat.id
                  ? 'bg-[#246B45] text-white shadow-xs'
                  : 'bg-white text-[#24352B] border border-[#D5E9D8] hover:bg-[#EAF4EC]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Menu Grid Grouped by Category */}
        {groupedByCategory.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D5E9D8] p-12 text-center">
            <p className="text-base font-semibold text-[#174B32]">Menu tidak ditemukan</p>
            <p className="text-sm text-[#24352B]/70 mt-1">
              Coba kata kunci pencarian lain atau pilih kategori &ldquo;Semua Menu&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedFilter('all');
              }}
              className="mt-4 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#246B45] cursor-pointer"
            >
              Tampilkan Semua Menu
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {groupedByCategory.map(({ category, items }) => (
              <div key={category.id}>
                <div className="flex items-baseline justify-between border-b border-[#D5E9D8] pb-3 mb-6">
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#174B32]">
                    {category.name}
                  </h3>
                  <span className="text-xs font-medium text-[#246B45] tabular-nums">
                    {items.length} menu
                  </span>
                </div>
                {category.id === 'cat-grill-shabu' && (
                  <div className="mb-6 bg-white rounded-2xl border border-[#D5E9D8] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#174B32]">
                      <Flame className="w-4 h-4 text-[#246B45]" />
                      <span>Informasi Paket Grill &amp; Shabu</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm text-[#24352B]/85">
                      <div className="space-y-2">
                        <p className="font-semibold text-[#174B32]">Pilihan Saus:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Black Paper Sauce', 'Nirwana Garlic Dip', 'BBQ', 'Chili Oil'].map((sauce) => (
                            <button
                              key={sauce}
                              type="button"
                              onClick={() => setSelectedSauce(sauce)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                selectedSauce === sauce
                                  ? 'bg-[#246B45] text-white border-[#246B45]'
                                  : 'bg-[#F8FBF8] text-[#174B32] border-[#D5E9D8] hover:bg-[#EAF4EC]'
                              }`}
                            >
                              {sauce}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-semibold text-[#174B32]">Pilihan Tambahan Shabu Delight:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Kuah Tomyam (+Rp10.000)', 'Clear Soup (+Rp5.000)'].map((broth) => (
                            <button
                              key={broth}
                              type="button"
                              onClick={() => setSelectedShabuBroth(broth)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                selectedShabuBroth === broth
                                  ? 'bg-[#246B45] text-white border-[#246B45]'
                                  : 'bg-[#F8FBF8] text-[#174B32] border-[#D5E9D8] hover:bg-[#EAF4EC]'
                              }`}
                            >
                              {broth}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="font-semibold text-[#174B32]">Sudah Termasuk:</p>
                        <p className="text-xs leading-relaxed text-[#24352B]/80">
                          Kompor portable, gas portable, alat shabu (panci &amp; grill), peralatan makan, listrik &amp; gas.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map(renderCard)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
