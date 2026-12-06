import React, {useState} from 'react';
import {AlertCircle, MessageCircle, Minus, Plus, X} from 'lucide-react';
import type {ProductItem, StoreDesign} from '../types/store';
import {SafeImage} from './SafeImage';
import {buildWhatsAppOrderUrl, formatHargaRupiah} from '../utils/security';

interface ProductDetailModalProps {
  product: ProductItem | null;
  design: StoreDesign;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  design,
  onClose,
}) => {
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  if (!product) return null;

  const formattedPrice = formatHargaRupiah(product.harga_tampil);

  const orderMessage = [
    `Halo ${design.nama_toko}, saya ingin memesan:`,
    `• Produk: ${product.nama_produk} (${product.prod_id})`,
    `• Kategori: ${product.kategori}`,
    `• Harga: ${formattedPrice}`,
    `• Jumlah: ${qty}`,
    note.trim() ? `• Catatan: ${note.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const waUrl = buildWhatsAppOrderUrl(design.no_whatsapp, orderMessage);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-2xl bg-white border-2 border-slate-900 shadow-[6px_6px_0px_#0f172a] overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 w-9 h-9 rounded-xl bg-white border-2 border-slate-900 shadow-[2px_2px_0px_#0f172a] text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors"
          aria-label="Tutup detail produk"
        >
          <X size={18} />
        </button>

        {/* Left: Product Artwork */}
        <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[380px] bg-[#F8FAFC] border-b-2 md:border-b-0 md:border-r-2 border-slate-900 flex items-center justify-center">
          <SafeImage
            src={product.gambar_url}
            alt={product.nama_produk}
            fallbackLabel={product.nama_produk}
            className="w-full h-full object-cover"
            iconSize={40}
          />
          <span className="absolute left-3 top-3 px-2.5 py-1 rounded-lg bg-[#FACC15] border-2 border-slate-900 text-[11px] font-extrabold text-slate-900 shadow-[2px_2px_0px_#0f172a]">
            {product.kategori}
          </span>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-6 flex flex-col justify-between gap-5 bg-white">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span>{product.owner_role === 'SUPER_ADMIN' ? 'Produk Pusat' : 'Produk Toko'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{product.prod_id}</span>
            </div>

            <h2
              id="product-modal-title"
              className="text-xl font-extrabold tracking-tight text-slate-900 leading-snug text-balance pr-6"
            >
              {product.nama_produk}
            </h2>

            <div className="inline-block px-3 py-1.5 rounded-xl bg-[#F8FAFC] border-2 border-slate-900 text-lg font-extrabold font-mono-tabular text-slate-900">
              {formattedPrice}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {product.deskripsi || 'Produk digital resmi siap diproses langsung oleh admin toko.'}
            </p>
          </div>

          <div className="space-y-4 pt-3 border-t-2 border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold text-slate-800">Jumlah Order</span>
              <div className="inline-flex items-center rounded-xl bg-[#F8FAFC] border-2 border-slate-900 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center text-slate-800 hover:bg-slate-200 transition-colors"
                  aria-label="Kurangi jumlah"
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center text-sm font-extrabold font-mono-tabular text-slate-900">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-9 h-9 flex items-center justify-center text-slate-800 hover:bg-slate-200 transition-colors"
                  aria-label="Tambah jumlah"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="buyer-note" className="block text-xs font-bold text-slate-700 mb-1.5">
                Catatan untuk penjual (opsional)
              </label>
              <input
                id="buyer-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Email pengiriman atau varian..."
                className="w-full h-10 px-3 rounded-xl bg-[#FFFDF7] border-2 border-slate-900 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
              />
            </div>

            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="neo-btn w-full py-3 px-4 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <MessageCircle size={17} />
                <span>Order via WhatsApp</span>
              </a>
            ) : (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF9C3] border-2 border-slate-900 text-xs font-semibold text-slate-900">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-slate-900" />
                <span>
                  Nomor WhatsApp pemilik toko belum diatur. Silakan atur di tab Desain Web.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
