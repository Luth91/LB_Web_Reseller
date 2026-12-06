import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  Layers,
  MessageCircle,
  Package,
  PackageOpen,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {CategoryItem, ProductItem, StoreDesign} from '../types/store';
import {SafeImage} from './SafeImage';
import {ProductDetailModal} from './ProductDetailModal';
import {
  buildWhatsAppOrderUrl,
  formatHargaRupiah,
  parseDisplayPriceToNumber,
  sanitizeHttpUrl,
} from '../utils/security';

interface StorefrontViewProps {
  design: StoreDesign;
  categories: CategoryItem[];
  products: ProductItem[];
  selectedCategory: string;
  searchQuery: string;
  isLoading: boolean;
  errorMessage: string | null;
  hasGasUrl: boolean;
  onSelectCategory: (catName: string) => void;
  onSearchChange: (q: string) => void;
  onRetryLoad: () => void;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  design,
  categories,
  products,
  selectedCategory,
  searchQuery,
  isLoading,
  errorMessage,
  hasGasUrl,
  onSelectCategory,
  onSearchChange,
  onRetryLoad,
}) => {
  const [ownerFilter, setOwnerFilter] = useState<'ALL' | 'SUPER_ADMIN' | 'RESELLER'>('ALL');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'name_asc'>(
    'default',
  );
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  const bgUrl = sanitizeHttpUrl(design.background_url);
  const waCatalogUrl = buildWhatsAppOrderUrl(
    design.no_whatsapp,
    `Halo Admin ${design.nama_toko}, saya ingin bertanya dan memesan produk digital di etalase.`,
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      if (selectedCategory !== 'ALL' && item.kategori !== selectedCategory) return false;
      if (ownerFilter !== 'ALL' && item.owner_role !== ownerFilter) return false;
      if (q) {
        const hay = `${item.nama_produk} ${item.kategori} ${item.deskripsi}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort(
        (a, b) =>
          parseDisplayPriceToNumber(a.harga_tampil) - parseDisplayPriceToNumber(b.harga_tampil),
      );
    }
    if (sortBy === 'price_desc') {
      return [...list].sort(
        (a, b) =>
          parseDisplayPriceToNumber(b.harga_tampil) - parseDisplayPriceToNumber(a.harga_tampil),
      );
    }
    if (sortBy === 'name_asc') {
      return [...list].sort((a, b) => a.nama_produk.localeCompare(b.nama_produk));
    }
    return list;
  }, [products, selectedCategory, ownerFilter, searchQuery, sortBy]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Error State Banner */}
      {hasGasUrl && errorMessage && (
        <div className="rounded-2xl bg-[#FFE4E6] border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-extrabold text-slate-900">Gagal Memuat Data Etalase</h2>
            <p className="text-xs font-medium text-slate-700">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="neo-btn px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-slate-900 shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* 1. SPLIT HERO BANNER (2 Columns Desktop, Stacked Mobile) */}
      <section className="neo-card overflow-hidden">
        <div
          className="h-3 w-full border-b-2 border-slate-900"
          style={{backgroundColor: 'var(--primary-color)'}}
        />
        <div className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FACC15] border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] text-xs font-extrabold text-slate-900">
              <Sparkles size={14} />
              <span>100% Akses Instan &amp; Terkurasi</span>
            </span>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1] text-balance">
                {design.nama_toko || 'Etalase Digital'}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {design.tagline ||
                  'Solusi produk digital pilihan yang praktis, terkurasi, dan langsung diproses oleh admin toko.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {waCatalogUrl ? (
                <a
                  href={waCatalogUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neo-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <MessageCircle size={18} />
                  <span>Hubungi Admin via WA</span>
                </a>
              ) : (
                <a
                  href="#katalog-produk"
                  className="neo-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <MessageCircle size={18} />
                  <span>Hubungi Admin via WA</span>
                </a>
              )}

              <a
                href="#katalog-produk"
                className="neo-btn inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-extrabold bg-white text-slate-900"
              >
                <span>Jelajahi Katalog</span>
                <ArrowDown size={16} />
              </a>
            </div>
          </div>

          {/* Right Column: Background Preview Card OR Lively Summary Card */}
          <div className="lg:col-span-5">
            {bgUrl ? (
              <div className="rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] overflow-hidden bg-[#F8FAFC]">
                <div className="relative aspect-[16/10] w-full">
                  <img
                    src={bgUrl}
                    alt={design.nama_toko}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 bg-white border-t-2 border-slate-900 flex items-center justify-between gap-3">
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {design.nama_toko}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#38BDF8] border-2 border-slate-900 text-[11px] font-extrabold font-mono-tabular text-slate-900 shrink-0">
                    {products.length} Produk
                  </span>
                </div>
              </div>
            ) : (
              <div
                className="rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] p-6 space-y-5"
                style={{
                  backgroundColor: 'var(--primary-color)',
                  color: 'var(--primary-contrast)',
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="px-3 py-1 rounded-full bg-white border-2 border-slate-900 text-[11px] font-extrabold text-slate-900 font-mono-tabular">
                    ?toko={design.slug_toko}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#84CC16] border-2 border-slate-900 text-[11px] font-extrabold text-slate-900">
                    Etalase Aktif
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="rounded-xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] p-4 text-slate-900">
                    <div className="w-9 h-9 rounded-lg bg-[#38BDF8] border-2 border-slate-900 flex items-center justify-center mb-2.5">
                      <Package size={18} />
                    </div>
                    <div className="text-2xl font-extrabold font-mono-tabular">
                      {products.length}
                    </div>
                    <div className="text-xs font-bold text-slate-600">Produk Tersedia</div>
                  </div>

                  <div className="rounded-xl bg-white border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] p-4 text-slate-900">
                    <div className="w-9 h-9 rounded-lg bg-[#FACC15] border-2 border-slate-900 flex items-center justify-center mb-2.5">
                      <Layers size={18} />
                    </div>
                    <div className="text-2xl font-extrabold font-mono-tabular">
                      {categories.length}
                    </div>
                    <div className="text-xs font-bold text-slate-600">Kategori Pilihan</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. INTEGRATED SEARCH & HORIZONTAL CATEGORY FILTER BAR */}
      <section id="katalog-produk" className="space-y-4">
        <div className="neo-card p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Wide Search Input */}
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari nama produk, kategori, atau deskripsi..."
                className="w-full h-11 pl-11 pr-4 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
              <select
                value={ownerFilter}
                onChange={(e) =>
                  setOwnerFilter(e.target.value as 'ALL' | 'SUPER_ADMIN' | 'RESELLER')
                }
                aria-label="Filter sumber produk"
                className="h-11 px-3.5 rounded-xl bg-white border-2 border-slate-900 text-xs font-bold text-slate-900 focus:outline-none"
              >
                <option value="ALL">Sumber: Semua</option>
                <option value="SUPER_ADMIN">Produk Pusat</option>
                <option value="RESELLER">Produk Toko</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'default' | 'price_asc' | 'price_desc' | 'name_asc',
                  )
                }
                aria-label="Urutkan produk"
                className="h-11 px-3.5 rounded-xl bg-white border-2 border-slate-900 text-xs font-bold text-slate-900 focus:outline-none"
              >
                <option value="default">Urutan Default</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
                <option value="name_asc">Nama A - Z</option>
              </select>
            </div>
          </div>

          {/* Horizontal Category Filter Row with Small Category Icons */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => onSelectCategory('ALL')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 border-slate-900 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                selectedCategory === 'ALL'
                  ? 'shadow-[3px_3px_0px_#0f172a] -translate-y-0.5'
                  : 'bg-[#FFFDF7] text-slate-800 hover:bg-slate-100'
              }`}
              style={
                selectedCategory === 'ALL'
                  ? {
                      backgroundColor: 'var(--accent-color)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
            >
              <Layers size={14} />
              <span>Semua ({products.length})</span>
            </button>

            {categories.map((cat) => {
              const isActive = selectedCategory === cat.nama_kategori;
              const catImg = sanitizeHttpUrl(cat.ikon_kategori);
              return (
                <button
                  key={cat.cat_id}
                  type="button"
                  onClick={() => onSelectCategory(isActive ? 'ALL' : cat.nama_kategori)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border-2 border-slate-900 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all ${
                    isActive
                      ? 'shadow-[3px_3px_0px_#0f172a] -translate-y-0.5'
                      : 'bg-[#FFFDF7] text-slate-800 hover:bg-slate-100'
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                >
                  {catImg ? (
                    <img
                      src={catImg}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded object-cover border border-slate-900/40 shrink-0"
                    />
                  ) : (
                    <Tag size={14} className="shrink-0" />
                  )}
                  <span>{cat.nama_kategori}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. PROPORTIONAL PRODUCT GRID */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({length: 8}).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-2xl bg-white border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const formattedPrice = formatHargaRupiah(product.harga_tampil);
              const directWa = buildWhatsAppOrderUrl(
                design.no_whatsapp,
                `Halo ${design.nama_toko}, saya ingin memesan produk: ${product.nama_produk} (${formattedPrice}).`,
              );

              return (
                <article
                  key={product.prod_id}
                  className="bg-white rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between overflow-hidden"
                >
                  {/* 1. Top Image / Icon Area */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="relative aspect-[16/10] w-full bg-[#F8FAFC] border-b-2 border-slate-900 overflow-hidden block text-left group focus-visible:outline-none"
                    >
                      <SafeImage
                        src={product.gambar_url}
                        alt={product.nama_produk}
                        fallbackLabel={product.nama_produk}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        iconSize={32}
                      />
                      <span className="absolute left-3 top-3 px-2.5 py-1 rounded-lg bg-[#FACC15] border-2 border-slate-900 text-[11px] font-extrabold text-slate-900 shadow-[2px_2px_0px_#0f172a] max-w-[75%] truncate">
                        {product.kategori}
                      </span>
                    </button>

                    {/* 2. Middle Content Area */}
                    <div className="p-4 space-y-2">
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="text-left w-full focus-visible:outline-none"
                      >
                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 leading-snug line-clamp-2 hover:underline">
                          {product.nama_produk}
                        </h3>
                      </button>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {product.deskripsi ||
                          'Produk digital siap pakai dengan pengiriman instan via WhatsApp admin.'}
                      </p>
                    </div>
                  </div>

                  {/* 3. Footer Area separated by thin line */}
                  <div className="px-4 py-3 border-t border-slate-200 bg-[#FFFDF7] flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-slate-900 text-xs font-extrabold font-mono-tabular text-slate-900 truncate">
                      {formattedPrice}
                    </span>

                    {directWa ? (
                      <a
                        href={directWa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="neo-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Order WA</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="neo-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Order WA</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="neo-card py-14 px-6 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FACC15] border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] flex items-center justify-center">
              <PackageOpen size={26} className="text-slate-900" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {hasGasUrl ? 'Tidak ada produk ditemukan' : 'Katalog Sedang Disiapkan'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              {hasGasUrl
                ? 'Coba ubah kata kunci pencarian atau pilih kategori lain untuk melihat produk yang tersedia.'
                : 'Belum ada data produk yang dimuat. Silakan hubungi pengelola toko atau login sebagai Super Admin.'}
            </p>
            {hasGasUrl && (selectedCategory !== 'ALL' || searchQuery || ownerFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('ALL');
                  onSearchChange('');
                  setOwnerFilter('ALL');
                }}
                className="neo-btn px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-slate-900"
              >
                Reset Pencarian &amp; Filter
              </button>
            )}
          </div>
        )}
      </section>

      <ProductDetailModal
        product={activeProduct}
        design={design}
        onClose={() => setActiveProduct(null)}
      />
    </div>
  );
};
