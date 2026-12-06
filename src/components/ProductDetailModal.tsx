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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-white border border-slate-200/80 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur border border-slate-200/80 shadow-sm text-slate-600 hover:text-slate-900 hover:bg-white flex items-center justify-center transition-colors"
          aria-label="Tutup detail produk"
        >
          <X size={17} />
        </button>

        {/* Left: Product Artwork */}
        <div className="relative aspect-[16/10] md:aspect-auto md:min-h-[380px] bg-slate-50 overflow-hidden">
          <SafeImage
            src={product.gambar_url}
            alt={product.nama_produk}
            fallbackLabel={product.nama_produk}
            className="w-full h-full object-cover"
            iconSize={40}
          />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-6 sm:p-7 flex flex-col justify-between gap-5 bg-white">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                {product.kategori}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.owner_role === 'SUPER_ADMIN' ? 'Produk Pusat' : 'Produk Toko'}</span>
            </div>

            <h2
              id="product-modal-title"
              className="text-xl font-extrabold tracking-tight text-slate-900 leading-snug text-balance pr-6"
            >
              {product.nama_produk}
            </h2>

            <div
              className="text-2xl font-extrabold font-mono-tabular"
              style={{color: 'var(--primary-color)'}}
            >
              {formattedPrice}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {product.deskripsi || 'Produk digital resmi siap diproses langsung oleh admin toko.'}
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold text-slate-600">Jumlah Order</span>
              <div className="inline-flex items-center rounded-xl bg-slate-50 border border-slate-200 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  aria-label="Kurangi jumlah"
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center text-sm font-bold font-mono-tabular text-slate-900">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-9 h-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                  aria-label="Tambah jumlah"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="buyer-note" className="block text-xs font-semibold text-slate-600 mb-1.5">
                Catatan untuk penjual (opsional)
              </label>
              <input
                id="buyer-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Email pengiriman atau varian..."
                className="w-full h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/30 focus:border-[var(--accent-color)] transition-all"
              />
            </div>

            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm hover:shadow-md transition-all active:scale-[0.99]"
                style={{
                  backgroundColor: 'var(--accent-color)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <MessageCircle size={17} />
                <span>Pesan Sekarang via WhatsApp</span>
              </a>
            ) : (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 text-xs font-medium text-amber-800">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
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
