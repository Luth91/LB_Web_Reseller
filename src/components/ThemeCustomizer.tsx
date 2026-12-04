import React from 'react';
import { Palette, RotateCcw, Store } from 'lucide-react';
import { DEFAULT_TENANT_THEME, THEME_COLOR_PRESETS } from '../data/demoData';
import {
  RadiusPreset,
  SurfaceMode,
  TenantRow,
  TenantThemeConfig,
  computeBrandPalette,
} from '../types/reseller';

interface ThemeCustomizerProps {
  tenants: TenantRow[];
  selectedTenant: TenantRow | null;
  onSelectTenant: (tenantId: string) => void;
  theme: TenantThemeConfig;
  onUpdateTheme: (tenantId: string, nextTheme: TenantThemeConfig) => void;
  onOpenStorefront: () => void;
}

export const ThemeCustomizer: React.FC<ThemeCustomizerProps> = ({
  tenants,
  selectedTenant,
  onSelectTenant,
  theme,
  onUpdateTheme,
  onOpenStorefront,
}) => {
  const activeTenant = selectedTenant || tenants[0] || null;
  const palette = computeBrandPalette(theme.primaryColor);

  const radiusValue =
    theme.radiusPreset === 'compact'
      ? '6px'
      : theme.radiusPreset === 'soft'
        ? '18px'
        : '12px';

  const handleFieldChange = (patch: Partial<TenantThemeConfig>) => {
    if (!activeTenant) return;
    onUpdateTheme(activeTenant.tenant_id, {
      ...theme,
      ...patch,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display">
            Kustomisasi Warna & Tema White-Label
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Atur warna aksen, gaya latar etalase, dan kelengkungan tombol secara unik untuk tiap toko reseller.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {tenants.length > 0 && (
            <select
              value={activeTenant?.tenant_id || ''}
              onChange={(e) => onSelectTenant(e.target.value)}
              aria-label="Pilih Toko Reseller"
              className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            >
              {tenants.map((t) => (
                <option key={t.tenant_id} value={t.tenant_id}>
                  {t.brand_name || t.slug} ({t.tenant_id})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onOpenStorefront}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            style={{ backgroundColor: palette.primary, color: palette.contrastText }}
          >
            <Store className="w-3.5 h-3.5" />
            Lihat Etalase Toko
          </button>
        </div>
      </div>

      {!activeTenant ? (
        <div className="p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">
          Tambahkan minimal satu Tenant terlebih dahulu untuk mengatur tema warnanya.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-7 space-y-6 bg-white border border-slate-200 rounded-2xl p-6">
            {/* Presets */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-slate-900">
                  Palet Tema Siap Pakai
                </label>
                <button
                  type="button"
                  onClick={() => handleFieldChange(DEFAULT_TENANT_THEME)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Default
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {THEME_COLOR_PRESETS.map((preset) => {
                  const isActive =
                    theme.primaryColor.toLowerCase() === preset.primaryColor.toLowerCase() &&
                    theme.surfaceMode === preset.surfaceMode;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        handleFieldChange({
                          primaryColor: preset.primaryColor,
                          surfaceMode: preset.surfaceMode,
                          radiusPreset: preset.radiusPreset,
                        })
                      }
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isActive
                          ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-4 h-4 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {preset.name}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                        {preset.primaryColor}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Hex Picker */}
            <div className="pt-4 border-t border-slate-100">
              <label
                htmlFor="custom-primary-hex"
                className="block text-sm font-semibold text-slate-900 mb-2"
              >
                Warna Aksen Kustom (Tombol & Highlight)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  aria-label="Pilih warna kustom"
                  value={palette.primary}
                  onChange={(e) => handleFieldChange({ primaryColor: e.target.value })}
                  className="w-12 h-11 p-1 rounded-xl border border-slate-300 bg-white cursor-pointer"
                />
                <input
                  id="custom-primary-hex"
                  type="text"
                  value={theme.primaryColor}
                  onChange={(e) => handleFieldChange({ primaryColor: e.target.value })}
                  placeholder="#0f766e"
                  maxLength={7}
                  className="w-36 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
                <div className="text-xs text-slate-500">
                  Digunakan untuk tombol CTA, tab aktif, dan aksen merek{' '}
                  <span className="font-semibold text-slate-800">{activeTenant.brand_name}</span>.
                </div>
              </div>
            </div>

            {/* Surface Mode */}
            <div className="pt-4 border-t border-slate-100">
              <span className="block text-sm font-semibold text-slate-900 mb-2.5">
                Latar Belakang Etalase
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    {
                      id: 'clean-light',
                      label: 'Putih Bersih',
                      desc: 'Kanvas netral cerah',
                    },
                    {
                      id: 'tinted-canvas',
                      label: 'Nuansa Lembut',
                      desc: 'Tint selaras warna merek',
                    },
                    {
                      id: 'deep-slate',
                      label: 'Gelap Kontras',
                      desc: 'Slate gelap profesional',
                    },
                  ] as Array<{ id: SurfaceMode; label: string; desc: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleFieldChange({ surfaceMode: mode.id })}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      theme.surfaceMode === mode.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{mode.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        theme.surfaceMode === mode.id ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {mode.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Corner Radius */}
            <div className="pt-4 border-t border-slate-100">
              <span className="block text-sm font-semibold text-slate-900 mb-2.5">
                Sudut Kartu & Tombol
              </span>
              <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl w-fit">
                {(
                  [
                    { id: 'compact', label: 'Tegas (6px)' },
                    { id: 'balanced', label: 'Seimbang (12px)' },
                    { id: 'soft', label: 'Lengkung (18px)' },
                  ] as Array<{ id: RadiusPreset; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFieldChange({ radiusPreset: opt.id })}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      theme.radiusPreset === opt.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              Pratinjau Langsung Etalase — {activeTenant.brand_name}
            </div>
            <div
              className="border overflow-hidden transition-all"
              style={{
                borderRadius: radiusValue,
                backgroundColor:
                  theme.surfaceMode === 'deep-slate'
                    ? '#0f172a'
                    : theme.surfaceMode === 'tinted-canvas'
                      ? palette.soft
                      : '#f8fafc',
                borderColor:
                  theme.surfaceMode === 'deep-slate' ? '#1e293b' : '#e2e8f0',
                color: theme.surfaceMode === 'deep-slate' ? '#f8fafc' : '#0f172a',
              }}
            >
              {/* Mock Store Header */}
              <div
                className="px-5 py-3.5 border-b flex items-center justify-between"
                style={{
                  backgroundColor:
                    theme.surfaceMode === 'deep-slate' ? '#1e293b' : '#ffffff',
                  borderColor:
                    theme.surfaceMode === 'deep-slate' ? '#334155' : '#e2e8f0',
                }}
              >
                <span className="font-display font-bold text-sm truncate">
                  {activeTenant.brand_name}
                </span>
                <span
                  className="text-[11px] font-semibold px-2.5 py-1"
                  style={{
                    backgroundColor: palette.primary,
                    color: palette.contrastText,
                    borderRadius: radiusValue,
                  }}
                >
                  Cek Akses
                </span>
              </div>

              {/* Mock Hero & Product Card */}
              <div className="p-5 space-y-4">
                <div>
                  <div className="text-base font-bold font-display">
                    {activeTenant.tagline || 'Pusat Aset Digital'}
                  </div>
                  <p
                    className={`text-xs mt-1 ${
                      theme.surfaceMode === 'deep-slate'
                        ? 'text-slate-300'
                        : 'text-slate-600'
                    }`}
                  >
                    Tampilan etalase white-label untuk slug{' '}
                    <span className="font-mono">/{activeTenant.slug}</span>
                  </p>
                </div>

                <div
                  className="p-4 border space-y-3"
                  style={{
                    backgroundColor:
                      theme.surfaceMode === 'deep-slate' ? '#1e293b' : '#ffffff',
                    borderColor:
                      theme.surfaceMode === 'deep-slate' ? '#334155' : '#e2e8f0',
                    borderRadius: radiusValue,
                  }}
                >
                  <div className="text-[11px] opacity-70">
                    Media Interaktif · M-001
                  </div>
                  <div className="text-sm font-bold">
                    Kuis Cerdas Cermat & Spin Wheel
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-bold tabular-nums">
                      Rp 49.000
                    </span>
                    <span
                      className="px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: palette.primary,
                        color: palette.contrastText,
                        borderRadius: radiusValue,
                      }}
                    >
                      Beli Produk
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
