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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gas-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b-2 border-slate-900 bg-[#FFFDF7] flex items-center justify-between gap-4">
          <div>
            <h2 id="gas-modal-title" className="text-base font-extrabold text-slate-900">
              Konfigurasi Server GAS &amp; Multi-Toko
            </h2>
            <p className="text-xs text-slate-600">
              Kelola URL Web App (/exec) atau uji tampilan slug toko (?toko=...).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100"
            aria-label="Tutup pengaturan"
          >
            <X size={16} />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-3 flex items-center gap-2 border-b-2 border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-extrabold border-2 border-b-0 transition-colors ${
              activeTab === 'config'
                ? 'border-slate-900 bg-[#FACC15] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Link2 size={14} />
            <span>Koneksi URL &amp; Slug</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('script')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-t-xl text-xs font-extrabold border-2 border-b-0 transition-colors ${
              activeTab === 'script'
                ? 'border-slate-900 bg-[#FACC15] text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Code2 size={14} />
            <span>Template Backend Code.gs</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 bg-white">
          {errorMsg && (
            <div className="rounded-xl bg-[#FFE4E6] border-2 border-slate-900 p-3 text-xs font-bold text-slate-900">
              {errorMsg}
            </div>
          )}

          {activeTab === 'config' ? (
            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="gas-url-input" className="block text-xs font-bold text-slate-800">
                  URL Web App Google Apps Script (<code className="font-mono-tabular">/exec</code>)
                </label>
                <input
                  id="gas-url-input"
                  type="url"
                  disabled={envLocked}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-mono-tabular font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)] disabled:opacity-60"
                />
                {envLocked ? (
                  <p className="text-[11px] font-bold text-emerald-700">
                    URL saat ini dikunci oleh variabel environment VITE_GAS_URL.
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Disimpan secara lokal di browser Anda (localStorage CUSTOM_GAS_URL).
                  </p>
                )}
              </div>

              <div className="space-y-1.5 pt-2 border-t-2 border-slate-100">
                <label htmlFor="slug-input" className="block text-xs font-bold text-slate-800">
                  Slug Etalase Aktif (<code className="font-mono-tabular">?toko=</code>)
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Globe
                      size={14}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                    />
                    <input
                      id="slug-input"
                      type="text"
                      value={slugInput}
                      onChange={(e) => setSlugInput(e.target.value)}
                      placeholder="pusat"
                      className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-mono-tabular font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlugInput('pusat')}
                    className="neo-btn px-3 h-10 rounded-xl text-xs font-extrabold bg-white text-slate-900"
                  >
                    pusat
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                {!envLocked && urlInput ? (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="neo-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[#FFE4E6] text-slate-900"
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
                    className="neo-btn px-4 py-2 rounded-xl text-xs font-extrabold bg-white text-slate-900"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="neo-btn px-5 py-2 rounded-xl text-xs font-extrabold"
                    style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
                  >
                    Simpan &amp; Muat Etalase
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FFFDF7] border-2 border-slate-900 p-4 space-y-2 text-xs text-slate-700 leading-relaxed">
                <p className="font-extrabold text-slate-900">Langkah Deploy Backend Google Sheets:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Buat Google Spreadsheet baru lalu buka menu <strong>Extensions → Apps Script</strong>.</li>
                  <li>Ganti isi file <code className="font-mono-tabular font-bold">Code.gs</code> dengan skrip di bawah ini.</li>
                  <li>Klik <strong>Deploy → New deployment</strong>, pilih tipe <strong>Web app</strong>.</li>
                  <li>Set <em>Execute as</em> ke <strong>Me</strong> dan <em>Who has access</em> ke <strong>Anyone</strong>.</li>
                  <li>Salin URL <code className="font-mono-tabular font-bold">/exec</code> ke tab <strong>Koneksi URL &amp; Slug</strong>. Login default Super Admin: <code className="font-mono-tabular font-bold">admin@pusat.id</code> / PIN <code className="font-mono-tabular font-bold">123456</code>.</li>
                </ol>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="neo-btn absolute right-3 top-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-white text-slate-900"
                >
                  {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  <span>{copied ? 'Tersalin!' : 'Salin Code.gs'}</span>
                </button>
                <pre className="p-4 pt-12 rounded-xl bg-slate-900 border-2 border-slate-900 text-[11px] font-mono-tabular text-slate-100 overflow-x-auto max-h-72 leading-relaxed">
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
