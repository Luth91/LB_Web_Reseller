import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Settings,
  ShieldCheck,
  Store,
} from 'lucide-react';
import {
  claimSuperAdminAccount,
  loginSuperAdmin,
  loginTenantAdmin,
} from '../services/authService';
import { AuthSession, ResellerDatabase } from '../types/reseller';

interface LoginViewProps {
  apiUrl: string;
  useDemoMode: boolean;
  superAdminConfigured: boolean;
  demoDb: ResellerDatabase;
  onLoginSuccess: (session: AuthSession) => void;
  onSuperAdminClaimed: () => void;
  onOpenStorefront: () => void;
  onOpenApiSettings: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  apiUrl,
  useDemoMode,
  superAdminConfigured,
  demoDb,
  onLoginSuccess,
  onSuperAdminClaimed,
  onOpenStorefront,
  onOpenApiSettings,
}) => {
  const [roleTab, setRoleTab] = useState<'tenant_admin' | 'super_admin'>('tenant_admin');

  // State Login Admin Toko
  const [identifier, setIdentifier] = useState('');
  const [tenantPassword, setTenantPassword] = useState('');
  const [showTenantPass, setShowTenantPass] = useState(false);

  // State Login / Aktivasi Super Admin
  const [superEmail, setSuperEmail] = useState('');
  const [superPassword, setSuperPassword] = useState('');
  const [superConfirmPassword, setSuperConfirmPassword] = useState('');
  const [showSuperPass, setShowSuperPass] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTenantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    const res = await loginTenantAdmin({
      apiUrl,
      useDemoMode,
      identifier,
      password: tenantPassword,
      demoDb,
    });
    setSubmitting(false);
    if (!res.ok || !res.session) {
      setErrorMsg(res.error || 'Gagal masuk sebagai Admin Toko.');
      return;
    }
    onLoginSuccess(res.session);
  };

  const handleSuperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!superAdminConfigured) {
      if (superPassword !== superConfirmPassword) {
        setErrorMsg('Konfirmasi password tidak cocok.');
        return;
      }
      setSubmitting(true);
      const res = await claimSuperAdminAccount({
        apiUrl,
        useDemoMode,
        email: superEmail,
        password: superPassword,
      });
      setSubmitting(false);
      if (!res.ok || !res.session) {
        setErrorMsg(res.error || 'Gagal mengaktivasi Super Admin.');
        return;
      }
      onSuperAdminClaimed();
      onLoginSuccess(res.session);
      return;
    }

    setSubmitting(true);
    const res = await loginSuperAdmin({
      apiUrl,
      useDemoMode,
      email: superEmail,
      password: superPassword,
    });
    setSubmitting(false);
    if (!res.ok || !res.session) {
      setErrorMsg(res.error || 'Email atau password Super Admin salah.');
      return;
    }
    onLoginSuccess(res.session);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
        <span className="font-display font-bold text-base tracking-tight text-slate-900 whitespace-nowrap">
          LB_Web_Reseller
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenApiSettings}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Pengaturan API</span>
          </button>
          <button
            type="button"
            onClick={onOpenStorefront}
            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Lihat Etalase</span>
          </button>
        </div>
      </header>

      {/* Main Auth Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-500">
              Portal Manajemen · {useDemoMode ? 'Mode Demo Lokal' : 'Google Sheets Live'}
            </div>
            <h1 className="text-2xl font-bold font-display text-slate-900">
              Masuk ke Panel Pengelola
            </h1>
            <p className="text-sm text-slate-600">
              Pilih peran akun Anda untuk mengelola etalase reseller atau platform utama.
            </p>
          </div>

          {/* Segmented Role Selector */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setRoleTab('tenant_admin');
                setErrorMsg('');
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                roleTab === 'tenant_admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Admin Toko</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRoleTab('super_admin');
                setErrorMsg('');
              }}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                roleTab === 'super_admin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Super Admin</span>
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {roleTab === 'tenant_admin' ? (
            <form onSubmit={handleTenantSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="tenant-identifier"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Slug Toko atau Email Pemilik
                </label>
                <input
                  id="tenant-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="contoh: demo atau emailanda@gmail.com"
                  required
                  autoComplete="username"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>

              <div>
                <label
                  htmlFor="tenant-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password / PIN Akses Toko
                </label>
                <div className="relative">
                  <input
                    id="tenant-password"
                    type={showTenantPass ? 'text' : 'password'}
                    value={tenantPassword}
                    onChange={(e) => setTenantPassword(e.target.value)}
                    placeholder="Masukkan password atau PIN akses"
                    required
                    autoComplete="current-password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTenantPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                    aria-label={showTenantPass ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showTenantPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Memverifikasi...' : 'Masuk Sebagai Admin Toko'}</span>
              </button>

              {useDemoMode && demoDb.Tenants.length > 0 && (
                <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
                  Pada Mode Demo Lokal, akun awal tersedia untuk slug{' '}
                  <span className="font-mono font-semibold text-slate-700">
                    {demoDb.Tenants[0].slug}
                  </span>{' '}
                  (PIN awal kontrak:{' '}
                  <span className="font-mono font-semibold text-slate-700">123456</span>).
                  Anda dapat mengubah password setelah masuk atau membuat toko baru dari panel Super Admin.
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={handleSuperSubmit} className="space-y-4">
              {!superAdminConfigured && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                  <div className="font-semibold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Aktivasi Super Admin Pertama Kali
                  </div>
                  <p className="mt-1">
                    Belum ada kredensial Super Admin yang terdaftar. Buat email dan password Super Admin Anda sekarang untuk mulai membuat akun Admin Toko.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="super-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Super Admin
                </label>
                <input
                  id="super-email"
                  type="email"
                  value={superEmail}
                  onChange={(e) => setSuperEmail(e.target.value)}
                  placeholder="superadmin@domain.com"
                  required
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>

              <div>
                <label
                  htmlFor="super-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {superAdminConfigured ? 'Password Super Admin' : 'Buat Password Baru (min. 6 karakter)'}
                </label>
                <div className="relative">
                  <input
                    id="super-password"
                    type={showSuperPass ? 'text' : 'password'}
                    value={superPassword}
                    onChange={(e) => setSuperPassword(e.target.value)}
                    placeholder="Masukkan password"
                    required
                    minLength={6}
                    autoComplete={superAdminConfigured ? 'current-password' : 'new-password'}
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSuperPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
                    aria-label={showSuperPass ? 'Sembunyikan password' : 'Lihat password'}
                  >
                    {showSuperPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {!superAdminConfigured && (
                <div>
                  <label
                    htmlFor="super-confirm-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Konfirmasi Password
                  </label>
                  <input
                    id="super-confirm-password"
                    type={showSuperPass ? 'text' : 'password'}
                    value={superConfirmPassword}
                    onChange={(e) => setSuperConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Memproses...'
                    : superAdminConfigured
                      ? 'Masuk Sebagai Super Admin'
                      : 'Aktifkan & Masuk Super Admin'}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
