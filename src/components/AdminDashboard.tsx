import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  ExternalLink,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  PackagePlus,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AuthSession,
  CrudAction,
  MasterProductRow,
  ResellerDatabase,
  SheetTabName,
  TenantThemeConfig,
  computeBrandPalette,
  formatRupiah,
  generateAccessToken,
  generateNextId,
  safeStr,
  sanitizeExternalUrl,
} from '../types/reseller';
import { ProductIcon } from './ProductIcon';
import { ThemeCustomizer } from './ThemeCustomizer';

export type AdminSection =
  | 'overview'
  | 'master_products'
  | 'tenant_products'
  | 'tenants'
  | 'buyers_crm'
  | 'testimonials'
  | 'theme';

interface AdminDashboardProps {
  db: ResellerDatabase;
  session: AuthSession;
  loading: boolean;
  mutating: boolean;
  useDemoMode: boolean;
  apiUrl: string;
  activeTenantId: string;
  onSelectTenant: (tenantId: string) => void;
  themesMap: Record<string, TenantThemeConfig>;
  activeTheme: TenantThemeConfig;
  onUpdateTheme: (tenantId: string, nextTheme: TenantThemeConfig) => void;
  onRefresh: () => Promise<void>;
  onMutate: (
    sheet: SheetTabName,
    action: CrudAction,
    data: Record<string, unknown>,
    rowIndex?: number
  ) => Promise<boolean>;
  onOpenApiSettings: () => void;
  onOpenStorefront: (tenantSlug?: string) => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
}

type ModalState =
  | { open: false }
  | {
      open: true;
      sheet: SheetTabName;
      mode: 'create' | 'update';
      rowIndex?: number;
      initialData: Record<string, unknown>;
    };

type DeleteConfirmState =
  | { open: false }
  | {
      open: true;
      sheet: SheetTabName;
      label: string;
      data: Record<string, unknown>;
      rowIndex?: number;
    };

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'master_products', label: 'Master Produk', icon: Layers },
  { id: 'tenant_products', label: 'Produk Reseller', icon: PackagePlus },
  { id: 'tenants', label: 'Toko & Tenant', icon: Store },
  { id: 'buyers_crm', label: 'Pembeli (CRM)', icon: Users },
  { id: 'testimonials', label: 'Testimoni', icon: MessageSquareQuote },
  { id: 'theme', label: 'Tema & Warna', icon: Palette },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  db,
  session,
  loading,
  mutating,
  useDemoMode,
  activeTenantId,
  onSelectTenant,
  activeTheme,
  onUpdateTheme,
  onRefresh,
  onMutate,
  onOpenApiSettings,
  onOpenStorefront,
  onOpenChangePassword,
  onLogout,
}) => {
  const isSuperAdmin = session.role === 'super_admin';
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tenantFilter, setTenantFilter] = useState<string>('ALL');
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<DeleteConfirmState>({ open: false });
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const effectiveTenantId = isSuperAdmin
    ? activeTenantId
    : session.tenant_id || activeTenantId;

  const visibleNavItems = useMemo(() => {
    if (isSuperAdmin) return NAV_ITEMS;
    return NAV_ITEMS.filter((item) => item.id !== 'tenants');
  }, [isSuperAdmin]);

  const activeTenant = useMemo(() => {
    return (
      db.Tenants.find((t) => t.tenant_id === effectiveTenantId) ||
      db.Tenants[0] ||
      null
    );
  }, [db.Tenants, effectiveTenantId]);

  const palette = computeBrandPalette(activeTheme.primaryColor);

  const activeMasterCount = useMemo(
    () => db.Master_Products.filter((m) => m.is_active).length,
    [db.Master_Products]
  );

  const openCreateModal = (sheet: SheetTabName) => {
    const today = new Date().toISOString().slice(0, 10);
    const defaultTenantId = activeTenant?.tenant_id || 'T-01';
    let initial: Record<string, unknown> = {};

    if (sheet === 'Tenants') {
      initial = {
        tenant_id: generateNextId(
          'T-',
          db.Tenants.map((t) => t.tenant_id)
        ),
        slug: '',
        email_owner: '',
        pin_akses: '',
        brand_name: '',
        tagline: 'Pusat Aset Digital',
        wa_number: '628123456789',
        status: 'ACTIVE',
        expired_at: '',
      };
    } else if (sheet === 'Master_Products') {
      initial = {
        prod_id: generateNextId(
          'M-',
          db.Master_Products.map((m) => m.prod_id)
        ),
        kategori: 'Media Interaktif',
        nama_produk: '',
        ikon_url: '',
        gdrive_url: '',
        is_active: true,
      };
    } else if (sheet === 'Tenant_Products') {
      initial = {
        custom_id: generateNextId(
          'C-',
          db.Tenant_Products.map((p) => p.custom_id)
        ),
        tenant_id: defaultTenantId,
        kategori: 'Produk Digital',
        nama_produk: '',
        gdrive_url: '',
        harga: '50000',
      };
    } else if (sheet === 'Buyers_CRM') {
      initial = {
        trx_id: generateNextId(
          'TRX-',
          db.Buyers_CRM.map((b) => b.trx_id)
        ),
        tenant_id: defaultTenantId,
        email_pembeli: '',
        prod_id: db.Master_Products[0]?.prod_id || '',
        token_akses: generateAccessToken(),
        created_at: today,
      };
    } else if (sheet === 'Testimonials') {
      initial = {
        testi_id: generateNextId(
          'TS-',
          db.Testimonials.map((t) => t.testi_id)
        ),
        tenant_id: defaultTenantId,
        nama_pembeli: '',
        isi_testimoni: '',
        tanggal: today,
      };
    }

    setFormData(initial);
    setModal({ open: true, sheet, mode: 'create', initialData: initial });
  };

  const openEditModal = (
    sheet: SheetTabName,
    row: Record<string, unknown>,
    rowIndex?: number
  ) => {
    const cleaned = { ...row };
    if (sheet === 'Tenants') {
      cleaned.pin_akses = '';
    }
    setFormData(cleaned);
    setModal({ open: true, sheet, mode: 'update', rowIndex, initialData: row });
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal.open) return;

    const payload = { ...formData };
    // Pastikan slug rapi lowercase tanpa spasi jika tab Tenants
    if (modal.sheet === 'Tenants') {
      payload.slug = safeStr(payload.slug)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-');
    }

    const ok = await onMutate(modal.sheet, modal.mode, payload, modal.rowIndex);
    if (ok) {
      setModal({ open: false });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.open) return;
    const ok = await onMutate(
      deleteConfirm.sheet,
      'delete',
      deleteConfirm.data,
      deleteConfirm.rowIndex
    );
    if (ok) {
      setDeleteConfirm({ open: false });
    }
  };

  const handleToggleMasterActive = async (row: MasterProductRow) => {
    await onMutate(
      'Master_Products',
      'update',
      { ...row, is_active: !row.is_active },
      row._rowIndex
    );
  };

  const handleCopyToken = async (token: string) => {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(token);
      setTimeout(() => setCopiedToken(null), 1800);
    } catch {
      // Abaikan
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMaster = useMemo(() => {
    return db.Master_Products.filter((m) => {
      if (!isSuperAdmin && !m.is_active) return false;
      if (!normalizedQuery) return true;
      return (
        m.nama_produk.toLowerCase().includes(normalizedQuery) ||
        m.kategori.toLowerCase().includes(normalizedQuery) ||
        m.prod_id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [db.Master_Products, normalizedQuery, isSuperAdmin]);

  const filteredTenantProducts = useMemo(() => {
    return db.Tenant_Products.filter((p) => {
      if (!isSuperAdmin && p.tenant_id !== effectiveTenantId) return false;
      if (isSuperAdmin && tenantFilter !== 'ALL' && p.tenant_id !== tenantFilter) return false;
      if (!normalizedQuery) return true;
      return (
        p.nama_produk.toLowerCase().includes(normalizedQuery) ||
        p.kategori.toLowerCase().includes(normalizedQuery) ||
        p.custom_id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [db.Tenant_Products, tenantFilter, normalizedQuery, isSuperAdmin, effectiveTenantId]);

  const filteredTenants = useMemo(() => {
    return db.Tenants.filter((t) => {
      if (!isSuperAdmin && t.tenant_id !== effectiveTenantId) return false;
      if (!normalizedQuery) return true;
      return (
        t.brand_name.toLowerCase().includes(normalizedQuery) ||
        t.slug.toLowerCase().includes(normalizedQuery) ||
        t.email_owner.toLowerCase().includes(normalizedQuery) ||
        t.tenant_id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [db.Tenants, normalizedQuery, isSuperAdmin, effectiveTenantId]);

  const filteredBuyers = useMemo(() => {
    return db.Buyers_CRM.filter((b) => {
      if (!isSuperAdmin && b.tenant_id !== effectiveTenantId) return false;
      if (isSuperAdmin && tenantFilter !== 'ALL' && b.tenant_id !== tenantFilter) return false;
      if (!normalizedQuery) return true;
      return (
        b.email_pembeli.toLowerCase().includes(normalizedQuery) ||
        b.token_akses.toLowerCase().includes(normalizedQuery) ||
        b.prod_id.toLowerCase().includes(normalizedQuery) ||
        b.trx_id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [db.Buyers_CRM, tenantFilter, normalizedQuery, isSuperAdmin, effectiveTenantId]);

  const filteredTestimonials = useMemo(() => {
    return db.Testimonials.filter((t) => {
      if (!isSuperAdmin && t.tenant_id !== effectiveTenantId) return false;
      if (isSuperAdmin && tenantFilter !== 'ALL' && t.tenant_id !== tenantFilter) return false;
      if (!normalizedQuery) return true;
      return (
        t.nama_pembeli.toLowerCase().includes(normalizedQuery) ||
        t.isi_testimoni.toLowerCase().includes(normalizedQuery) ||
        t.testi_id.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [db.Testimonials, tenantFilter, normalizedQuery, isSuperAdmin, effectiveTenantId]);

  const getProductNameById = (prodId: string): string => {
    const master = db.Master_Products.find((m) => m.prod_id === prodId);
    if (master) return master.nama_produk;
    const custom = db.Tenant_Products.find((c) => c.custom_id === prodId);
    if (custom) return custom.nama_produk;
    return prodId || '-';
  };

  const getTenantBrandById = (tenantId: string): string => {
    const found = db.Tenants.find((t) => t.tenant_id === tenantId);
    return found ? found.brand_name : tenantId || '-';
  };

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === section)?.label || 'Ringkasan';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200">
          <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
            LB_Web_Reseller
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigasi Admin">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSearchQuery('');
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                style={
                  active
                    ? { backgroundColor: palette.primary, color: palette.contrastText }
                    : undefined
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Account & Connection Panel */}
        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="pb-2 border-b border-slate-100">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {isSuperAdmin ? 'Super Admin' : `Admin Toko · ${activeTenant?.brand_name || session.tenant_id}`}
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-0.5">
              {session.email} · {useDemoMode ? 'Demo' : 'Live'}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenChangePassword}
            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Ubah Password
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={onOpenApiSettings}
              className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
            >
              <Settings className="w-3.5 h-3.5" />
              Pengaturan API & Code.gs
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="w-full px-3.5 py-2 text-xs font-semibold rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display font-bold text-base text-slate-900">
                LB_Web_Reseller
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Tutup menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSection(item.id);
                      setSearchQuery('');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-colors ${
                      active ? 'text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                    style={
                      active
                        ? { backgroundColor: palette.primary, color: palette.contrastText }
                        : undefined
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenChangePassword();
                }}
                className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-800 flex items-center justify-center gap-2"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Ubah Password
              </button>
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenApiSettings();
                  }}
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 flex items-center justify-center gap-2"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Pengaturan API & Code.gs
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Workspace Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">
                {isSuperAdmin ? 'Super Admin' : 'Admin Toko'}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {currentNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {isSuperAdmin && db.Tenants.length > 0 && (
              <select
                value={activeTenant?.tenant_id || ''}
                onChange={(e) => onSelectTenant(e.target.value)}
                aria-label="Pilih Toko Aktif"
                className="hidden md:block px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 max-w-[180px] truncate"
              >
                {db.Tenants.map((t) => (
                  <option key={t.tenant_id} value={t.tenant_id}>
                    {t.brand_name} ({t.slug})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Muat ulang data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sinkron</span>
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={onOpenApiSettings}
                className="lg:hidden px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                <span>API</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenStorefront(activeTenant?.slug)}
              className="px-4 py-2 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              style={{
                backgroundColor: palette.primary,
                color: palette.contrastText,
              }}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Buka Etalase</span>
            </button>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="h-24 bg-white border border-slate-200 rounded-2xl animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            </div>
          ) : section === 'overview' ? (
            <div className="space-y-6">
              {/* Top Metrics Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {isSuperAdmin ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <div className="text-xs font-medium text-slate-500">Toko Reseller</div>
                    <div className="text-2xl font-bold font-display text-slate-900 mt-1 tabular-nums">
                      {db.Tenants.length}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {db.Tenants.filter((t) => safeStr(t.status).toUpperCase() === 'ACTIVE').length} aktif
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5">
                    <div className="text-xs font-medium text-slate-500">Status Toko</div>
                    <div className="text-2xl font-bold font-display text-slate-900 mt-1">
                      {activeTenant?.status || 'ACTIVE'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 font-mono">
                      /{activeTenant?.slug || '-'}
                    </div>
                  </div>
                )}

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-500">Produk Master</div>
                  <div className="text-2xl font-bold font-display text-slate-900 mt-1 tabular-nums">
                    {isSuperAdmin ? db.Master_Products.length : activeMasterCount}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {activeMasterCount} tampil di etalase
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-500">Produk Custom</div>
                  <div className="text-2xl font-bold font-display text-slate-900 mt-1 tabular-nums">
                    {filteredTenantProducts.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Produk buatan toko sendiri
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-medium text-slate-500">Pembeli & Testimoni</div>
                  <div className="text-2xl font-bold font-display text-slate-900 mt-1 tabular-nums">
                    {filteredBuyers.length}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {filteredTestimonials.length} ulasan pelanggan
                  </div>
                </div>
              </div>

              {/* Active Brand Summary + Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-slate-500">
                        Etalase White-Label Aktif · {activeTenant?.tenant_id || '-'}
                      </div>
                      <h2 className="text-xl font-bold font-display text-slate-900 mt-1">
                        {activeTenant?.brand_name || 'Belum Ada Toko'}
                      </h2>
                      <p className="text-sm text-slate-600 mt-1">
                        {activeTenant?.tagline || 'Atur nama brand dan tagline toko reseller Anda.'}
                      </p>
                    </div>
                    {activeTenant && (
                      <button
                        type="button"
                        onClick={() => openEditModal('Tenants', activeTenant as unknown as Record<string, unknown>, activeTenant._rowIndex)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Ubah Brand
                      </button>
                    )}
                  </div>

                  {activeTenant && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
                      <div>
                        <div className="text-slate-400">Slug Toko</div>
                        <div className="font-mono font-semibold text-slate-800 mt-0.5">
                          ?store={activeTenant.slug}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">WhatsApp Order</div>
                        <div className="font-mono font-semibold text-slate-800 mt-0.5 tabular-nums">
                          {safeStr(activeTenant.wa_number) || '-'}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-400">Warna Tema</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: palette.primary }}
                          />
                          <span className="font-mono font-semibold text-slate-800">
                            {activeTheme.primaryColor}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenStorefront(activeTenant?.slug)}
                      className="px-4 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                      style={{
                        backgroundColor: palette.primary,
                        color: palette.contrastText,
                      }}
                    >
                      <Store className="w-3.5 h-3.5" />
                      Buka Etalase Toko
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('tenant_products')}
                      className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      Tambah Produk Sendiri
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('theme')}
                      className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                    >
                      <Palette className="w-3.5 h-3.5" />
                      Kustomisasi Warna
                    </button>
                    <button
                      type="button"
                      onClick={onOpenChangePassword}
                      className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Ubah Password
                    </button>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSection('tenants');
                          openCreateModal('Tenants');
                        }}
                        className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Buat Login Admin Toko
                      </button>
                    )}
                  </div>
                </div>

                {/* Master Catalog Preview */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 font-display">
                      Produk Katalog Master Terbaru
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSection('master_products')}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Kelola Semua
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {db.Master_Products.slice(0, 4).map((item) => (
                      <div key={item.prod_id} className="py-3 flex items-center gap-3">
                        <ProductIcon
                          src={item.ikon_url}
                          alt={item.nama_produk}
                          accentColor={palette.primary}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {item.nama_produk}
                          </div>
                          <div className="text-xs text-slate-500">
                            {item.kategori} · {item.prod_id} · {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </div>
                        </div>
                      </div>
                    ))}
                    {db.Master_Products.length === 0 && (
                      <div className="py-6 text-center text-xs text-slate-500">
                        Belum ada produk master.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : section === 'theme' ? (
            <ThemeCustomizer
              tenants={isSuperAdmin ? db.Tenants : activeTenant ? [activeTenant] : []}
              selectedTenant={activeTenant}
              onSelectTenant={onSelectTenant}
              theme={activeTheme}
              onUpdateTheme={onUpdateTheme}
              onOpenStorefront={() => onOpenStorefront(activeTenant?.slug)}
            />
          ) : (
            /* CRUD Table Sections */
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari data..."
                      className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:bg-white"
                    />
                  </div>

                  {isSuperAdmin &&
                    (section === 'tenant_products' ||
                      section === 'buyers_crm' ||
                      section === 'testimonials') &&
                    db.Tenants.length > 0 && (
                      <select
                        value={tenantFilter}
                        onChange={(e) => setTenantFilter(e.target.value)}
                        aria-label="Filter berdasarkan Tenant"
                        className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                      >
                        <option value="ALL">Semua Tenant</option>
                        {db.Tenants.map((t) => (
                          <option key={t.tenant_id} value={t.tenant_id}>
                            {t.brand_name} ({t.tenant_id})
                          </option>
                        ))}
                      </select>
                    )}
                </div>

                {(isSuperAdmin || section !== 'master_products') && (
                  <button
                    type="button"
                    disabled={mutating}
                    onClick={() => {
                      const sheetMap: Record<
                        Exclude<AdminSection, 'overview' | 'theme'>,
                        SheetTabName
                      > = {
                        master_products: 'Master_Products',
                        tenant_products: 'Tenant_Products',
                        tenants: 'Tenants',
                        buyers_crm: 'Buyers_CRM',
                        testimonials: 'Testimonials',
                      };
                      openCreateModal(
                        sheetMap[section as Exclude<AdminSection, 'overview' | 'theme'>]
                      );
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: palette.primary,
                      color: palette.contrastText,
                    }}
                  >
                    <Plus className="w-4 h-4" />
                    {section === 'tenants' ? 'Buat Login Toko' : 'Tambah Data'}
                  </button>
                )}
              </div>

              {/* Table Card */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                {section === 'master_products' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">ID</th>
                          <th className="py-3 px-4">Produk</th>
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4">Tautan Aset</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredMaster.map((row) => {
                          const link = sanitizeExternalUrl(row.gdrive_url);
                          return (
                            <tr key={row.prod_id + '_' + row._rowIndex} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                                {row.prod_id}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <ProductIcon
                                    src={row.ikon_url}
                                    alt={row.nama_produk}
                                    sizeClass="w-9 h-9"
                                    accentColor={palette.primary}
                                  />
                                  <span className="font-semibold text-slate-900">
                                    {row.nama_produk}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-slate-600">{row.kategori}</td>
                              <td className="py-3 px-4">
                                {link ? (
                                  <a
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-medium text-slate-700 hover:underline inline-flex items-center gap-1"
                                  >
                                    Buka URL <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                {isSuperAdmin ? (
                                  <button
                                    type="button"
                                    disabled={mutating}
                                    onClick={() => handleToggleMasterActive(row)}
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-colors ${
                                      row.is_active
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                        : 'border-slate-200 bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {row.is_active ? 'Aktif' : 'Nonaktif'}
                                  </button>
                                ) : (
                                  <span className="text-xs font-semibold text-emerald-700">
                                    {row.is_active ? 'Tersedia' : 'Nonaktif'}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {isSuperAdmin ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openEditModal(
                                          'Master_Products',
                                          row as unknown as Record<string, unknown>,
                                          row._rowIndex
                                        )
                                      }
                                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                      aria-label={`Edit ${row.nama_produk}`}
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteConfirm({
                                          open: true,
                                          sheet: 'Master_Products',
                                          label: row.nama_produk || row.prod_id,
                                          data: row as unknown as Record<string, unknown>,
                                          rowIndex: row._rowIndex,
                                        })
                                      }
                                      className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                      aria-label={`Hapus ${row.nama_produk}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-slate-400">Katalog Pusat</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {filteredMaster.length === 0 && (
                      <EmptyTableState
                        message="Belum ada produk di tab Master_Products."
                        onAdd={() => openCreateModal('Master_Products')}
                      />
                    )}
                  </div>
                )}

                {section === 'tenant_products' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">ID Custom</th>
                          <th className="py-3 px-4">Toko Tenant</th>
                          <th className="py-3 px-4">Nama Produk</th>
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4 text-right">Harga</th>
                          <th className="py-3 px-4">Link Produk</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredTenantProducts.map((row) => {
                          const link = sanitizeExternalUrl(row.gdrive_url);
                          return (
                            <tr key={row.custom_id + '_' + row._rowIndex} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                                {row.custom_id}
                              </td>
                              <td className="py-3 px-4 text-xs font-medium text-slate-700">
                                {getTenantBrandById(row.tenant_id)} ·{' '}
                                <span className="font-mono text-slate-400">{row.tenant_id}</span>
                              </td>
                              <td className="py-3 px-4 font-semibold text-slate-900">
                                {row.nama_produk}
                              </td>
                              <td className="py-3 px-4 text-slate-600">{row.kategori}</td>
                              <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                                {formatRupiah(row.harga)}
                              </td>
                              <td className="py-3 px-4">
                                {link ? (
                                  <a
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs font-medium text-slate-700 hover:underline inline-flex items-center gap-1"
                                  >
                                    Buka URL <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openEditModal(
                                        'Tenant_Products',
                                        row as unknown as Record<string, unknown>,
                                        row._rowIndex
                                      )
                                    }
                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                    aria-label={`Edit ${row.nama_produk}`}
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirm({
                                        open: true,
                                        sheet: 'Tenant_Products',
                                        label: row.nama_produk || row.custom_id,
                                        data: row as unknown as Record<string, unknown>,
                                        rowIndex: row._rowIndex,
                                      })
                                    }
                                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                    aria-label={`Hapus ${row.nama_produk}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {filteredTenantProducts.length === 0 && (
                      <EmptyTableState
                        message="Belum ada produk custom reseller. Tambahkan produk digital Anda sendiri untuk dijual di etalase."
                        onAdd={() => openCreateModal('Tenant_Products')}
                      />
                    )}
                  </div>
                )}

                {section === 'tenants' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">ID</th>
                          <th className="py-3 px-4">Brand / Toko</th>
                          <th className="py-3 px-4">Slug</th>
                          <th className="py-3 px-4">Owner & WhatsApp</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredTenants.map((row) => (
                          <tr key={row.tenant_id + '_' + row._rowIndex} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                              {row.tenant_id}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{row.brand_name}</div>
                              <div className="text-xs text-slate-500">{row.tagline || '-'}</div>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700">
                              /{row.slug}
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="text-slate-800">{row.email_owner || '-'}</div>
                              <div className="text-slate-500 font-mono tabular-nums mt-0.5">
                                WA: {safeStr(row.wa_number) || '-'} · Akses: Terenkripsi
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-xs font-semibold ${
                                  safeStr(row.status).toUpperCase() === 'ACTIVE'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                                }`}
                              >
                                {row.status || 'ACTIVE'}
                              </span>
                              {row.expired_at && (
                                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                  Exp: {row.expired_at}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onSelectTenant(row.tenant_id);
                                    onOpenStorefront(row.slug);
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 mr-1"
                                >
                                  Etalase
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEditModal(
                                      'Tenants',
                                      row as unknown as Record<string, unknown>,
                                      row._rowIndex
                                    )
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  aria-label={`Edit ${row.brand_name}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      open: true,
                                      sheet: 'Tenants',
                                      label: row.brand_name || row.tenant_id,
                                      data: row as unknown as Record<string, unknown>,
                                      rowIndex: row._rowIndex,
                                    })
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  aria-label={`Hapus ${row.brand_name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredTenants.length === 0 && (
                      <EmptyTableState
                        message="Belum ada data toko reseller di tab Tenants."
                        onAdd={() => openCreateModal('Tenants')}
                      />
                    )}
                  </div>
                )}

                {section === 'buyers_crm' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">TRX ID</th>
                          <th className="py-3 px-4">Pembeli & Toko</th>
                          <th className="py-3 px-4">Produk</th>
                          <th className="py-3 px-4">Token Akses</th>
                          <th className="py-3 px-4">Tanggal</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredBuyers.map((row) => (
                          <tr key={row.trx_id + '_' + row._rowIndex} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                              {row.trx_id}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">
                                {row.email_pembeli}
                              </div>
                              <div className="text-xs text-slate-500">
                                {getTenantBrandById(row.tenant_id)} · {row.tenant_id}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-medium text-slate-800">
                                {getProductNameById(row.prod_id)}
                              </div>
                              <div className="font-mono text-slate-400">{row.prod_id}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                                <span>{row.token_akses}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyToken(row.token_akses)}
                                  className="text-slate-500 hover:text-slate-900"
                                  aria-label="Salin token akses"
                                >
                                  {copiedToken === row.token_akses ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {row.created_at || '-'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEditModal(
                                      'Buyers_CRM',
                                      row as unknown as Record<string, unknown>,
                                      row._rowIndex
                                    )
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  aria-label={`Edit transaksi ${row.trx_id}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      open: true,
                                      sheet: 'Buyers_CRM',
                                      label: `${row.trx_id} (${row.email_pembeli})`,
                                      data: row as unknown as Record<string, unknown>,
                                      rowIndex: row._rowIndex,
                                    })
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  aria-label={`Hapus transaksi ${row.trx_id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredBuyers.length === 0 && (
                      <EmptyTableState
                        message="Belum ada data pembeli di tab Buyers_CRM."
                        onAdd={() => openCreateModal('Buyers_CRM')}
                      />
                    )}
                  </div>
                )}

                {section === 'testimonials' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">ID</th>
                          <th className="py-3 px-4">Pembeli & Toko</th>
                          <th className="py-3 px-4">Isi Testimoni</th>
                          <th className="py-3 px-4">Tanggal</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {filteredTestimonials.map((row) => (
                          <tr key={row.testi_id + '_' + row._rowIndex} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                              {row.testi_id}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{row.nama_pembeli}</div>
                              <div className="text-xs text-slate-500">
                                {getTenantBrandById(row.tenant_id)} · {row.tenant_id}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-slate-700 max-w-md">
                              <p className="line-clamp-2 text-xs leading-relaxed">
                                {row.isi_testimoni}
                              </p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                              {row.tanggal || '-'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEditModal(
                                      'Testimonials',
                                      row as unknown as Record<string, unknown>,
                                      row._rowIndex
                                    )
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                  aria-label={`Edit testimoni ${row.nama_pembeli}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteConfirm({
                                      open: true,
                                      sheet: 'Testimonials',
                                      label: row.nama_pembeli || row.testi_id,
                                      data: row as unknown as Record<string, unknown>,
                                      rowIndex: row._rowIndex,
                                    })
                                  }
                                  className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  aria-label={`Hapus testimoni ${row.nama_pembeli}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {filteredTestimonials.length === 0 && (
                      <EmptyTableState
                        message="Belum ada testimoni pelanggan di tab Testimonials."
                        onAdd={() => openCreateModal('Testimonials')}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create / Edit Modal */}
      {modal.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <h2 className="text-base font-bold font-display text-slate-900">
                {modal.mode === 'create' ? 'Tambah Data Baru' : 'Edit Data'} —{' '}
                <span className="font-mono text-sm">{modal.sheet}</span>
              </h2>
              <button
                type="button"
                onClick={() => setModal({ open: false })}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70"
                aria-label="Tutup form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-6 space-y-4 overflow-y-auto">
              {modal.sheet === 'Tenants' && (
                <>
                  {isSuperAdmin && (
                    <div className="grid grid-cols-2 gap-3">
                      <FieldInput
                        label="tenant_id"
                        value={safeStr(formData.tenant_id)}
                        onChange={(v) => setFormData({ ...formData, tenant_id: v })}
                        required
                      />
                      <FieldInput
                        label="slug (URL toko)"
                        value={safeStr(formData.slug)}
                        onChange={(v) => setFormData({ ...formData, slug: v })}
                        placeholder="contoh: tokoku"
                        required
                      />
                    </div>
                  )}
                  <FieldInput
                    label="brand_name"
                    value={safeStr(formData.brand_name)}
                    onChange={(v) => setFormData({ ...formData, brand_name: v })}
                    placeholder="Nama Brand / Toko White-Label"
                    required
                  />
                  <FieldInput
                    label="tagline"
                    value={safeStr(formData.tagline)}
                    onChange={(v) => setFormData({ ...formData, tagline: v })}
                    placeholder="Slogan toko digital"
                  />
                  {isSuperAdmin ? (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <FieldInput
                          label="email_owner (Login Admin Toko)"
                          type="email"
                          value={safeStr(formData.email_owner)}
                          onChange={(v) => setFormData({ ...formData, email_owner: v })}
                          required
                        />
                        <FieldInput
                          label={
                            modal.mode === 'create'
                              ? 'Password / PIN Awal'
                              : 'Reset Password / PIN (Opsional)'
                          }
                          type="password"
                          value={safeStr(formData.pin_akses)}
                          onChange={(v) => setFormData({ ...formData, pin_akses: v })}
                          placeholder={
                            modal.mode === 'create'
                              ? 'Min. 4 karakter'
                              : 'Kosongkan jika tetap'
                          }
                          required={modal.mode === 'create'}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <FieldInput
                          label="wa_number"
                          value={safeStr(formData.wa_number)}
                          onChange={(v) => setFormData({ ...formData, wa_number: v })}
                          placeholder="62812..."
                        />
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            status
                          </label>
                          <select
                            value={safeStr(formData.status, 'ACTIVE')}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                          >
                            <option value="ACTIVE">ACTIVE</option>
                            <option value="INACTIVE">INACTIVE</option>
                            <option value="TRIAL">TRIAL</option>
                          </select>
                        </div>
                        <FieldInput
                          label="expired_at"
                          type="date"
                          value={safeStr(formData.expired_at)}
                          onChange={(v) => setFormData({ ...formData, expired_at: v })}
                        />
                      </div>
                    </>
                  ) : (
                    <FieldInput
                      label="wa_number"
                      value={safeStr(formData.wa_number)}
                      onChange={(v) => setFormData({ ...formData, wa_number: v })}
                      placeholder="62812..."
                    />
                  )}
                </>
              )}

              {modal.sheet === 'Master_Products' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="prod_id"
                      value={safeStr(formData.prod_id)}
                      onChange={(v) => setFormData({ ...formData, prod_id: v })}
                      required
                    />
                    <FieldInput
                      label="kategori"
                      value={safeStr(formData.kategori)}
                      onChange={(v) => setFormData({ ...formData, kategori: v })}
                      required
                    />
                  </div>
                  <FieldInput
                    label="nama_produk"
                    value={safeStr(formData.nama_produk)}
                    onChange={(v) => setFormData({ ...formData, nama_produk: v })}
                    required
                  />
                  <FieldInput
                    label="ikon_url"
                    type="url"
                    value={safeStr(formData.ikon_url)}
                    onChange={(v) => setFormData({ ...formData, ikon_url: v })}
                    placeholder="https://..."
                  />
                  <FieldInput
                    label="gdrive_url"
                    type="url"
                    value={safeStr(formData.gdrive_url)}
                    onChange={(v) => setFormData({ ...formData, gdrive_url: v })}
                    placeholder="https://drive.google.com/..."
                    required
                  />
                  <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.is_active)}
                      onChange={(e) =>
                        setFormData({ ...formData, is_active: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-slate-300"
                    />
                    <span>is_active (Tampilkan di etalase reseller)</span>
                  </label>
                </>
              )}

              {modal.sheet === 'Tenant_Products' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="custom_id"
                      value={safeStr(formData.custom_id)}
                      onChange={(v) => setFormData({ ...formData, custom_id: v })}
                      required
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        tenant_id
                      </label>
                      <select
                        value={safeStr(formData.tenant_id)}
                        onChange={(e) =>
                          setFormData({ ...formData, tenant_id: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                      >
                        {(isSuperAdmin
                          ? db.Tenants
                          : activeTenant
                            ? [activeTenant]
                            : []
                        ).map((t) => (
                          <option key={t.tenant_id} value={t.tenant_id}>
                            {t.brand_name} ({t.tenant_id})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="kategori"
                      value={safeStr(formData.kategori)}
                      onChange={(v) => setFormData({ ...formData, kategori: v })}
                      required
                    />
                    <FieldInput
                      label="harga (IDR)"
                      value={safeStr(formData.harga)}
                      onChange={(v) => setFormData({ ...formData, harga: v })}
                      placeholder="49000"
                      required
                    />
                  </div>
                  <FieldInput
                    label="nama_produk"
                    value={safeStr(formData.nama_produk)}
                    onChange={(v) => setFormData({ ...formData, nama_produk: v })}
                    required
                  />
                  <FieldInput
                    label="gdrive_url"
                    type="url"
                    value={safeStr(formData.gdrive_url)}
                    onChange={(v) => setFormData({ ...formData, gdrive_url: v })}
                    placeholder="https://drive.google.com/..."
                    required
                  />
                </>
              )}

              {modal.sheet === 'Buyers_CRM' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="trx_id"
                      value={safeStr(formData.trx_id)}
                      onChange={(v) => setFormData({ ...formData, trx_id: v })}
                      required
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        tenant_id
                      </label>
                      <select
                        value={safeStr(formData.tenant_id)}
                        onChange={(e) =>
                          setFormData({ ...formData, tenant_id: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                      >
                        {(isSuperAdmin
                          ? db.Tenants
                          : activeTenant
                            ? [activeTenant]
                            : []
                        ).map((t) => (
                          <option key={t.tenant_id} value={t.tenant_id}>
                            {t.brand_name} ({t.tenant_id})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <FieldInput
                    label="email_pembeli"
                    type="email"
                    value={safeStr(formData.email_pembeli)}
                    onChange={(v) => setFormData({ ...formData, email_pembeli: v })}
                    required
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        prod_id
                      </label>
                      <select
                        value={safeStr(formData.prod_id)}
                        onChange={(e) =>
                          setFormData({ ...formData, prod_id: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                      >
                        <option value="">-- Pilih Produk --</option>
                        {db.Master_Products.filter((m) => isSuperAdmin || m.is_active).map((m) => (
                          <option key={m.prod_id} value={m.prod_id}>
                            {m.prod_id} — {m.nama_produk}
                          </option>
                        ))}
                        {db.Tenant_Products.filter(
                          (c) => isSuperAdmin || c.tenant_id === effectiveTenantId
                        ).map((c) => (
                          <option key={c.custom_id} value={c.custom_id}>
                            {c.custom_id} — {c.nama_produk}
                          </option>
                        ))}
                      </select>
                    </div>
                    <FieldInput
                      label="created_at"
                      type="date"
                      value={safeStr(formData.created_at)}
                      onChange={(v) => setFormData({ ...formData, created_at: v })}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-700">
                        token_akses
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            token_akses: generateAccessToken(),
                          })
                        }
                        className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Buat Token Acak
                      </button>
                    </div>
                    <input
                      type="text"
                      value={safeStr(formData.token_akses)}
                      onChange={(e) =>
                        setFormData({ ...formData, token_akses: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl"
                    />
                  </div>
                </>
              )}

              {modal.sheet === 'Testimonials' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="testi_id"
                      value={safeStr(formData.testi_id)}
                      onChange={(v) => setFormData({ ...formData, testi_id: v })}
                      required
                    />
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        tenant_id
                      </label>
                      <select
                        value={safeStr(formData.tenant_id)}
                        onChange={(e) =>
                          setFormData({ ...formData, tenant_id: e.target.value })
                        }
                        required
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl"
                      >
                        {(isSuperAdmin
                          ? db.Tenants
                          : activeTenant
                            ? [activeTenant]
                            : []
                        ).map((t) => (
                          <option key={t.tenant_id} value={t.tenant_id}>
                            {t.brand_name} ({t.tenant_id})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldInput
                      label="nama_pembeli"
                      value={safeStr(formData.nama_pembeli)}
                      onChange={(v) => setFormData({ ...formData, nama_pembeli: v })}
                      required
                    />
                    <FieldInput
                      label="tanggal"
                      type="date"
                      value={safeStr(formData.tanggal)}
                      onChange={(v) => setFormData({ ...formData, tanggal: v })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      isi_testimoni
                    </label>
                    <textarea
                      rows={3}
                      value={safeStr(formData.isi_testimoni)}
                      onChange={(e) =>
                        setFormData({ ...formData, isi_testimoni: e.target.value })
                      }
                      required
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                    />
                  </div>
                </>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModal({ open: false })}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={mutating}
                  className="px-5 py-2 text-xs font-semibold rounded-xl disabled:opacity-60 transition-colors"
                  style={{
                    backgroundColor: palette.primary,
                    color: palette.contrastText,
                  }}
                >
                  {mutating ? 'Menyimpan...' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold font-display text-slate-900">
              Konfirmasi Penghapusan
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-slate-900">{deleteConfirm.label}</span> dari
              tab <span className="font-mono text-xs">{deleteConfirm.sheet}</span>?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm({ open: false })}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {mutating ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface FieldInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}

const FieldInput: React.FC<FieldInputProps> = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1 font-mono">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
    />
  </div>
);

const EmptyTableState: React.FC<{ message: string; onAdd: () => void }> = ({
  message,
  onAdd,
}) => (
  <div className="py-12 px-6 text-center space-y-3">
    <p className="text-sm text-slate-500 max-w-md mx-auto">{message}</p>
    <button
      type="button"
      onClick={onAdd}
      className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center gap-1.5"
    >
      <Plus className="w-3.5 h-3.5" />
      Tambah Baris Pertama
    </button>
  </div>
);
