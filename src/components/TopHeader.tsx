import React from 'react';
import {Check, Copy, LayoutDashboard, LogIn, Settings, Store} from 'lucide-react';
import type {AppView, AuthUser, StoreDesign} from '../types/store';
import {SafeImage} from './SafeImage';
import {sanitizeHttpUrl} from '../utils/security';

interface TopHeaderProps {
  design: StoreDesign;
  activeSlug: string;
  currentView: AppView;
  authUser: AuthUser | null;
  copiedLink: boolean;
  onNavigate: (view: AppView) => void;
  onCopyStoreLink: () => void;
  onOpenGasModal: () => void;
  onSwitchSlug: (slug: string) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  design,
  activeSlug,
  currentView,
  authUser,
  copiedLink,
  onNavigate,
  onCopyStoreLink,
  onOpenGasModal,
  onSwitchSlug,
}) => {
  const logoSrc = sanitizeHttpUrl(design.logo_url);

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/60">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="flex items-center gap-3 text-left min-w-0 group focus-visible:outline-none"
        >
          {logoSrc ? (
            <SafeImage
              src={logoSrc}
              alt={design.nama_toko}
              className="w-10 h-10 rounded-xl border border-slate-200/80 object-cover shadow-sm shrink-0 bg-white"
              iconSize={18}
            />
          ) : (
            <div
              className="w-10 h-10 rounded-xl shadow-sm flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              <Store size={19} />
            </div>
          )}

          <div className="min-w-0">
            <span className="block text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate max-w-[170px] sm:max-w-[280px] group-hover:opacity-80 transition-opacity">
              {design.nama_toko || 'Etalase Digital'}
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-slate-500 font-mono-tabular truncate">
              Official Digital Store · ?toko={activeSlug}
            </span>
          </div>
        </button>

        {/* Zone 2: Concise Center Navigation */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
              currentView === 'storefront' ? 'text-slate-900 font-semibold' : ''
            }`}
          >
            Etalase
          </button>
          {authUser && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                currentView === 'dashboard' ? 'text-slate-900 font-semibold' : ''
              }`}
            >
              Dashboard
            </button>
          )}
          {activeSlug !== 'pusat' && (
            <button
              type="button"
              onClick={() => onSwitchSlug('pusat')}
              className="whitespace-nowrap shrink-0 text-slate-500 hover:text-slate-900 transition-colors"
            >
              Toko Pusat
            </button>
          )}
        </nav>

        {/* Zone 3: Primary Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {authUser?.role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={onOpenGasModal}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-xs transition-colors"
              title="Konfigurasi Server GAS"
              aria-label="Konfigurasi Server GAS"
            >
              <Settings size={16} />
            </button>
          )}

          <button
            type="button"
            onClick={onCopyStoreLink}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-white border border-slate-200/80 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-xs whitespace-nowrap transition-all"
          >
            {copiedLink ? (
              <>
                <Check size={14} className="text-emerald-600" />
                <span className="hidden sm:inline">Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span className="hidden sm:inline">Salin Link</span>
              </>
            )}
          </button>

          {authUser ? (
            <button
              type="button"
              onClick={() => onNavigate(currentView === 'dashboard' ? 'storefront' : 'dashboard')}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold shadow-sm hover:shadow-md whitespace-nowrap transition-all active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              {currentView === 'dashboard' ? (
                <>
                  <Store size={14} />
                  <span>Lihat Etalase</span>
                </>
              ) : (
                <>
                  <LayoutDashboard size={14} />
                  <span>Dashboard</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm hover:shadow-md whitespace-nowrap transition-all active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              <LogIn size={14} />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
