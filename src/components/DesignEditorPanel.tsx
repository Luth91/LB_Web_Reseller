import React, {useEffect, useState} from 'react';
import {Check, ExternalLink, Loader2, MessageCircle, Palette, Save, Sparkles} from 'lucide-react';
import type {AuthCredentials, StoreDesign} from '../types/store';
import {saveStoreDesign} from '../services/gasApi';
import {getContrastTextColor, sanitizeHexColor, sanitizeHttpUrl} from '../utils/security';
import {SafeImage} from './SafeImage';

interface DesignEditorPanelProps {
  auth: AuthCredentials;
  initialDesign: StoreDesign;
  onDesignSaved: (updated: StoreDesign) => void;
  onPreviewStorefront: (slug: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const DesignEditorPanel: React.FC<DesignEditorPanelProps> = ({
  auth,
  initialDesign,
  onDesignSaved,
  onPreviewStorefront,
  onNotify,
}) => {
  const [form, setForm] = useState<StoreDesign>(initialDesign);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{type: 'ok' | 'err'; text: string} | null>(
    null,
  );

  useEffect(() => {
    setForm(initialDesign);
  }, [initialDesign]);

  const previewPrimary = sanitizeHexColor(form.warna_utama, '#0F172A');
  const previewAccent = sanitizeHexColor(form.warna_aksen, '#2563EB');
  const previewPrimaryContrast = getContrastTextColor(previewPrimary);
  const previewContrast = getContrastTextColor(previewAccent);
  const previewBg = sanitizeHttpUrl(form.background_url);
  const previewLogo = sanitizeHttpUrl(form.logo_url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const payload: StoreDesign = {
        ...form,
        warna_utama: previewPrimary,
        warna_aksen: previewAccent,
      };
      await saveStoreDesign(auth, payload);
      onDesignSaved(payload);
      setStatusMessage({type: 'ok', text: 'Desain etalase berhasil disimpan.'});
      onNotify('success', 'Desain web toko berhasil disimpan ke Google Sheets.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan perubahan desain.';
      setStatusMessage({type: 'err', text: msg});
      onNotify('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Settings Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-7 rounded-2xl bg-white border border-slate-200/80 shadow-sm p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Palette size={19} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Editor Desain Web</h2>
              <p className="text-xs text-slate-500">
                Sesuaikan warna tema, logo, banner background, dan WhatsApp order toko Anda.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-[11px] font-semibold font-mono-tabular text-slate-600">
            ?toko={form.slug_toko}
          </span>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl p-3.5 text-xs font-medium flex items-center gap-2 border ${
              statusMessage.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {statusMessage.type === 'ok' && <Check size={15} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-nama" className="block text-xs font-semibold text-slate-700">
              Nama Toko
            </label>
            <input
              id="design-nama"
              type="text"
              required
              value={form.nama_toko}
              onChange={(e) => setForm({...form, nama_toko: e.target.value})}
              placeholder="Contoh: Berkah Digital Store"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-wa" className="block text-xs font-semibold text-slate-700">
              Nomor WhatsApp Admin
            </label>
            <input
              id="design-wa"
              type="text"
              required
              value={form.no_whatsapp}
              onChange={(e) => setForm({...form, no_whatsapp: e.target.value})}
              placeholder="6281234567890"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono-tabular text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="design-tagline" className="block text-xs font-semibold text-slate-700">
            Tagline Toko
          </label>
          <input
            id="design-tagline"
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({...form, tagline: e.target.value})}
            placeholder="Solusi Produk Digital Praktis & Terpercaya"
            className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-primary" className="block text-xs font-semibold text-slate-700">
              Warna Utama (Banner &amp; Harga)
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={previewPrimary}
                onChange={(e) => setForm({...form, warna_utama: e.target.value})}
                aria-label="Pilih warna utama"
                className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 cursor-pointer shrink-0 shadow-xs"
              />
              <input
                id="design-primary"
                type="text"
                value={form.warna_utama}
                onChange={(e) => setForm({...form, warna_utama: e.target.value})}
                className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tabular font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-accent" className="block text-xs font-semibold text-slate-700">
              Warna Aksen (Tombol CTA &amp; Tab Aktif)
            </label>
            <div className="flex items-center gap-2.5">
              <input
                type="color"
                value={previewAccent}
                onChange={(e) => setForm({...form, warna_aksen: e.target.value})}
                aria-label="Pilih warna aksen"
                className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1 cursor-pointer shrink-0 shadow-xs"
              />
              <input
                id="design-accent"
                type="text"
                value={form.warna_aksen}
                onChange={(e) => setForm({...form, warna_aksen: e.target.value})}
                className="flex-1 h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tabular font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-logo" className="block text-xs font-semibold text-slate-700">
              URL Logo Toko (https://...)
            </label>
            <input
              id="design-logo"
              type="url"
              value={form.logo_url}
              onChange={(e) => setForm({...form, logo_url: e.target.value})}
              placeholder="https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-bg" className="block text-xs font-semibold text-slate-700">
              URL Gambar Background Hero (https://...)
            </label>
            <input
              id="design-bg"
              type="url"
              value={form.background_url}
              onChange={(e) => setForm({...form, background_url: e.target.value})}
              placeholder="https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-sm hover:shadow-md transition-all active:scale-[0.98] disabled:opacity-60"
            style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
          >
            {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>

          <button
            type="button"
            onClick={() => onPreviewStorefront(form.slug_toko)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ExternalLink size={14} />
            <span>Lihat Etalase Toko</span>
          </button>
        </div>
      </form>

      {/* Right: Real-Time Storefront Hero & Product Card Live Preview */}
      <div className="xl:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Pratinjau Etalase Real-Time</h3>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
            Live Preview
          </span>
        </div>

        {/* Preview 1: Modern Hero Banner */}
        <div
          className="relative rounded-2xl overflow-hidden shadow-md border border-slate-200/60 p-5 space-y-4"
          style={
            previewBg
              ? {backgroundColor: '#0F172A', color: '#FFFFFF'}
              : {backgroundColor: previewPrimary, color: previewPrimaryContrast}
          }
        >
          {previewBg && (
            <>
              <img
                src={previewBg}
                alt=""
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/75 to-slate-900/50" />
            </>
          )}

          <div className="relative z-10 flex items-center gap-3">
            {previewLogo ? (
              <div className="w-12 h-12 rounded-xl bg-white/95 p-1 shadow-md shrink-0 overflow-hidden">
                <SafeImage
                  src={previewLogo}
                  alt={form.nama_toko || 'Logo'}
                  className="w-full h-full object-cover rounded-lg"
                  iconSize={18}
                />
              </div>
            ) : null}
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[10px] font-semibold">
                <Sparkles size={10} />
                <span>Akses Instan</span>
              </div>
              <div className="text-base font-extrabold tracking-tight truncate">
                {form.nama_toko || 'Nama Toko Anda'}
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs opacity-90 line-clamp-2 leading-relaxed">
            {form.tagline || 'Tagline toko akan tampil di sini.'}
          </p>

          <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
            <span
              className="px-3.5 py-2 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm"
              style={{backgroundColor: previewAccent, color: previewContrast}}
            >
              <MessageCircle size={12} />
              <span>Chat WhatsApp Admin</span>
            </span>
            <span className="px-3 py-2 rounded-xl bg-white/15 border border-white/20 text-[11px] font-semibold">
              Salin Link Toko
            </span>
          </div>
        </div>

        {/* Preview 2: Kartu Produk */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-slate-600">Pratinjau Kartu Produk</div>
          <div className="rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden bg-white max-w-[290px]">
            <div className="aspect-[16/10] bg-gradient-to-br from-slate-100 to-slate-50 overflow-hidden">
              <SafeImage src="" alt="Contoh Produk" className="w-full h-full" iconSize={24} />
            </div>
            <div className="p-4 space-y-1.5">
              <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                Kategori Pilihan
              </span>
              <div className="text-sm font-bold text-slate-900">Contoh Produk Digital</div>
              <div className="text-xs text-slate-500 line-clamp-1">
                Deskripsi singkat produk yang nyaman dibaca.
              </div>
            </div>
            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
              <span
                className="text-xs font-extrabold font-mono-tabular"
                style={{color: previewPrimary}}
              >
                Rp 75.000
              </span>
              <span
                className="px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 shadow-xs"
                style={{backgroundColor: previewAccent, color: previewContrast}}
              >
                <MessageCircle size={11} />
                <span>Pesan Sekarang</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
