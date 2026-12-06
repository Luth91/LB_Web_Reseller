import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Crown,
  Edit3,
  ExternalLink,
  FolderKanban,
  Layers,
  Loader2,
  LogOut,
  Package,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AuthCredentials,
  AuthUser,
  CategoryItem,
  DashboardTab,
  ProductItem,
  ResellerAccount,
  StoreDesign,
} from '../types/store';
import {deleteProduct, fetchDashboardData, saveProduct} from '../services/gasApi';
import {formatHargaRupiah, formatThousandsDots} from '../utils/security';
import {SafeImage} from './SafeImage';
import {DesignEditorPanel} from './DesignEditorPanel';
import {CategoryManagerPanel} from './CategoryManagerPanel';
import {ResellerManagerPanel} from './ResellerManagerPanel';

interface DashboardViewProps {
  authUser: AuthUser;
  authCredentials: AuthCredentials;
  onLogout: () => void;
  onPreviewStorefront: (slug: string) => void;
  onActiveStoreDesignUpdated: (design: StoreDesign) => void;
  onOpenGasModal: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  authUser,
  authCredentials,
  onLogout,
  onPreviewStorefront,
  onActiveStoreDesignUpdated,
  onOpenGasModal,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('products');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [design, setDesign] = useState<StoreDesign>({
    slug_toko: authUser.slug_toko,
    nama_toko: authUser.nama,
    tagline: '',
    warna_utama: '#0F172A',
    warna_aksen: '#2563EB',
    logo_url: '',
    background_url: '',
    no_whatsapp: '',
  });
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [resellers, setResellers] = useState<ResellerAccount[]>([]);

  // Product modal & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'OWN' | 'CENTER'>('ALL');
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [confirmDeleteProd, setConfirmDeleteProd] = useState<ProductItem | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchDashboardData(authCredentials);
      if (data.design) setDesign(data.design);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setProducts(Array.isArray(data.products) ? data.products : []);
      if (Array.isArray(data.resellers)) setResellers(data.resellers);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, [authCredentials]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const canModifyProduct = (p: ProductItem) => {
    if (authUser.role === 'SUPER_ADMIN') return p.owner_role === 'SUPER_ADMIN';
    return (
      p.owner_role === 'RESELLER' &&
      p.owner_slug.toLowerCase() === authUser.slug_toko.toLowerCase()
    );
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (sourceFilter === 'CENTER' && p.owner_role !== 'SUPER_ADMIN') return false;
      if (sourceFilter === 'OWN' && p.owner_role !== authUser.role) return false;
      if (q) {
        const hay = `${p.nama_produk} ${p.kategori} ${p.prod_id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, searchQuery, sourceFilter, authUser.role]);

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdCategory(categories[0]?.nama_kategori || '');
    setProdPrice('');
    setProdImage('');
    setProdDesc('');
    setIsProductModalOpen(true);
  };

  const openEditProduct = (prod: ProductItem) => {
    setEditingProduct(prod);
    setProdName(prod.nama_produk);
    setProdCategory(prod.kategori);
    setProdPrice(formatThousandsDots(prod.harga_tampil));
    setProdImage(prod.gambar_url);
    setProdDesc(prod.deskripsi);
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProduct(true);
    setErrorMsg(null);
    try {
      await saveProduct(authCredentials, {
        prod_id: editingProduct?.prod_id,
        nama_produk: prodName.trim(),
        kategori: prodCategory.trim() || 'Umum',
        harga_tampil: formatHargaRupiah(prodPrice),
        gambar_url: prodImage.trim(),
        deskripsi: prodDesc.trim(),
      });
      await loadDashboard();
      setIsProductModalOpen(false);
      onNotify(
        'success',
        editingProduct ? 'Produk berhasil diperbarui.' : 'Produk baru ditambahkan.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan produk.';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (prod: ProductItem) => {
    setIsSavingProduct(true);
    try {
      await deleteProduct(authCredentials, prod.prod_id);
      setConfirmDeleteProd(null);
      await loadDashboard();
      onNotify('success', `Produk "${prod.nama_produk}" dihapus.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus produk.';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsSavingProduct(false);
    }
  };

  const ownCount = products.filter((p) => canModifyProduct(p)).length;
  const centerCount = products.filter((p) => p.owner_role === 'SUPER_ADMIN').length;
  const activeResellerCount = resellers.filter((r) => r.is_active).length;

  const navItems: {id: DashboardTab; label: string; icon: React.ReactNode; superOnly?: boolean}[] = [
    {
      id: 'products',
      label: authUser.role === 'SUPER_ADMIN' ? 'Produk Pusat' : 'Katalog Produk',
      icon: <Package size={16} />,
    },
    {
      id: 'design',
      label: 'Desain Web',
      icon: <Palette size={16} />,
    },
    {
      id: 'categories',
      label: 'Master Kategori',
      icon: <FolderKanban size={16} />,
      superOnly: true,
    },
    {
      id: 'resellers',
      label: 'Akun Reseller',
      icon: <Users size={16} />,
      superOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.superOnly || authUser.role === 'SUPER_ADMIN',
  );

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col lg:flex-row gap-6 items-start">
      {/* LEFT SIDEBAR (Desktop) + TOP THUMB BAR (Mobile) */}
      <aside className="w-full lg:w-72 shrink-0 space-y-4 lg:sticky lg:top-24">
        {/* Profile Card + Quick Lihat Etalase Toko */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            {authUser.role === 'SUPER_ADMIN' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-bold">
                <Crown size={13} />
                <span>SUPER ADMIN</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
                <Store size={13} />
                <span>RESELLER</span>
              </span>
            )}

            <button
              type="button"
              onClick={loadDashboard}
              disabled={isLoading}
              className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              title="Sinkronkan Data"
              aria-label="Sinkronkan Data"
            >
              <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="space-y-0.5">
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 truncate">
              {authUser.nama}
            </h1>
            <p className="text-xs text-slate-500 truncate">{authUser.email}</p>
          </div>

          <button
            type="button"
            onClick={() => onPreviewStorefront(authUser.slug_toko)}
            className="w-full py-2.5 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs hover:shadow-md transition-all active:scale-[0.99]"
            style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
          >
            <ExternalLink size={14} />
            <span>Lihat Etalase Toko</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-2.5">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {visibleNavItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'shadow-xs font-bold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-color)',
                          color: 'var(--accent-contrast)',
                        }
                      : undefined
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}

            {authUser.role === 'SUPER_ADMIN' && (
              <button
                type="button"
                onClick={onOpenGasModal}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
              >
                <Settings size={16} />
                <span>Konfigurasi Server GAS</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap text-rose-600 hover:bg-rose-50 transition-colors lg:mt-2"
            >
              <LogOut size={16} />
              <span>Keluar</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* MAIN DASHBOARD WORKSPACE */}
      <div className="flex-1 min-w-0 w-full space-y-6">
        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Package size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 truncate">
                Total Produk Aktif
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-slate-900">
                {products.length}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Layers size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 truncate">Produk Pusat</div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-slate-900">
                {centerCount}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              {authUser.role === 'SUPER_ADMIN' ? <FolderKanban size={20} /> : <Store size={20} />}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 truncate">
                {authUser.role === 'SUPER_ADMIN' ? 'Master Kategori' : 'Produk Pribadi'}
              </div>
              <div className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-slate-900">
                {authUser.role === 'SUPER_ADMIN' ? categories.length : ownCount}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm p-4 sm:p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              {authUser.role === 'SUPER_ADMIN' ? <Users size={20} /> : <ExternalLink size={20} />}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 truncate">
                {authUser.role === 'SUPER_ADMIN' ? 'Reseller Aktif' : 'Slug Etalase'}
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-tabular text-slate-900 truncate">
                {authUser.role === 'SUPER_ADMIN'
                  ? `${activeResellerCount}/${resellers.length}`
                  : authUser.slug_toko}
              </div>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs font-medium text-rose-800">
            {errorMsg}
          </div>
        )}

        {/* TAB 1: PRODUCTS MANAGEMENT */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                <div className="relative w-full sm:w-72">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama produk atau ID..."
                    className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  />
                </div>

                {authUser.role === 'RESELLER' && (
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value as 'ALL' | 'OWN' | 'CENTER')}
                    className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  >
                    <option value="ALL">Semua Produk ({products.length})</option>
                    <option value="OWN">Milik Saya ({ownCount})</option>
                    <option value="CENTER">Produk Pusat ({centerCount})</option>
                  </select>
                )}
              </div>

              <button
                type="button"
                onClick={openCreateProduct}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
              >
                <Plus size={15} />
                <span>
                  {authUser.role === 'SUPER_ADMIN' ? 'Tambah Produk Pusat' : 'Tambah Produk Saya'}
                </span>
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
              {isLoading ? (
                <div className="p-6 space-y-3">
                  {Array.from({length: 4}).map((_, idx) => (
                    <div key={idx} className="h-12 rounded-xl skeleton-shimmer" />
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <p className="text-sm font-bold text-slate-900">Belum ada produk</p>
                  <p className="text-xs text-slate-500">
                    Klik tombol tambah produk untuk mulai mengisi etalase.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-3.5 px-5">Produk</th>
                        <th className="py-3.5 px-5">Kategori</th>
                        <th className="py-3.5 px-5">Sumber</th>
                        <th className="py-3.5 px-5">Harga Tampil</th>
                        <th className="py-3.5 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredProducts.map((prod) => {
                        const editable = canModifyProduct(prod);
                        return (
                          <tr key={prod.prod_id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-3">
                                <SafeImage
                                  src={prod.gambar_url}
                                  alt={prod.nama_produk}
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                                  iconSize={16}
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate max-w-[260px]">
                                    {prod.nama_produk}
                                  </div>
                                  <div className="text-[11px] font-mono-tabular text-slate-400">
                                    {prod.prod_id}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-5 font-medium text-slate-600 whitespace-nowrap">
                              {prod.kategori}
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                  prod.owner_role === 'SUPER_ADMIN'
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {prod.owner_role === 'SUPER_ADMIN' ? 'Produk Pusat' : 'Milik Saya'}
                              </span>
                            </td>
                            <td className="py-4 px-5 font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                              {formatHargaRupiah(prod.harga_tampil)}
                            </td>
                            <td className="py-4 px-5 text-right whitespace-nowrap">
                              {editable ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditProduct(prod)}
                                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                                    title="Edit produk"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteProd(prod)}
                                    className="p-2 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 hover:bg-rose-100 transition-colors"
                                    title="Hapus produk"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-400">
                                  Otomatis dari Pusat
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DESIGN EDITOR */}
        {activeTab === 'design' && (
          <DesignEditorPanel
            auth={authCredentials}
            initialDesign={design}
            onDesignSaved={(updated) => {
              setDesign(updated);
              onActiveStoreDesignUpdated(updated);
            }}
            onPreviewStorefront={onPreviewStorefront}
            onNotify={onNotify}
          />
        )}

        {/* TAB 3: MASTER CATEGORIES (SUPER_ADMIN ONLY) */}
        {activeTab === 'categories' && authUser.role === 'SUPER_ADMIN' && (
          <CategoryManagerPanel
            auth={authCredentials}
            categories={categories}
            onRefresh={loadDashboard}
            onNotify={onNotify}
          />
        )}

        {/* TAB 4: RESELLER ACCOUNTS (SUPER_ADMIN ONLY) */}
        {activeTab === 'resellers' && authUser.role === 'SUPER_ADMIN' && (
          <ResellerManagerPanel
            auth={authCredentials}
            resellers={resellers}
            onRefresh={loadDashboard}
            onPreviewStorefront={onPreviewStorefront}
            onNotify={onNotify}
          />
        )}
      </div>

      {/* Add / Edit Product Modal (Spacious 2-Column Form) */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200/80 shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Nama Produk</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Contoh: Template Media Pembelajaran"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Kategori</label>
                  {categories.length > 0 ? (
                    <select
                      required
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                    >
                      <option value="">Pilih Kategori</option>
                      {categories.map((c) => (
                        <option key={c.cat_id} value={c.nama_kategori}>
                          {c.nama_kategori}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      placeholder="Nama kategori"
                      className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Harga Tampil</label>
                  <div className="flex items-stretch h-10 rounded-xl bg-slate-50 border border-slate-200 overflow-hidden focus-within:bg-white focus-within:ring-2 focus-within:ring-[var(--accent-color)]/30">
                    <span className="px-3 flex items-center bg-slate-100 border-r border-slate-200 text-xs font-bold text-slate-600 select-none">
                      Rp
                    </span>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(formatThousandsDots(e.target.value))}
                      placeholder="75.000"
                      className="flex-1 min-w-0 px-3 bg-transparent text-xs font-mono-tabular font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    URL Gambar Produk (https://...)
                  </label>
                  <input
                    type="url"
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={3}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Jelaskan detail produk, format file, atau cara akses..."
                  className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold shadow-sm disabled:opacity-60"
                  style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
                >
                  {isSavingProduct && <Loader2 size={14} className="animate-spin" />}
                  <span>Simpan Produk</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Product Modal */}
      {confirmDeleteProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-slate-200/80 shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Produk?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Produk <strong>{confirmDeleteProd.nama_produk}</strong> akan dihapus permanen dari katalog.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteProd(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSavingProduct}
                onClick={() => handleDeleteProduct(confirmDeleteProd)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {isSavingProduct ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
