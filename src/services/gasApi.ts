import type {
  AuthCredentials,
  CategoryItem,
  DashboardDataResponse,
  GenericApiResponse,
  ProductItem,
  ResellerAccount,
  StoreDesign,
  StorefrontResponse,
} from '../types/store';
import {isValidGasExecUrl, sanitizeSlug} from '../utils/security';

const CUSTOM_GAS_URL_KEY = 'CUSTOM_GAS_URL';

export function getGasApiUrl(): string {
  const envUrl = import.meta.env.VITE_GAS_URL || '';
  const storedUrl =
    typeof window !== 'undefined' ? window.localStorage.getItem(CUSTOM_GAS_URL_KEY) || '' : '';
  return (envUrl || storedUrl).trim();
}

export function saveCustomGasApiUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed) {
    window.localStorage.removeItem(CUSTOM_GAS_URL_KEY);
    return;
  }
  if (!isValidGasExecUrl(trimmed)) {
    throw new Error('URL Google Apps Script harus diawali https:// atau http://');
  }
  window.localStorage.setItem(CUSTOM_GAS_URL_KEY, trimmed);
}

export function clearCustomGasApiUrl(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(CUSTOM_GAS_URL_KEY);
}

export function getActiveStoreSlugFromUrl(): string {
  if (typeof window === 'undefined') return 'pusat';
  const params = new URLSearchParams(window.location.search);
  const toko = params.get('toko');
  return toko ? sanitizeSlug(toko) || 'pusat' : 'pusat';
}

export function updateUrlStoreSlug(slug: string): void {
  if (typeof window === 'undefined') return;
  const clean = sanitizeSlug(slug) || 'pusat';
  const url = new URL(window.location.href);
  url.searchParams.set('toko', clean);
  window.history.pushState({}, '', url.toString());
}

async function postToGas<T extends {success: boolean; message?: string}>(
  payload: Record<string, unknown>,
): Promise<T> {
  const gasUrl = getGasApiUrl();
  if (!gasUrl || !isValidGasExecUrl(gasUrl)) {
    throw new Error('URL Google Apps Script (/exec) belum dikonfigurasi.');
  }

  // Send as text/plain to prevent CORS preflight OPTIONS requests on Google Apps Script Web Apps
  const response = await fetch(gasUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Gagal menghubungi server GAS (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as T;
  if (!data || typeof data.success !== 'boolean') {
    throw new Error('Format respons dari Google Apps Script tidak valid.');
  }
  if (!data.success) {
    throw new Error(data.message || 'Permintaan ditolak oleh server Google Apps Script.');
  }
  return data;
}

export async function fetchStorefront(slugToko: string): Promise<StorefrontResponse> {
  const gasUrl = getGasApiUrl();
  if (!gasUrl || !isValidGasExecUrl(gasUrl)) {
    throw new Error('GAS_URL_MISSING');
  }

  const targetUrl = new URL(gasUrl);
  targetUrl.searchParams.set('toko', sanitizeSlug(slugToko) || 'pusat');

  const response = await fetch(targetUrl.toString(), {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`Gagal memuat etalase (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as StorefrontResponse;
  if (!data || !data.success) {
    throw new Error(data?.message || 'Toko tidak ditemukan atau nonaktif.');
  }

  return {
    success: true,
    design: data.design,
    categories: Array.isArray(data.categories) ? data.categories : [],
    products: Array.isArray(data.products) ? data.products : [],
  };
}

export async function loginUser(credentials: AuthCredentials): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'login',
    email: credentials.email.trim(),
    pin: credentials.pin.trim(),
  });
}

export async function fetchDashboardData(auth: AuthCredentials): Promise<DashboardDataResponse> {
  return postToGas<DashboardDataResponse>({
    action: 'get_dashboard_data',
    auth,
  });
}

export async function saveProduct(
  auth: AuthCredentials,
  product: Partial<ProductItem> & {
    kategori: string;
    nama_produk: string;
    deskripsi: string;
    harga_tampil: string;
    gambar_url: string;
  },
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'save_product',
    auth,
    product,
  });
}

export async function deleteProduct(
  auth: AuthCredentials,
  prod_id: string,
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'delete_product',
    auth,
    prod_id,
  });
}

export async function saveStoreDesign(
  auth: AuthCredentials,
  design: StoreDesign,
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'save_design',
    auth,
    design,
  });
}

export async function saveCategory(
  auth: AuthCredentials,
  category: Partial<CategoryItem> & {
    nama_kategori: string;
    ikon_kategori: string;
    deskripsi_singkat: string;
  },
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'save_category',
    auth,
    category,
  });
}

export async function deleteCategory(
  auth: AuthCredentials,
  cat_id: string,
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'delete_category',
    auth,
    cat_id,
  });
}

export async function saveReseller(
  auth: AuthCredentials,
  reseller: Partial<ResellerAccount> & {
    nama: string;
    email: string;
    pin: string;
    slug_toko: string;
    is_active: boolean;
  },
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'save_reseller',
    auth,
    reseller,
  });
}

export async function toggleResellerStatus(
  auth: AuthCredentials,
  user_id: string,
  is_active: boolean,
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'toggle_reseller_status',
    auth,
    user_id,
    is_active,
  });
}

export async function deleteReseller(
  auth: AuthCredentials,
  user_id: string,
): Promise<GenericApiResponse> {
  return postToGas<GenericApiResponse>({
    action: 'delete_reseller',
    auth,
    user_id,
  });
}
