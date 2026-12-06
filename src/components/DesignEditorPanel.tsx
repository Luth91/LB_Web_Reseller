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
  const previewAccent = sanitizeHexColor(form.warna_aksen, '#84CC16');
  const previewPrimaryContrast = getContrastTextColor(previewPrimary);
  const previewContrast = getContrastTextColor(previewAccent);
  const previewBg = sanitizeHttpUrl(form.background_url);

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
      setStatusMessage({type: 'ok', text: 'Desain toko berhasil disimpan.'});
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
      <form onSubmit={handleSubmit} className="xl:col-span-7 neo-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FACC15] border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] flex items-center justify-center shrink-0">
              <Palette size={18} className="text-slate-900" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Editor Desain Web</h2>
              <p className="text-xs text-slate-600">
                Atur warna, logo, banner background, dan nomor WhatsApp etalase Anda.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border-2 border-slate-900 text-[11px] font-extrabold font-mono-tabular text-slate-900">
            ?toko={form.slug_toko}
          </span>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl p-3 text-xs font-bold flex items-center gap-2 border-2 border-slate-900 ${
              statusMessage.type === 'ok' ? 'bg-[#ECFCCB] text-slate-900' : 'bg-[#FFE4E6] text-slate-900'
            }`}
          >
            {statusMessage.type === 'ok' && <Check size={15} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-nama" className="block text-xs font-bold text-slate-800">
              Nama Toko
            </label>
            <input
              id="design-nama"
              type="text"
              required
              value={form.nama_toko}
              onChange={(e) => setForm({...form, nama_toko: e.target.value})}
              placeholder="Contoh: Berkah Digital Store"
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-wa" className="block text-xs font-bold text-slate-800">
              Nomor WhatsApp Order
            </label>
            <input
              id="design-wa"
              type="text"
              required
              value={form.no_whatsapp}
              onChange={(e) => setForm({...form, no_whatsapp: e.target.value})}
              placeholder="6281234567890"
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-mono-tabular font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="design-tagline" className="block text-xs font-bold text-slate-800">
            Tagline Toko
          </label>
          <input
            id="design-tagline"
            type="text"
            value={form.tagline}
            onChange={(e) => setForm({...form, tagline: e.target.value})}
            placeholder="Solusi Produk Digital Praktis & Terpercaya"
            className="w-full h-10 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-primary" className="block text-xs font-bold text-slate-800">
              Warna Utama (Header / Banner)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={previewPrimary}
                onChange={(e) => setForm({...form, warna_utama: e.target.value})}
                aria-label="Pilih warna utama"
                className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 p-1 cursor-pointer shrink-0"
              />
              <input
                id="design-primary"
                type="text"
                value={form.warna_utama}
                onChange={(e) => setForm({...form, warna_utama: e.target.value})}
                className="flex-1 h-10 px-3 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-mono-tabular font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-accent" className="block text-xs font-bold text-slate-800">
              Warna Aksen (Tombol CTA &amp; Aktif)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={previewAccent}
                onChange={(e) => setForm({...form, warna_aksen: e.target.value})}
                aria-label="Pilih warna aksen"
                className="w-10 h-10 rounded-xl bg-white border-2 border-slate-900 p-1 cursor-pointer shrink-0"
              />
              <input
                id="design-accent"
                type="text"
                value={form.warna_aksen}
                onChange={(e) => setForm({...form, warna_aksen: e.target.value})}
                className="flex-1 h-10 px-3 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-mono-tabular font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="design-logo" className="block text-xs font-bold text-slate-800">
              URL Logo Toko (https://...)
            </label>
            <input
              id="design-logo"
              type="url"
              value={form.logo_url}
              onChange={(e) => setForm({...form, logo_url: e.target.value})}
              placeholder="https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="design-bg" className="block text-xs font-bold text-slate-800">
              URL Gambar Banner Hero (https://...)
            </label>
            <input
              id="design-bg"
              type="url"
              value={form.background_url}
              onChange={(e) => setForm({...form, background_url: e.target.value})}
              placeholder="https://..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="neo-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold disabled:opacity-60"
            style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
          >
            {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{isSaving ? 'Menyimpan...' : 'Simpan Desain Toko'}</span>
          </button>

          <button
            type="button"
            onClick={() => onPreviewStorefront(form.slug_toko)}
            className="neo-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold bg-white text-slate-900"
          >
            <ExternalLink size={14} />
            <span>Lihat Etalase Live</span>
          </button>
        </div>
      </form>

      {/* Right: Real-Time Storefront Banner & Product Card Preview */}
      <div className="xl:col-span-5 neo-card p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">Live Preview Etalase</h3>
          <span className="px-2.5 py-0.5 rounded-full bg-[#38BDF8] border-2 border-slate-900 text-[10px] font-extrabold text-slate-900">
            Real-Time
          </span>
        </div>

        {/* Preview 1: Banner Toko */}
        <div className="rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] overflow-hidden bg-white">
          <div className="h-2.5 w-full border-b-2 border-slate-900" style={{backgroundColor: previewPrimary}} />
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <SafeImage
                src={form.logo_url}
                alt={form.nama_toko || 'Logo'}
                className="w-9 h-9 rounded-xl object-cover border-2 border-slate-900 shrink-0"
                iconSize={16}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-extrabold text-slate-900 truncate">
                  {form.nama_toko || 'Nama Toko Anda'}
                </div>
                <div className="text-[10px] font-bold text-slate-500 font-mono-tabular truncate">
                  ?toko={form.slug_toko}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#FACC15] border border-slate-900 text-[10px] font-extrabold text-slate-900 shrink-0">
                Official
              </span>
            </div>

            {previewBg && (
              <div className="aspect-[16/7] rounded-xl border-2 border-slate-900 overflow-hidden">
                <img
                  src={previewBg}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FACC15] border border-slate-900 text-[10px] font-extrabold text-slate-900">
                <Sparkles size={10} />
                <span>100% Akses Instan</span>
              </div>
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {form.tagline || 'Tagline toko akan tampil di sini.'}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span
                className="px-3 py-1.5 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] text-[11px] font-extrabold inline-flex items-center gap-1"
                style={{backgroundColor: previewAccent, color: previewContrast}}
              >
                <MessageCircle size={12} />
                <span>Hubungi Admin via WA</span>
              </span>
              <span
                className="px-3 py-1.5 rounded-xl border-2 border-slate-900 text-[11px] font-extrabold"
                style={{backgroundColor: previewPrimary, color: previewPrimaryContrast}}
              >
                Katalog
              </span>
            </div>
          </div>
        </div>

        {/* Preview 2: Kartu Produk */}
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-slate-700">Pratinjau Kartu Produk</div>
          <div className="rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0f172a] overflow-hidden bg-white max-w-[280px]">
            <div className="aspect-[16/9] bg-[#F8FAFC] border-b-2 border-slate-900 relative flex items-center justify-center">
              <SafeImage src="" alt="Contoh Produk" className="w-full h-full" iconSize={24} />
              <span className="absolute left-2.5 top-2.5 px-2 py-0.5 rounded-lg bg-[#FACC15] border-2 border-slate-900 text-[10px] font-extrabold text-slate-900">
                Kategori
              </span>
            </div>
            <div className="p-3 space-y-1">
              <div className="text-xs font-extrabold text-slate-900">Contoh Nama Produk Digital</div>
              <div className="text-[11px] text-slate-600 line-clamp-1">
                Deskripsi singkat produk yang rapi.
              </div>
            </div>
            <div className="px-3 py-2 border-t border-slate-200 bg-[#FFFDF7] flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-lg bg-white border-2 border-slate-900 text-[11px] font-extrabold font-mono-tabular text-slate-900">
                Rp 75.000
              </span>
              <span
                className="px-2.5 py-1 rounded-lg border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] text-[11px] font-extrabold inline-flex items-center gap-1"
                style={{backgroundColor: previewAccent, color: previewContrast}}
              >
                <MessageCircle size={11} />
                <span>Order WA</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
