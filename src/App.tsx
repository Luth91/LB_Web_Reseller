import React, {useCallback, useEffect, useState} from 'react';
import {Settings} from 'lucide-react';
import type {
  AppView,
  AuthCredentials,
  AuthUser,
  CategoryItem,
  ProductItem,
  StoreDesign,
} from './types/store';
import {
  fetchStorefront,
  getActiveStoreSlugFromUrl,
  getGasApiUrl,
  updateUrlStoreSlug,
} from './services/gasApi';
import {getContrastTextColor, sanitizeHexColor, sanitizeSlug} from './utils/security';
import {TopHeader} from './components/TopHeader';
import {StorefrontView} from './components/StorefrontView';
import {LoginView} from './components/LoginView';
import {DashboardView} from './components/DashboardView';
import {GasConfigModal} from './components/GasConfigModal';
import {ToastContainer, type ToastItem} from './components/ToastContainer';

const DEFAULT_DESIGN: StoreDesign = {
  slug_toko: 'pusat',
  nama_toko: 'Etalase Digital',
  tagline: 'Platform Katalog Produk Digital Multi-Tenant White-Label',
  warna_utama: '#0F172A',
  warna_aksen: '#2563EB',
  logo_url: '',
  background_url: '',
  no_whatsapp: '',
};

export default function App() {
  const [activeSlug, setActiveSlug] = useState<string>(() => getActiveStoreSlugFromUrl());
  const [currentView, setCurrentView] = useState<AppView>('storefront');
  const [design, setDesign] = useState<StoreDesign>(DEFAULT_DESIGN);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasGasUrl, setHasGasUrl] = useState<boolean>(() => Boolean(getGasApiUrl()));

  // Storefront filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // In-memory auth session (never persisted in localStorage/sessionStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authCredentials, setAuthCredentials] = useState<AuthCredentials | null>(null);

  // GAS configuration modal (Super Admin only)
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, {id, type, message}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const loadStorefront = useCallback(async (slugToLoad: string) => {
    const gasUrl = getGasApiUrl();
    setHasGasUrl(Boolean(gasUrl));
    if (!gasUrl) {
      setDesign({...DEFAULT_DESIGN, slug_toko: slugToLoad});
      setCategories([]);
      setProducts([]);
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchStorefront(slugToLoad);
      setDesign(data.design || {...DEFAULT_DESIGN, slug_toko: slugToLoad});
      setCategories(data.categories);
      setProducts(data.products);
      setSelectedCategory('ALL');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat etalase.';
      if (msg === 'GAS_URL_MISSING') {
        setHasGasUrl(false);
      } else {
        setErrorMessage(msg);
      }
      setCategories([]);
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront(activeSlug);
  }, [activeSlug, loadStorefront]);

  // Listen to browser back/forward for ?toko=...
  useEffect(() => {
    const onPopState = () => {
      setActiveSlug(getActiveStoreSlugFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Sync dynamic white-label CSS variables & document title
  const primaryColor = sanitizeHexColor(design.warna_utama, '#0F172A');
  const accentColor = sanitizeHexColor(design.warna_aksen, '#2563EB');
  const primaryContrast = getContrastTextColor(primaryColor);
  const accentContrast = getContrastTextColor(accentColor);

  useEffect(() => {
    if (design.nama_toko) {
      document.title = `${design.nama_toko} — Official Digital Store`;
    }
  }, [design.nama_toko]);

  const handleSwitchSlug = (newSlug: string) => {
    const clean = sanitizeSlug(newSlug) || 'pusat';
    updateUrlStoreSlug(clean);
    setActiveSlug(clean);
    setCurrentView('storefront');
  };

  const handleCopyStoreLink = async () => {
    try {
      const shareUrl = new URL(window.location.href);
      shareUrl.searchParams.set('toko', activeSlug);
      await navigator.clipboard.writeText(shareUrl.toString());
      setCopiedLink(true);
      notify('success', `Link etalase (?toko=${activeSlug}) berhasil disalin!`);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      notify('error', 'Gagal menyalin link etalase.');
    }
  };

  const handleLoginSuccess = (user: AuthUser, credentials: AuthCredentials) => {
    setAuthUser(user);
    setAuthCredentials(credentials);
    setCurrentView('dashboard');
    notify('success', `Selamat datang kembali, ${user.nama}!`);
  };

  const handleLogout = () => {
    setAuthUser(null);
    setAuthCredentials(null);
    setCurrentView('storefront');
    notify('info', 'Anda telah keluar dari sesi pengelola.');
  };

  const rootStyle = {
    '--primary-color': primaryColor,
    '--accent-color': accentColor,
    '--primary-contrast': primaryContrast,
    '--accent-contrast': accentContrast,
  } as React.CSSProperties;

  return (
    <div
      style={rootStyle}
      className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900"
    >
      <TopHeader
        design={design}
        activeSlug={activeSlug}
        currentView={currentView}
        authUser={authUser}
        copiedLink={copiedLink}
        onNavigate={(view) => {
          if (view === 'dashboard' && !authUser) {
            setCurrentView('login');
          } else {
            setCurrentView(view);
          }
        }}
        onCopyStoreLink={handleCopyStoreLink}
        onOpenGasModal={() => setIsGasModalOpen(true)}
        onSwitchSlug={handleSwitchSlug}
      />

      <main className="flex-1 min-w-0">
        {currentView === 'storefront' && (
          <StorefrontView
            design={design}
            categories={categories}
            products={products}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            isLoading={isLoading}
            errorMessage={errorMessage}
            hasGasUrl={hasGasUrl}
            copiedLink={copiedLink}
            onSelectCategory={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onCopyStoreLink={handleCopyStoreLink}
            onRetryLoad={() => loadStorefront(activeSlug)}
          />
        )}

        {currentView === 'login' && (
          <LoginView
            hasGasUrl={hasGasUrl}
            onLoginSuccess={handleLoginSuccess}
            onBackToStorefront={() => setCurrentView('storefront')}
          />
        )}

        {currentView === 'dashboard' && authUser && authCredentials && (
          <DashboardView
            authUser={authUser}
            authCredentials={authCredentials}
            onLogout={handleLogout}
            onPreviewStorefront={handleSwitchSlug}
            onActiveStoreDesignUpdated={(updated) => {
              if (updated.slug_toko.toLowerCase() === activeSlug.toLowerCase()) {
                setDesign(updated);
              }
            }}
            onOpenGasModal={() => setIsGasModalOpen(true)}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/80 backdrop-blur-md px-4 sm:px-6 py-5">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-500">
          <span>
            © {new Date().getFullYear()} {design.nama_toko || 'Etalase Digital'} · Official Digital Store
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setCurrentView(authUser ? 'dashboard' : 'login')}
              className="text-slate-600 hover:text-slate-900 font-semibold transition-colors"
            >
              {authUser ? 'Dashboard' : 'Login'}
            </button>
            {authUser?.role === 'SUPER_ADMIN' && (
              <button
                type="button"
                onClick={() => setIsGasModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-semibold transition-colors"
                title="Konfigurasi Server GAS"
              >
                <Settings size={13} />
                <span>Konfigurasi Server GAS</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      <GasConfigModal
        isOpen={isGasModalOpen}
        activeSlug={activeSlug}
        onClose={() => setIsGasModalOpen(false)}
        onSavedUrl={() => {
          loadStorefront(activeSlug);
          notify('success', 'Konfigurasi server GAS diperbarui.');
        }}
        onSwitchSlug={handleSwitchSlug}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
