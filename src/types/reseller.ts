export interface TenantRow {
  tenant_id: string;
  slug: string;
  email_owner: string;
  pin_akses: number | string;
  brand_name: string;
  tagline: string;
  wa_number: number | string;
  status: string;
  expired_at: string;
  _rowIndex?: number;
}

export interface MasterProductRow {
  prod_id: string;
  kategori: string;
  nama_produk: string;
  ikon_url: string;
  gdrive_url: string;
  is_active: boolean;
  _rowIndex?: number;
}

export interface TenantProductRow {
  custom_id: string;
  tenant_id: string;
  kategori: string;
  nama_produk: string;
  gdrive_url: string;
  harga: number | string;
  _rowIndex?: number;
}

export interface BuyerCrmRow {
  trx_id: string;
  tenant_id: string;
  email_pembeli: string;
  prod_id: string;
  token_akses: string;
  created_at: string;
  _rowIndex?: number;
}

export interface TestimonialRow {
  testi_id: string;
  tenant_id: string;
  nama_pembeli: string;
  isi_testimoni: string;
  tanggal: string;
  _rowIndex?: number;
}

export interface ResellerDatabase {
  Tenants: TenantRow[];
  Master_Products: MasterProductRow[];
  Tenant_Products: TenantProductRow[];
  Buyers_CRM: BuyerCrmRow[];
  Testimonials: TestimonialRow[];
}

export type SheetTabName = keyof ResellerDatabase;

export type CrudAction = 'create' | 'update' | 'delete';

export type UserRole = 'super_admin' | 'tenant_admin';

export interface AuthSession {
  role: UserRole;
  email: string;
  tenant_id?: string;
  brand_name?: string;
  sessionToken?: string;
}

export interface AuthStatusInfo {
  superAdminConfigured: boolean;
}

export type SurfaceMode = 'clean-light' | 'tinted-canvas' | 'deep-slate';
export type RadiusPreset = 'compact' | 'balanced' | 'soft';

export interface TenantThemeConfig {
  primaryColor: string;
  surfaceMode: SurfaceMode;
  radiusPreset: RadiusPreset;
}

export interface ColorThemePreset {
  id: string;
  name: string;
  primaryColor: string;
  surfaceMode: SurfaceMode;
  radiusPreset: RadiusPreset;
}

export interface ApiSettingsState {
  apiUrl: string;
  useDemoMode: boolean;
  lastTestedAt?: string;
  lastTestStatus?: 'success' | 'error';
  lastTestMessage?: string;
}

export function safeStr(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

export function safeTrim(value: unknown): string {
  return safeStr(value, '').trim();
}

export function safeBool(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === '') return false;
  }
  return fallback;
}

export function sanitizeExternalUrl(rawUrl: unknown): string {
  const url = safeTrim(rawUrl);
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatRupiah(value: unknown): string {
  const raw = safeStr(value, '').replace(/[^\d.-]/g, '');
  const num = Number(raw);
  if (!raw || Number.isNaN(num)) {
    return safeTrim(value) || 'Hubungi Admin';
  }
  if (num === 0) {
    return 'Gratis / Bonus';
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatWaHref(waNumber: unknown, message: string): string {
  const digits = safeStr(waNumber, '').replace(/\D/g, '');
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  if (!normalized) return '#';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = safeTrim(id).match(/(\d+)$/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateAccessToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = 'LB-';
  for (let i = 0; i < 6; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

/**
 * Mengubah warna hex (#rrggbb) menjadi varian hover yang sedikit lebih gelap & soft tint.
 */
export function computeBrandPalette(hexColor: string): {
  primary: string;
  hover: string;
  soft: string;
  contrastText: string;
} {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hexColor) ? hexColor : '#0f766e';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);

  const darken = (c: number) => Math.max(0, Math.round(c * 0.84));
  const hover = `#${[darken(r), darken(g), darken(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;

  const lighten = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.91));
  const soft = `#${[lighten(r), lighten(g), lighten(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;

  // Relative luminance WCAG check
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const contrastText = luminance > 0.64 ? '#0f172a' : '#ffffff';

  return {
    primary: clean,
    hover,
    soft,
    contrastText,
  };
}
