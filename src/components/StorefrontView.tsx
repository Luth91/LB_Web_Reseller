import React, {useMemo, useState} from 'react';
import {
  Check,
  Copy,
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
  copiedLink: boolean;
  onSelectCategory: (catName: string) => void;
  onSearchChange: (q: string) => void;
  onCopyStoreLink: () => void;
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
  copiedLink,
  onSelectCategory,
  onSearchChange,
  onCopyStoreLink,
  onRetryLoad,
}) => {
  const [ownerFilter, setOwnerFilter] = useState<'ALL' | 'SUPER_ADMIN' | 'RESELLER'>('ALL');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'name_asc'>(
    'default',
  );
  const [activeProduct, setActiveProduct] = useState<ProductItem | null>(null);

  const logoSrc = sanitizeHttpUrl(design.logo_url);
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
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-rose-900">Gagal Memuat Data Etalase</h2>
            <p className="text-xs text-rose-700">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-rose-200 text-rose-800 hover:bg-rose-100 transition-colors shrink-0 shadow-xs"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* 1. MODERN SPLIT / BENTO HERO BANNER */}
      <section
        className="relative rounded-3xl overflow-hidden shadow-lg border border-slate-200/70"
        style={
          bgUrl
            ? {backgroundColor: '#0F172A', color: '#FFFFFF'}
            : {
                backgroundColor: 'var(--primary-color)',
                color: 'var(--primary-contrast)',
              }
        }
      >
        {bgUrl ? (
          <>
            <img
              src={bgUrl}
              alt=""
              referrerPolicy="no-referrer"
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/50"
              aria-hidden="true"
            />
          </>
        ) : (
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 85% 20%, var(--accent-color), transparent 55%)',
            }}
            aria-hidden="true"
          />
        )}

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Identity & CTAs */}
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-start sm:items-center gap-4">
              {logoSrc && (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/95 p-1.5 shadow-lg border border-white/30 shrink-0 overflow-hidden">
                  <SafeImage
                    src={logoSrc}
                    alt={design.nama_toko}
                    className="w-full h-full object-cover rounded-xl"
                    iconSize={26}
                  />
                </div>
              )}

              <div className="space-y-2 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold">
                  <Sparkles size={13} />
                  <span>Akses Instan • Produk Digital Terkurasi</span>
                </div>
                <h1 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold tracking-tight leading-[1.12] text-balance">
                  {design.nama_toko || 'Etalase Digital'}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-base opacity-90 leading-relaxed max-w-2xl">
              {design.tagline ||
                'Solusi produk digital pilihan yang praktis, terkurasi, dan langsung diproses oleh admin toko.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {waCatalogUrl ? (
                <a
                  href={waCatalogUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <MessageCircle size={17} />
                  <span>Chat WhatsApp Admin</span>
                </a>
              ) : (
                <a
                  href="#katalog-produk"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
                  style={{
                    backgroundColor: 'var(--accent-color)',
                    color: 'var(--accent-contrast)',
                  }}
                >
                  <MessageCircle size={17} />
                  <span>Chat WhatsApp Admin</span>
                </a>
              )}

              <button
                type="button"
                onClick={onCopyStoreLink}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 transition-all active:scale-[0.98]"
              >
                {copiedLink ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link Toko'}</span>
              </button>
            </div>
          </div>

          {/* Right Bento Summary Tiles */}
          <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-3.5">
            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 sm:p-5 flex items-center gap-4">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Package size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-extrabold font-mono-tabular leading-none">
                  {products.length}
                </div>
                <div className="text-xs opacity-80 mt-1">Produk Tersedia</div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 sm:p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <Layers size={20} />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-extrabold font-mono-tabular leading-none">
                  {categories.length}
                </div>
                <div className="text-xs opacity-80 mt-1">Kategori Pilihan</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE CATEGORY PILL BAR & SEARCH TOOLBAR */}
      <section id="katalog-produk" className="space-y-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            {/* Horizontal Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 flex-1">
              <button
                type="button"
                onClick={() => onSelectCategory('ALL')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 ${
                  selectedCategory === 'ALL'
                    ? 'shadow-sm'
                    : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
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
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 ${
                      isActive
                        ? 'shadow-sm'
                        : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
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
                        className="w-4 h-4 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <Tag size={13} className="shrink-0" />
                    )}
                    <span>{cat.nama_kategori}</span>
                  </button>
                );
              })}
            </div>

            {/* Right: Modern Search Input + Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <div className="relative w-full sm:w-64">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Cari produk digital..."
                  className="w-full h-10 pl-4 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all"
                />
                <Search
                  size={15}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={ownerFilter}
                  onChange={(e) =>
                    setOwnerFilter(e.target.value as 'ALL' | 'SUPER_ADMIN' | 'RESELLER')
                  }
                  aria-label="Filter sumber produk"
                  className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                >
                  <option value="ALL">Semua Sumber</option>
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
                  className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                >
                  <option value="default">Urutkan</option>
                  <option value="price_asc">Termurah</option>
                  <option value="price_desc">Termahal</option>
                  <option value="name_asc">Nama A - Z</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 3. PREMIUM PRODUCT GRID / SKELETON SHIMMER / FRIENDLY EMPTY STATE */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({length: 8}).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] w-full skeleton-shimmer" />
                  <div className="p-5 space-y-3">
                    <div className="h-4 w-24 rounded-full skeleton-shimmer" />
                    <div className="h-5 w-4/5 rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-full rounded-lg skeleton-shimmer" />
                    <div className="h-3.5 w-2/3 rounded-lg skeleton-shimmer" />
                  </div>
                </div>
                <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between">
                  <div className="h-5 w-20 rounded-lg skeleton-shimmer" />
                  <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
                </div>
              </div>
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
                  className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between h-full overflow-hidden"
                >
                  <div>
                    {/* 1. Area Gambar/Ikon Rasio 16:10 */}
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="relative aspect-[16/10] w-full bg-gradient-to-br from-slate-100 to-slate-50 overflow-hidden block text-left focus-visible:outline-none"
                    >
                      <SafeImage
                        src={product.gambar_url}
                        alt={product.nama_produk}
                        fallbackLabel={product.nama_produk}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        iconSize={32}
                      />
                    </button>

                    {/* 2 & 3. Badge Kategori + Judul + Deskripsi */}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 truncate max-w-[75%]">
                          {product.kategori}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400 shrink-0">
                          {product.owner_role === 'SUPER_ADMIN' ? 'Pusat' : 'Toko'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="text-left w-full focus-visible:outline-none"
                      >
                        <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[var(--primary-color)] transition-colors">
                          {product.nama_produk}
                        </h3>
                      </button>

                      <p className="text-sm text-slate-500 leading-relaxed line-clamp-2">
                        {product.deskripsi ||
                          'Produk digital siap pakai dengan pengiriman instan via WhatsApp admin.'}
                      </p>
                    </div>
                  </div>

                  {/* 4. Footer Kartu Rata Sejajar */}
                  <div className="px-5 py-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-3">
                    <span
                      className="text-sm sm:text-base font-extrabold font-mono-tabular truncate"
                      style={{color: 'var(--primary-color)'}}
                    >
                      {formattedPrice}
                    </span>

                    {directWa ? (
                      <a
                        href={directWa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-[0.98] shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Pesan Sekarang</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveProduct(product)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs hover:shadow-md transition-all active:scale-[0.98] shrink-0"
                        style={{
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Pesan Sekarang</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm py-16 px-6 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
              <PackageOpen size={30} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {hasGasUrl ? 'Produk tidak ditemukan' : 'Katalog Sedang Disiapkan'}
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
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
                className="mt-2 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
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
