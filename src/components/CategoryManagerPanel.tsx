import React, {useState} from 'react';
import {Edit3, FolderPlus, Loader2, Trash2, X} from 'lucide-react';
import type {AuthCredentials, CategoryItem} from '../types/store';
import {deleteCategory, saveCategory} from '../services/gasApi';
import {SafeImage} from './SafeImage';

interface CategoryManagerPanelProps {
  auth: AuthCredentials;
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export const CategoryManagerPanel: React.FC<CategoryManagerPanelProps> = ({
  auth,
  categories,
  onRefresh,
  onNotify,
}) => {
  const [editing, setEditing] = useState<CategoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nama, setNama] = useState('');
  const [ikonUrl, setIkonUrl] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<CategoryItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setIkonUrl('');
    setDeskripsi('');
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEdit = (cat: CategoryItem) => {
    setEditing(cat);
    setNama(cat.nama_kategori);
    setIkonUrl(cat.ikon_kategori);
    setDeskripsi(cat.deskripsi_singkat);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await saveCategory(auth, {
        cat_id: editing?.cat_id,
        nama_kategori: nama.trim(),
        ikon_kategori: ikonUrl.trim(),
        deskripsi_singkat: deskripsi.trim(),
      });
      await onRefresh();
      setIsModalOpen(false);
      onNotify('success', editing ? 'Kategori berhasil diperbarui.' : 'Kategori baru ditambahkan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan kategori.';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryItem) => {
    setIsSaving(true);
    try {
      await deleteCategory(auth, cat.cat_id);
      setConfirmDelete(null);
      await onRefresh();
      onNotify('success', `Kategori "${cat.nama_kategori}" dihapus.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus kategori.';
      setErrorMsg(msg);
      onNotify('error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Master Kategori Produk</h2>
          <p className="text-xs text-slate-500">
            Kategori ini digunakan bersama oleh produk pusat dan seluruh etalase reseller.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
          style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
        >
          <FolderPlus size={15} />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs font-medium text-rose-800">
          {errorMsg}
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-bold text-slate-900">Belum ada master kategori</p>
            <p className="text-xs text-slate-500">
              Tambahkan kategori pertama agar produk dapat dikelompokkan di etalase.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">ID</th>
                  <th className="py-3.5 px-5">Kategori</th>
                  <th className="py-3.5 px-5">Deskripsi Singkat</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categories.map((cat) => (
                  <tr key={cat.cat_id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5 font-mono-tabular font-medium text-slate-500 whitespace-nowrap">
                      {cat.cat_id}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={cat.ikon_kategori}
                          alt={cat.nama_kategori}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          iconSize={16}
                        />
                        <span className="font-bold text-slate-900">{cat.nama_kategori}</span>
                      </div>
                    </td>
                    <td className="py-4 px-5 text-slate-600 max-w-md truncate">
                      {cat.deskripsi_singkat || '—'}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                          title="Edit kategori"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(cat)}
                          className="p-2 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 hover:bg-rose-100 transition-colors"
                          title="Hapus kategori"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200/80 shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Nama Kategori</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Media Interaktif"
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    URL Gambar / Ikon
                  </label>
                  <input
                    type="url"
                    value={ikonUrl}
                    onChange={(e) => setIkonUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Deskripsi Singkat</label>
                <input
                  type="text"
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Keterangan singkat kategori"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold shadow-sm disabled:opacity-60"
                  style={{backgroundColor: 'var(--accent-color)', color: 'var(--accent-contrast)'}}
                >
                  {isSaving && <Loader2 size={14} className="animate-spin" />}
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-white border border-slate-200/80 shadow-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Hapus Kategori?</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kategori <strong>{confirmDelete.nama_kategori}</strong> akan dihapus dari master kategori Google Sheets.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleDelete(confirmDelete)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {isSaving ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
