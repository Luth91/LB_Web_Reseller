import React, {useState} from 'react';
import {AlertCircle, ArrowLeft, KeyRound, Loader2, Lock, Mail} from 'lucide-react';
import type {AuthCredentials, AuthUser} from '../types/store';
import {loginUser} from '../services/gasApi';

interface LoginViewProps {
  hasGasUrl: boolean;
  onLoginSuccess: (user: AuthUser, credentials: AuthCredentials) => void;
  onBackToStorefront: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  hasGasUrl,
  onLoginSuccess,
  onBackToStorefront,
}) => {
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!hasGasUrl) {
      setErrorMsg('Server belum terhubung. Silakan hubungi Super Admin untuk konfigurasi server.');
      return;
    }

    if (!email.trim() || !pin.trim()) {
      setErrorMsg('Email dan Password/PIN wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const credentials: AuthCredentials = {email: email.trim(), pin: pin.trim()};
      const res = await loginUser(credentials);
      if (!res.user) {
        throw new Error('Data akun tidak ditemukan dalam respons server.');
      }
      onLoginSuccess(res.user, credentials);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl bg-white border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] p-6 sm:p-8 space-y-6">
        <button
          type="button"
          onClick={onBackToStorefront}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Etalase</span>
        </button>

        <div className="space-y-2">
          <div
            className="w-12 h-12 rounded-xl border-2 border-slate-900 shadow-[3px_3px_0px_#0f172a] flex items-center justify-center mb-3"
            style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
          >
            <Lock size={22} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Login</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            Masuk menggunakan Email dan PIN yang terdaftar untuk mengelola etalase dan produk toko Anda.
          </p>
        </div>

        {!hasGasUrl && (
          <div className="rounded-xl bg-[#FEF9C3] border-2 border-slate-900 p-3.5 text-xs font-semibold text-slate-900 flex items-start gap-2.5">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-slate-900" />
            <span>Server belum terhubung. Silakan hubungi Super Admin untuk konfigurasi server.</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-[#FFE4E6] border-2 border-slate-900 p-3.5 text-xs font-semibold text-slate-900 flex items-start gap-2.5">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-bold text-slate-800">
              Email Akun
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@domain.com"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-pin" className="block text-xs font-bold text-slate-800">
              Password / PIN
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                id="login-pin"
                type="password"
                required
                autoComplete="current-password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan PIN atau password"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="neo-btn w-full h-11 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 disabled:opacity-60"
            style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Memverifikasi...</span>
              </>
            ) : (
              <span>Login</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
