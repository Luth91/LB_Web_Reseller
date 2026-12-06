export type UserRole = 'RESELLER' | 'SUPER_ADMIN';

export interface StoreDesign {
  slug_toko: string;
  nama_toko: string;
  tagline: string;
  warna_utama: string;
  warna_aksen: string;
  logo_url: string;
  background_url: string;
  no_whatsapp: string;
}

export interface CategoryItem {
  cat_id: string;
  nama_kategori: string;
  ikon_kategori: string;
  deskripsi_singkat: string;
}

export interface ProductItem {
  prod_id: string;
  owner_role: UserRole;
  owner_slug: string;
  kategori: string;
  nama_produk: string;
  deskripsi: string;
  harga_tampil: string;
  gambar_url: string;
}

export interface StorefrontResponse {
  success: boolean;
  message?: string;
  design: StoreDesign;
  categories: CategoryItem[];
  products: ProductItem[];
}

export interface AuthUser {
  user_id: string;
  nama: string;
  email: string;
  role: UserRole;
  slug_toko: string;
  is_active: boolean;
}

export interface AuthCredentials {
  email: string;
  pin: string;
}

export interface ResellerAccount {
  user_id: string;
  nama: string;
  email: string;
  pin: string;
  slug_toko: string;
  is_active: boolean;
  created_at?: string;
}

export interface DashboardDataResponse {
  success: boolean;
  message?: string;
  design: StoreDesign;
  categories: CategoryItem[];
  products: ProductItem[];
  resellers?: ResellerAccount[];
}

export interface GenericApiResponse {
  success: boolean;
  message?: string;
  user?: AuthUser;
  product?: ProductItem;
  category?: CategoryItem;
  reseller?: ResellerAccount;
  design?: StoreDesign;
}

export type AppView = 'storefront' | 'login' | 'dashboard';
export type DashboardTab = 'products' | 'design' | 'categories' | 'resellers';
