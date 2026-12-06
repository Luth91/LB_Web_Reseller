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
    <header className="sticky top-0 z-30 border-b-2 border-slate-900 bg-[#FFFDF7]/95 backdrop-blur-md">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-3">
        {/* Left: Logo (rounded-xl border-2) + Bold Store Name + Official Digital Store badge */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('storefront')}
            className="flex items-center gap-3 text-left min-w-0 group focus-visible:outline-none"
          >
            {logoSrc ? (
              <SafeImage
                src={logoSrc}
                alt={design.nama_toko}
                className="w-11 h-11 rounded-xl border-2 border-slate-900 object-cover shadow-[2px_2px_0px_#0f172a] shrink-0 bg-white"
                iconSize={18}
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Store size={20} />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 truncate max-w-[160px] sm:max-w-[260px] group-hover:underline">
                  {design.nama_toko || 'Etalase Digital'}
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#FACC15] border-2 border-slate-900 text-[10px] font-extrabold text-slate-900 whitespace-nowrap">
                  Official Digital Store
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold text-slate-500 font-mono-tabular">
                <span>?toko={activeSlug}</span>
                {activeSlug !== 'pusat' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSwitchSlug('pusat');
                      }}
                      className="text-slate-700 hover:text-slate-900 underline"
                    >
                      Lihat Toko Pusat
                    </button>
                  </>
                )}
              </div>
            </div>
          </button>
        </div>

        {/* Right: Salin Link + Login Pengelola (or Dashboard) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {authUser?.role === 'SUPER_ADMIN' && (
            <button
              type="button"
              onClick={onOpenGasModal}
              className="neo-btn hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white text-slate-900"
              title="Konfigurasi Server GAS"
              aria-label="Konfigurasi Server GAS"
            >
              <Settings size={17} />
            </button>
          )}

          <button
            type="button"
            onClick={onCopyStoreLink}
            className="neo-btn inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-white text-xs font-extrabold text-slate-900 whitespace-nowrap"
          >
            {copiedLink ? (
              <>
                <Check size={15} className="text-emerald-600" />
                <span className="hidden sm:inline">Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={15} />
                <span className="hidden sm:inline">Salin Link</span>
              </>
            )}
          </button>

          {authUser ? (
            <button
              type="button"
              onClick={() => onNavigate(currentView === 'dashboard' ? 'storefront' : 'dashboard')}
              className="neo-btn inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              {currentView === 'dashboard' ? (
                <>
                  <Store size={15} />
                  <span>Lihat Etalase</span>
                </>
              ) : (
                <>
                  <LayoutDashboard size={15} />
                  <span>Dashboard</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="neo-btn inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: 'var(--accent-color)',
                color: 'var(--accent-contrast)',
              }}
            >
              <LogIn size={15} />
              <span>Login Pengelola</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
