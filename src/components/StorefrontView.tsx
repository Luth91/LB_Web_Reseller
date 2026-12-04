import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  KeyRound,
  MessageCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  BuyerCrmRow,
  ResellerDatabase,
  TenantRow,
  TenantThemeConfig,
  computeBrandPalette,
  formatRupiah,
  formatWaHref,
  safeStr,
  sanitizeExternalUrl,
} from '../types/reseller';
import { ProductIcon } from './ProductIcon';

interface StorefrontViewProps {
  db: ResellerDatabase;
  activeTenant: TenantRow | null;
  theme: TenantThemeConfig;
  onSwitchToAdmin: () => void;
  onSelectTenantSlug: (slug: string) => void;
}

interface UnifiedCatalogItem {
  id: string;
  source: 'master' | 'custom';
  kategori: string;
  nama_produk: string;
  ikon_url?: string;
  gdrive_url: string;
  hargaLabel: string;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  db,
  activeTenant,
  theme,
  onSwitchToAdmin,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<UnifiedCatalogItem | null>(null);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [emailLookupInput, setEmailLookupInput] = useState('');
  const [verifiedRecord, setVerifiedRecord] = useState<{
    buyer: BuyerCrmRow;
    productName: string;
    productUrl: string;
  } | null>(null);
  const [lookupError, setLookupError] = useState('');

  const palette = computeBrandPalette(theme.primaryColor);
  const isDarkSurface = theme.surfaceMode === 'deep-slate';

  const radiusPx =
    theme.radiusPreset === 'compact'
      ? '8px'
      : theme.radiusPreset === 'soft'
        ? '18px'
        : '12px';

  const canvasBg = isDarkSurface
    ? '#0f172a'
    : theme.surfaceMode === 'tinted-canvas'
      ? palette.soft
      : '#f8fafc';

  const surfaceBg = isDarkSurface ? '#1e293b' : '#ffffff';
  const borderCol = isDarkSurface ? '#334155' : '#e2e8f0';
  const textPrimary = isDarkSurface ? '#f8fafc' : '#0f172a';
  const textMuted = isDarkSurface ? '#cbd5e1' : '#64748b';

  const catalogItems = useMemo<UnifiedCatalogItem[]>(() => {
    const masterItems: UnifiedCatalogItem[] = db.Master_Products.filter(
      (m) => m.is_active
    ).map((m) => ({
      id: m.prod_id,
      source: 'master',
      kategori: m.kategori || 'Umum',
      nama_produk: m.nama_produk,
      ikon_url: m.ikon_url,
      gdrive_url: m.gdrive_url,
      hargaLabel: 'Lisensi Satuan',
    }));

    const customItems: UnifiedCatalogItem[] = db.Tenant_Products.filter(
      (c) => !activeTenant || c.tenant_id === activeTenant.tenant_id
    ).map((c) => ({
      id: c.custom_id,
      source: 'custom',
      kategori: c.kategori || 'Produk Toko',
      nama_produk: c.nama_produk,
      gdrive_url: c.gdrive_url,
      hargaLabel: formatRupiah(c.harga),
    }));

    return [...customItems, ...masterItems];
  }, [db.Master_Products, db.Tenant_Products, activeTenant]);

  const categories = useMemo(() => {
    const set = new Set<string>(['Semua']);
    catalogItems.forEach((item) => {
      if (item.kategori) set.add(item.kategori);
    });
    return Array.from(set);
  }, [catalogItems]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (selectedCategory !== 'Semua' && item.kategori !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.nama_produk.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, selectedCategory, searchQuery]);

  const tenantTestimonials = useMemo(() => {
    if (!activeTenant) return db.Testimonials;
    return db.Testimonials.filter((t) => t.tenant_id === activeTenant.tenant_id);
  }, [db.Testimonials, activeTenant]);

  const handleVerifyAccess = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setVerifiedRecord(null);

    const tokenClean = tokenInput.trim().toLowerCase();
    const emailClean = emailLookupInput.trim().toLowerCase();

    const found = db.Buyers_CRM.find((b) => {
      const tokenMatches = safeStr(b.token_akses).trim().toLowerCase() === tokenClean;
      const emailMatches =
        !emailClean ||
        safeStr(b.email_pembeli).trim().toLowerCase() === emailClean;
      const tenantMatches =
        !activeTenant || b.tenant_id === activeTenant.tenant_id;
      return tokenMatches && emailMatches && tenantMatches;
    });

    if (!found) {
      setLookupError(
        'Token akses atau email tidak ditemukan. Pastikan kode token sesuai dengan yang diberikan admin.'
      );
      return;
    }

    const masterMatch = db.Master_Products.find((m) => m.prod_id === found.prod_id);
    const customMatch = db.Tenant_Products.find((c) => c.custom_id === found.prod_id);
    const productName =
      masterMatch?.nama_produk || customMatch?.nama_produk || found.prod_id;
    const productUrl = sanitizeExternalUrl(
      masterMatch?.gdrive_url || customMatch?.gdrive_url
    );

    setVerifiedRecord({
      buyer: found,
      productName,
      productUrl,
    });
  };

  const brandName = activeTenant?.brand_name || 'Toko Digital';
  const tagline = activeTenant?.tagline || 'Pusat Aset Digital';
  const waHref = formatWaHref(
    activeTenant?.wa_number,
    `Halo ${brandName}, saya tertarik dengan produk digital di katalog Anda.`
  );

  return (
    <div
      className="min-h-screen transition-colors"
      style={{ backgroundColor: canvasBg, color: textPrimary }}
    >
      {/* Top Bar Contract: [Brand wordmark] — [4 nav links] — [1 primary CTA] */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: isDarkSurface
            ? 'rgba(30, 41, 59, 0.92)'
            : 'rgba(255, 255, 255, 0.92)',
          borderColor: borderCol,
        }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display font-bold text-lg tracking-tight whitespace-nowrap shrink-0"
            style={{ color: textPrimary }}
          >
            {brandName}
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            style={{ color: textMuted }}
            aria-label="Navigasi Etalase"
          >
            <a
              href="#katalog"
              className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Katalog
            </a>
            <a
              href="#testimoni"
              className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Testimoni
            </a>
            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Cek Akses
            </button>
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Panel Admin
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: palette.primary,
                color: palette.contrastText,
                borderRadius: radiusPx,
              }}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Hubungi Admin</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10">
        <div
          className="border p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          style={{
            backgroundColor: surfaceBg,
            borderColor: borderCol,
            borderRadius: radiusPx,
          }}
        >
          <div className="lg:col-span-8 space-y-4">
            <div className="text-xs font-medium" style={{ color: textMuted }}>
              {brandName} · Katalog Produk Digital · /{activeTenant?.slug || 'demo'}
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-balance leading-[1.12]">
              {tagline}
            </h1>
            <p
              className="text-base leading-relaxed max-w-2xl"
              style={{ color: textMuted }}
            >
              Dapatkan produk digital siap pakai, media interaktif, dan koleksi eksklusif dari{' '}
              <span className="font-semibold" style={{ color: textPrimary }}>
                {brandName}
              </span>
              . Pesan langsung via WhatsApp atau buka akses materi menggunakan token pembeli Anda.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#katalog"
                className="px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.contrastText,
                  borderRadius: radiusPx,
                }}
              >
                <span>Jelajahi Katalog</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                className="px-5 py-2.5 text-sm font-semibold border inline-flex items-center gap-2 transition-colors"
                style={{
                  borderColor: borderCol,
                  color: textPrimary,
                  borderRadius: radiusPx,
                }}
              >
                <KeyRound className="w-4 h-4" />
                <span>Cek Token Akses</span>
              </button>
              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="md:hidden px-4 py-2.5 text-sm font-semibold border inline-flex items-center gap-2"
                style={{
                  borderColor: borderCol,
                  color: textPrimary,
                  borderRadius: radiusPx,
                }}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Admin</span>
              </button>
            </div>
          </div>

          <div
            className="lg:col-span-4 border p-6 space-y-4"
            style={{
              backgroundColor: isDarkSurface ? '#0f172a' : palette.soft,
              borderColor: borderCol,
              borderRadius: radiusPx,
            }}
          >
            <div className="text-xs font-semibold" style={{ color: textMuted }}>
              Ringkasan Katalog Toko
            </div>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <div className="text-2xl font-bold font-display tabular-nums">
                  {catalogItems.length}
                </div>
                <div className="text-xs mt-0.5" style={{ color: textMuted }}>
                  Produk Tersedia
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-display tabular-nums">
                  {categories.length - 1}
                </div>
                <div className="text-xs mt-0.5" style={{ color: textMuted }}>
                  Kategori Aktif
                </div>
              </div>
            </div>
            <div className="pt-3 border-t text-xs flex items-center gap-2" style={{ borderColor: borderCol, color: textMuted }}>
              <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: palette.primary }} />
              <span>Pengiriman tautan Google Drive langsung setelah konfirmasi</span>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="katalog" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold font-display">Katalog Produk Digital</h2>
            <p className="text-sm mt-1" style={{ color: textMuted }}>
              Pilih produk satuan untuk pemesanan cepat atau pratinjau detail akses.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: textMuted }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama atau kategori..."
              className="w-full pl-9 pr-3.5 py-2 text-sm border focus:outline-none"
              style={{
                backgroundColor: surfaceBg,
                borderColor: borderCol,
                color: textPrimary,
                borderRadius: radiusPx,
              }}
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className="px-3.5 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: active ? palette.primary : surfaceBg,
                  color: active ? palette.contrastText : textMuted,
                  borderColor: active ? palette.primary : borderCol,
                  borderRadius: radiusPx,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredCatalog.length === 0 ? (
          <div
            className="border p-12 text-center text-sm"
            style={{
              backgroundColor: surfaceBg,
              borderColor: borderCol,
              color: textMuted,
              borderRadius: radiusPx,
            }}
          >
            Tidak ada produk yang cocok dengan filter pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCatalog.map((item) => (
              <article
                key={`${item.source}-${item.id}`}
                className="border p-5 flex flex-col justify-between gap-5 transition-transform duration-150 hover:-translate-y-0.5"
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: borderCol,
                  borderRadius: radiusPx,
                }}
              >
                <div className="space-y-4">
                  <div className="text-xs font-medium" style={{ color: textMuted }}>
                    {item.kategori} · {item.id}
                  </div>
                  <div className="flex items-start gap-3.5">
                    <ProductIcon
                      src={item.ikon_url}
                      alt={item.nama_produk}
                      sizeClass="w-12 h-12"
                      accentColor={palette.primary}
                    />
                    <h3 className="font-display font-bold text-base leading-snug">
                      {item.nama_produk}
                    </h3>
                  </div>
                </div>

                <div
                  className="pt-4 border-t flex items-center justify-between gap-3"
                  style={{ borderColor: borderCol }}
                >
                  <div className="text-sm font-bold tabular-nums">{item.hargaLabel}</div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(item)}
                    className="px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: palette.primary,
                      color: palette.contrastText,
                      borderRadius: radiusPx,
                    }}
                  >
                    Pesan Produk
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Testimonials Section (Claim-to-Proof Adjacency) */}
      <section id="testimoni" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <div>
          <h2 className="text-2xl font-bold font-display">Testimoni Pembeli</h2>
          <p className="text-sm mt-1" style={{ color: textMuted }}>
            Ulasan pelanggan yang telah menggunakan aset digital dari {brandName}.
          </p>
        </div>

        {tenantTestimonials.length === 0 ? (
          <div
            className="border p-8 text-sm"
            style={{
              backgroundColor: surfaceBg,
              borderColor: borderCol,
              color: textMuted,
              borderRadius: radiusPx,
            }}
          >
            Belum ada testimoni yang dipublikasikan untuk toko ini. Admin dapat menambahkannya di menu{' '}
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="font-semibold underline"
              style={{ color: textPrimary }}
            >
              Panel Admin → Testimoni
            </button>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tenantTestimonials.map((t) => (
              <blockquote
                key={t.testi_id}
                className="border p-6 flex flex-col justify-between gap-4"
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: borderCol,
                  borderRadius: radiusPx,
                }}
              >
                <p className="text-sm leading-relaxed">“{t.isi_testimoni}”</p>
                <footer className="text-xs flex items-center justify-between pt-3 border-t" style={{ borderColor: borderCol, color: textMuted }}>
                  <span className="font-semibold" style={{ color: textPrimary }}>
                    {t.nama_pembeli}
                  </span>
                  <span className="font-mono tabular-nums">{t.tanggal || '-'}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer
        className="border-t mt-8"
        style={{ borderColor: borderCol, backgroundColor: surfaceBg }}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs" style={{ color: textMuted }}>
          <div>
            © {new Date().getFullYear()} {brandName} · {tagline}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              className="hover:underline"
            >
              Cek Token Akses
            </button>
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="hover:underline"
            >
              Masuk Panel Admin
            </button>
          </div>
        </div>
      </footer>

      {/* Order / Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white text-slate-900 border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <ProductIcon
                  src={selectedProduct.ikon_url}
                  alt={selectedProduct.nama_produk}
                  accentColor={palette.primary}
                />
                <div>
                  <div className="text-xs text-slate-500">
                    {selectedProduct.kategori} · {selectedProduct.id}
                  </div>
                  <h3 className="text-base font-bold font-display text-slate-900">
                    {selectedProduct.nama_produk}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup modal produk"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
              <span className="text-slate-600">Harga / Paket</span>
              <span className="font-bold text-slate-900 tabular-nums">
                {selectedProduct.hargaLabel}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Anda
                </label>
                <input
                  type="text"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Nama lengkap"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email untuk Pengiriman Akses
                </label>
                <input
                  type="email"
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              <a
                href={formatWaHref(
                  activeTenant?.wa_number,
                  `Halo ${brandName}, saya ingin memesan produk:\n- Produk: ${selectedProduct.nama_produk} (${selectedProduct.id})\n- Nama: ${buyerName || '-'}\n- Email: ${buyerEmail || '-'}`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.contrastText,
                }}
              >
                <MessageCircle className="w-4 h-4" />
                <span>Pesan via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Buyer Access Token Verification Modal */}
      {accessModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white text-slate-900 border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-display">
                  Cek Akses Produk Pembeli
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Masukkan token akses dari admin untuk membuka tautan produk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup modal cek akses"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleVerifyAccess} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Token Akses
                </label>
                <input
                  type="text"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Contoh: LB-9X4K2P"
                  required
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Pembeli (opsional)
                </label>
                <input
                  type="email"
                  value={emailLookupInput}
                  onChange={(e) => setEmailLookupInput(e.target.value)}
                  placeholder="email@pembeli.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 text-xs font-semibold rounded-xl transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: palette.primary,
                  color: palette.contrastText,
                }}
              >
                Verifikasi & Buka Akses
              </button>
            </form>

            {lookupError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {lookupError}
              </div>
            )}

            {verifiedRecord && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                <div className="text-xs font-semibold text-emerald-900">
                  Akses Terverifikasi ({verifiedRecord.buyer.trx_id})
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {verifiedRecord.productName}
                </div>
                {verifiedRecord.productUrl ? (
                  <a
                    href={verifiedRecord.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                  >
                    <span>Buka Link Produk</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <div className="text-xs text-emerald-800">
                    Link produk belum diatur untuk item ini.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
