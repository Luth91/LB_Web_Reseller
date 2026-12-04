import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { LoginView } from './components/LoginView';
import { StorefrontView } from './components/StorefrontView';
import { checkAuthStatus } from './services/authService';
import {
  fetchAllDataFromSheets,
  getTenantTheme,
  loadAllTenantThemes,
  loadApiSettings,
  loadDemoDatabase,
  mutateSheetRow,
  resetDemoDatabase,
  saveApiSettings,
  saveTenantTheme,
} from './services/sheetsApi';
import {
  AuthSession,
  CrudAction,
  ResellerDatabase,
  SheetTabName,
  TenantThemeConfig,
} from './types/reseller';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Terjadi kesalahan antarmuka.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h1 className="text-lg font-bold font-display text-slate-900">
              Terjadi Gangguan Tampilan
            </h1>
            <p className="text-sm text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function detectInitialStoreSlug(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const queryStore = params.get('store');
    if (queryStore && queryStore.trim()) {
      return queryStore.trim().toLowerCase();
    }
    const hash = window.location.hash;
    const match = hash.match(/^#\/store\/([^/?]+)/i);
    if (match && match[1]) {
      return decodeURIComponent(match[1]).toLowerCase();
    }
  } catch {
    // Abaikan
  }
  return null;
}

function ResellerAppInner() {
  const initialApi = useMemo(() => loadApiSettings(), []);
  const initialSlug = useMemo(() => detectInitialStoreSlug(), []);

  const [apiUrl, setApiUrl] = useState<string>(initialApi.apiUrl);
  const [useDemoMode, setUseDemoMode] = useState<boolean>(initialApi.useDemoMode);
  const [db, setDb] = useState<ResellerDatabase>(() => loadDemoDatabase());
  const [themesMap, setThemesMap] = useState<Record<string, TenantThemeConfig>>(() =>
    loadAllTenantThemes()
  );

  // Sesi autentikasi disimpan ketat hanya di memori React (tidak di localStorage/sessionStorage)
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [superAdminConfigured, setSuperAdminConfigured] = useState<boolean>(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<'admin' | 'storefront'>(() =>
    initialSlug ? 'storefront' : 'admin'
  );
  const [activeTenantId, setActiveTenantId] = useState<string>(() => {
    const initialDb = loadDemoDatabase();
    if (initialSlug) {
      const matched = initialDb.Tenants.find(
        (t) => t.slug.toLowerCase() === initialSlug
      );
      if (matched) return matched.tenant_id;
    }
    return initialDb.Tenants[0]?.tenant_id || 'T-01';
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [mutating, setMutating] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 4000);
  }, []);

  const refreshAuthStatus = useCallback(
    async (targetUrl: string, demoActive: boolean) => {
      const status = await checkAuthStatus(targetUrl, demoActive);
      setSuperAdminConfigured(status.superAdminConfigured);
    },
    []
  );

  const loadData = useCallback(
    async (targetUrl: string, demoActive: boolean) => {
      await refreshAuthStatus(targetUrl, demoActive);

      if (demoActive || !targetUrl.trim()) {
        setDb(loadDemoDatabase());
        return;
      }

      setLoading(true);
      try {
        const liveData = await fetchAllDataFromSheets(targetUrl);
        setDb(liveData);
        if (initialSlug) {
          const matched = liveData.Tenants.find(
            (t) => t.slug.toLowerCase() === initialSlug
          );
          if (matched) setActiveTenantId(matched.tenant_id);
        } else if (
          liveData.Tenants.length > 0 &&
          !liveData.Tenants.some((t) => t.tenant_id === activeTenantId)
        ) {
          setActiveTenantId(liveData.Tenants[0].tenant_id);
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error
            ? err.message
            : 'Gagal mengambil data dari Google Sheets.'
        );
      } finally {
        setLoading(false);
      }
    },
    [activeTenantId, initialSlug, refreshAuthStatus, showToast]
  );

  useEffect(() => {
    void loadData(apiUrl, useDemoMode);
  }, [apiUrl, useDemoMode, loadData]);

  const activeTenant = useMemo(() => {
    const targetId =
      authSession?.role === 'tenant_admin' && authSession.tenant_id
        ? authSession.tenant_id
        : activeTenantId;
    return (
      db.Tenants.find((t) => t.tenant_id === targetId) ||
      db.Tenants[0] ||
      null
    );
  }, [db.Tenants, activeTenantId, authSession]);

  const activeTheme = useMemo(() => {
    return getTenantTheme(themesMap, activeTenant?.tenant_id || 'T-01');
  }, [themesMap, activeTenant]);

  const handleSaveApiSettings = async (nextUrl: string, nextDemoMode: boolean) => {
    saveApiSettings(nextUrl, nextDemoMode);
    setApiUrl(nextUrl);
    setUseDemoMode(nextDemoMode);
    setAuthSession(null);
    await loadData(nextUrl, nextDemoMode);
    showToast(
      'success',
      nextDemoMode
        ? 'Mode Demo Lokal diaktifkan.'
        : 'Terhubung ke Google Sheets Apps Script.'
    );
  };

  const handleResetDemo = () => {
    const fresh = resetDemoDatabase();
    setDb(fresh);
    setActiveTenantId(fresh.Tenants[0]?.tenant_id || 'T-01');
    setAuthSession(null);
    showToast('success', 'Data Demo Lokal dikembalikan ke kondisi awal.');
  };

  const handleUpdateTheme = (tenantId: string, nextTheme: TenantThemeConfig) => {
    const updatedMap = saveTenantTheme(tenantId, nextTheme);
    setThemesMap(updatedMap);
  };

  const handleMutate = async (
    sheet: SheetTabName,
    action: CrudAction,
    data: Record<string, unknown>,
    rowIndex?: number
  ): Promise<boolean> => {
    setMutating(true);
    const result = await mutateSheetRow({
      apiUrl,
      useDemoMode,
      sheet,
      action,
      data,
      rowIndex,
      currentDemoDb: db,
      session: authSession,
    });
    setMutating(false);

    if (!result.ok) {
      showToast('error', result.error || 'Gagal menyimpan perubahan.');
      return false;
    }

    if (result.updatedDemoDb) {
      setDb(result.updatedDemoDb);
    } else {
      await loadData(apiUrl, useDemoMode);
    }

    const actionLabels: Record<CrudAction, string> = {
      create: 'ditambahkan',
      update: 'diperbarui',
      delete: 'dihapus',
    };
    showToast('success', `Data pada ${sheet} berhasil ${actionLabels[action]}.`);
    return true;
  };

  const handleOpenStorefront = (tenantSlug?: string) => {
    if (tenantSlug) {
      const matched = db.Tenants.find((t) => t.slug === tenantSlug);
      if (matched) setActiveTenantId(matched.tenant_id);
    }
    setViewMode('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (session: AuthSession) => {
    setAuthSession(session);
    if (session.role === 'tenant_admin' && session.tenant_id) {
      setActiveTenantId(session.tenant_id);
    }
    setViewMode('admin');
    showToast(
      'success',
      session.role === 'super_admin'
        ? 'Berhasil masuk sebagai Super Admin.'
        : `Berhasil masuk ke toko ${session.brand_name || session.tenant_id}.`
    );
  };

  const handleLogout = () => {
    setAuthSession(null);
    showToast('success', 'Anda telah keluar dari panel pengelola.');
  };

  return (
    <>
      {viewMode === 'storefront' ? (
        <StorefrontView
          db={db}
          activeTenant={activeTenant}
          theme={activeTheme}
          onSwitchToAdmin={() => setViewMode('admin')}
          onSelectTenantSlug={(slug) => {
            const found = db.Tenants.find((t) => t.slug === slug);
            if (found) setActiveTenantId(found.tenant_id);
          }}
        />
      ) : !authSession ? (
        <LoginView
          apiUrl={apiUrl}
          useDemoMode={useDemoMode}
          superAdminConfigured={superAdminConfigured}
          demoDb={db}
          onLoginSuccess={handleLoginSuccess}
          onSuperAdminClaimed={() => setSuperAdminConfigured(true)}
          onOpenStorefront={() => handleOpenStorefront(activeTenant?.slug)}
          onOpenApiSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <AdminDashboard
          db={db}
          session={authSession}
          loading={loading}
          mutating={mutating}
          useDemoMode={useDemoMode}
          apiUrl={apiUrl}
          activeTenantId={activeTenant?.tenant_id || ''}
          onSelectTenant={setActiveTenantId}
          themesMap={themesMap}
          activeTheme={activeTheme}
          onUpdateTheme={handleUpdateTheme}
          onRefresh={() => loadData(apiUrl, useDemoMode)}
          onMutate={handleMutate}
          onOpenApiSettings={() => setSettingsOpen(true)}
          onOpenStorefront={handleOpenStorefront}
          onOpenChangePassword={() => setChangePasswordOpen(true)}
          onLogout={handleLogout}
        />
      )}

      <ApiSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiUrl={apiUrl}
        useDemoMode={useDemoMode}
        onSaveSettings={handleSaveApiSettings}
        onResetDemo={handleResetDemo}
      />

      {authSession && (
        <ChangePasswordModal
          isOpen={changePasswordOpen}
          onClose={() => setChangePasswordOpen(false)}
          session={authSession}
          apiUrl={apiUrl}
          useDemoMode={useDemoMode}
          demoDb={db}
          onSuccess={(updatedDemoDb) => {
            if (updatedDemoDb) {
              setDb(updatedDemoDb);
            }
            showToast('success', 'Password berhasil diperbarui.');
          }}
        />
      )}

      {/* Non-blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-lg flex items-center gap-3 text-xs font-semibold transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-950 text-emerald-50 border-emerald-800'
              : 'bg-rose-950 text-rose-50 border-rose-800'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-70 hover:opacity-100"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ResellerAppInner />
    </AppErrorBoundary>
  );
}
