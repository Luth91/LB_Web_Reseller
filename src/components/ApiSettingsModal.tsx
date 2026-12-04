import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  Download,
  RefreshCw,
  RotateCcw,
  Server,
  X,
} from 'lucide-react';
import { CODE_GS_SOURCE } from '../data/demoData';
import { testAppsScriptConnection } from '../services/sheetsApi';
import { SheetTabName } from '../types/reseller';

interface ApiSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  useDemoMode: boolean;
  onSaveSettings: (nextUrl: string, nextDemoMode: boolean) => Promise<void>;
  onResetDemo: () => void;
}

export const ApiSettingsModal: React.FC<ApiSettingsModalProps> = ({
  isOpen,
  onClose,
  apiUrl,
  useDemoMode,
  onSaveSettings,
  onResetDemo,
}) => {
  const [draftUrl, setDraftUrl] = useState(apiUrl);
  const [draftDemo, setDraftDemo] = useState(useDemoMode);
  const [activeSubTab, setActiveSubTab] = useState<'connection' | 'codegs'>('connection');
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    counts?: Record<SheetTabName, number>;
  } | null>(null);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testAppsScriptConnection(draftUrl);
    setTestResult(res);
    if (res.ok) {
      setDraftDemo(false);
    }
    setTesting(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const effectiveDemo = !draftUrl.trim() ? true : draftDemo;
    await onSaveSettings(draftUrl.trim(), effectiveDemo);
    setSaving(false);
    onClose();
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_SOURCE);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback jika clipboard tidak tersedia
    }
  };

  const handleDownloadCode = () => {
    const blob = new Blob([CODE_GS_SOURCE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'Code.gs';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-settings-title"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2
              id="api-settings-title"
              className="text-lg font-bold text-slate-900 font-display"
            >
              Pengaturan Backend Google Sheets & Mode Demo
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hubungkan URL Web App Google Apps Script (<span className="font-mono">.../exec</span>) atau gunakan Mode Demo Lokal.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
            aria-label="Tutup modal pengaturan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-4 border-b border-slate-200 flex items-center gap-2 bg-white">
          <button
            type="button"
            onClick={() => setActiveSubTab('connection')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeSubTab === 'connection'
                ? 'border-slate-900 text-slate-900 bg-slate-50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            Koneksi Web App API
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('codegs')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeSubTab === 'codegs'
                ? 'border-slate-900 text-slate-900 bg-slate-50'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Kode Backend (Code.gs) & Panduan
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeSubTab === 'connection' ? (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Mode Switch */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraftDemo(false)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    !draftDemo
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Mode Live Google Sheets</span>
                    <Server className="w-4 h-4 opacity-80" />
                  </div>
                  <p
                    className={`text-xs mt-1.5 leading-relaxed ${
                      !draftDemo ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Membaca dan menulis data langsung ke Spreadsheet Anda melalui Apps Script.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDraftDemo(true)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    draftDemo
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Mode Demo Lokal</span>
                    <Database className="w-4 h-4 opacity-80" />
                  </div>
                  <p
                    className={`text-xs mt-1.5 leading-relaxed ${
                      draftDemo ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Menggunakan data contoh bawaan di browser (localStorage) tanpa perlu URL API.
                  </p>
                </button>
              </div>

              {/* URL Input */}
              <div className="space-y-2">
                <label
                  htmlFor="apps-script-url-input"
                  className="block text-sm font-semibold text-slate-800"
                >
                  URL Web App Google Apps Script
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    id="apps-script-url-input"
                    type="url"
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testing || !draftUrl.trim()}
                    className="px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                    {testing ? 'Menguji...' : 'Uji Koneksi'}
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  Disimpan otomatis di <span className="font-mono">localStorage</span> browser Anda. Semua permintaan <span className="font-mono">POST</span> dikirim dengan <span className="font-mono">text/plain;charset=utf-8</span> agar bebas blokir CORS.
                </p>
              </div>

              {/* Test Connection Result */}
              {testResult && (
                <div
                  className={`p-4 rounded-xl border text-sm ${
                    testResult.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="font-semibold">{testResult.message}</div>
                  {testResult.ok && testResult.counts && (
                    <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono tabular-nums">
                      {(Object.keys(testResult.counts) as SheetTabName[]).map((tab) => (
                        <div
                          key={tab}
                          className="bg-white/80 border border-emerald-200 rounded-lg px-2.5 py-1.5"
                        >
                          <div className="text-emerald-700 truncate">{tab}</div>
                          <div className="font-bold text-emerald-950 mt-0.5">
                            {testResult.counts?.[tab] ?? 0} baris
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Local Demo Reset Utility */}
              <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Ingin mengembalikan data Demo Lokal ke kondisi awal Kontrak JSON?
                </div>
                <button
                  type="button"
                  onClick={onResetDemo}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Data Demo
                </button>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
                >
                  {saving ? 'Menyimpan...' : 'Simpan & Terapkan'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                <div className="font-semibold text-slate-900 text-sm">
                  Langkah Instalasi Backend Google Sheets
                </div>
                <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                  <li>
                    Buat Google Spreadsheet baru, lalu buka menu{' '}
                    <span className="font-semibold">Ekstensi → Apps Script</span>.
                  </li>
                  <li>
                    Hapus kode bawaan di editor, salin seluruh kode <span className="font-mono">Code.gs</span> di bawah ini, lalu simpan.
                  </li>
                  <li>
                    Pilih fungsi <span className="font-mono font-semibold">setupSheets</span> di toolbar Apps Script dan klik{' '}
                    <span className="font-semibold">Run</span> untuk membuat 5 tab (<span className="font-mono">Tenants</span>, <span className="font-mono">Master_Products</span>, <span className="font-mono">Tenant_Products</span>, <span className="font-mono">Buyers_CRM</span>, <span className="font-mono">Testimonials</span>) beserta kolom header secara otomatis.
                  </li>
                  <li>
                    Klik <span className="font-semibold">Deploy → New deployment → Web app</span>, atur{' '}
                    <span className="font-semibold">Execute as: Me</span> dan{' '}
                    <span className="font-semibold">Who has access: Anyone</span>.
                  </li>
                  <li>
                    Salin URL <span className="font-mono">.../exec</span> hasil deployment ke tab <span className="font-semibold">Koneksi Web App API</span>.
                  </li>
                </ol>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-slate-700 font-mono">
                  Code.gs (Google Apps Script Lengkap)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin Kode
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCode}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Unduh Code.gs
                  </button>
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto max-h-80 leading-relaxed border border-slate-800">
                <code>{CODE_GS_SOURCE}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
