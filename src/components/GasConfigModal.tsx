import React, {useState} from 'react';
import {Check, Code2, Copy, Globe, Link2, Trash2, X} from 'lucide-react';
import {GAS_CODE_GS_TEMPLATE} from '../utils/gasCodeTemplate';
import {clearCustomGasApiUrl, getGasApiUrl, saveCustomGasApiUrl} from '../services/gasApi';
import {sanitizeSlug} from '../utils/security';

interface GasConfigModalProps {
  isOpen: boolean;
  activeSlug: string;
  onClose: () => void;
  onSavedUrl: () => void;
  onSwitchSlug: (slug: string) => void;
}

export const GasConfigModal: React.FC<GasConfigModalProps> = ({
  isOpen,
  activeSlug,
  onClose,
  onSavedUrl,
  onSwitchSlug,
}) => {
  const envLocked = Boolean(import.meta.env.VITE_GAS_URL);
  const [urlInput, setUrlInput] = useState(() => getGasApiUrl());
  const [slugInput, setSlugInput] = useState(activeSlug);
  const [activeTab, setActiveTab] = useState<'config' | 'script'>('config');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      if (!envLocked) {
        saveCustomGasApiUrl(urlInput);
      }
      const cleanSlug = sanitizeSlug(slugInput) || 'pusat';
      if (cleanSlug !== activeSlug) {
        onSwitchSlug(cleanSlug);
      }
      onSavedUrl();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi.');
    }
  };

  const handleClear = () => {
    clearCustomGasApiUrl();
    setUrlInput('');
    onSavedUrl();
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GAS_CODE_GS_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Silakan blok dan salin manual dari kotak kode.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gas-modal-title"
    >
      <div className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-4">
          <div>
            <h2 id="gas-modal-title" className="text-base font-bold text-slate-900 tracking-tight">
              Konfigurasi Server GAS &amp; Multi-Toko
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola URL Web App (/exec) atau uji tampilan slug toko (?toko=...).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full border border-slate-200 bg-white text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors"
            aria-label="Tutup pengaturan"
          >
            <X size={16} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-6 pt-3 pb-2 flex items-center gap-2 border-b border-slate-100 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'config'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Link2 size={14} />
            <span>Koneksi URL &amp; Slug</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('script')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'script'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Code2 size={14} />
            <span>Template Backend Code.gs</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 bg-white">
          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {activeTab === 'config' ? (
            <form onSubmit={handleSaveConfig} className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="gas-url-input" className="block text-xs font-semibold text-slate-700">
                  URL Web App Google Apps Script (<code className="font-mono-tabular">/exec</code>)
                </label>
                <input
                  id="gas-url-input"
                  type="url"
                  disabled={envLocked}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tabular font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-all disabled:opacity-60"
                />
                {envLocked ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    URL saat ini dikunci oleh variabel environment VITE_GAS_URL.
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Disimpan secara lokal di browser Anda (localStorage CUSTOM_GAS_URL).
                  </p>
                )}
              </div>

              <div className="space-y-1.5 pt-4 border-t border-slate-100">
                <label htmlFor="slug-input" className="block text-xs font-semibold text-slate-700">
                  Slug Etalase Aktif (<code className="font-mono-tabular">?toko=</code>)
                </label>
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <Globe
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      id="slug-input"
                      type="text"
                      value={slugInput}
                      onChange={(e) => setSlugInput(e.target.value)}
                      placeholder="pusat"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono-tabular font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-all"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlugInput('pusat')}
                    className="px-4 h-11 rounded-xl text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  >
                    pusat
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                {!envLocked && urlInput ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors"
                  >
                    <Trash2 size={14} />
                    <span>Hapus URL Tersimpan</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold shadow-sm hover:opacity-95 transition-all"
                    style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
                  >
                    Simpan &amp; Muat Etalase
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-bold text-slate-900">Langkah Deploy Backend Google Sheets:</p>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>Buat Google Spreadsheet baru lalu buka menu <strong className="text-slate-900">Extensions → Apps Script</strong>.</li>
                  <li>Ganti isi file <code className="font-mono-tabular font-semibold text-slate-900">Code.gs</code> dengan skrip di bawah ini.</li>
                  <li>Klik <strong className="text-slate-900">Deploy → New deployment</strong>, pilih tipe <strong className="text-slate-900">Web app</strong>.</li>
                  <li>Set <em>Execute as</em> ke <strong className="text-slate-900">Me</strong> dan <em>Who has access</em> ke <strong className="text-slate-900">Anyone</strong>.</li>
                  <li>Salin URL <code className="font-mono-tabular font-semibold text-slate-900">/exec</code> ke tab <strong className="text-slate-900">Koneksi URL &amp; Slug</strong>. Login default Super Admin: <code className="font-mono-tabular font-semibold text-slate-900">admin@pusat.id</code> / PIN <code className="font-mono-tabular font-semibold text-slate-900">123456</code>.</li>
                </ol>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="absolute right-3 top-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/95 backdrop-blur border border-slate-200 text-slate-800 shadow-sm hover:bg-slate-50 transition-colors"
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copied ? 'Tersalin!' : 'Salin Code.gs'}</span>
                </button>
                <pre className="p-4 pt-12 rounded-2xl bg-slate-900 border border-slate-800 text-[11px] font-mono-tabular text-slate-100 overflow-x-auto max-h-72 leading-relaxed shadow-inner">
                  {GAS_CODE_GS_TEMPLATE}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
