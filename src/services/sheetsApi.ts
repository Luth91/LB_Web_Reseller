import {
  DEFAULT_TENANT_THEME,
  INITIAL_CONTRACT_DATA,
} from '../data/demoData';
import {
  ApiSettingsState,
  BuyerCrmRow,
  CrudAction,
  MasterProductRow,
  ResellerDatabase,
  SheetTabName,
  TenantProductRow,
  TenantRow,
  TenantThemeConfig,
  TestimonialRow,
  safeBool,
  safeStr,
  safeTrim,
} from '../types/reseller';

const STORAGE_KEYS = {
  API_URL: 'lb_reseller_api_url',
  DEMO_MODE: 'lb_reseller_demo_mode',
  DEMO_DB: 'lb_reseller_demo_db_v1',
  THEMES: 'lb_reseller_tenant_themes_v1',
};

function isBlankObjectRow(row: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((k) => safeTrim(row[k]) === '');
}

/**
 * Menormalkan data mentah dari Google Sheets atau Demo JSON agar bebas undefined/null
 * serta membuang baris kerangka kosong ("") dari sheet.
 */
export function normalizeDatabase(raw: Partial<ResellerDatabase> | null | undefined): ResellerDatabase {
  const safeRaw = raw || {};

  const tenantsRaw = Array.isArray(safeRaw.Tenants) ? safeRaw.Tenants : [];
  const masterRaw = Array.isArray(safeRaw.Master_Products) ? safeRaw.Master_Products : [];
  const tenantProductsRaw = Array.isArray(safeRaw.Tenant_Products) ? safeRaw.Tenant_Products : [];
  const buyersRaw = Array.isArray(safeRaw.Buyers_CRM) ? safeRaw.Buyers_CRM : [];
  const testimonialsRaw = Array.isArray(safeRaw.Testimonials) ? safeRaw.Testimonials : [];

  const Tenants: TenantRow[] = tenantsRaw
    .filter((r) => r && !isBlankObjectRow(r as unknown as Record<string, unknown>, ['tenant_id', 'slug', 'brand_name']))
    .map((r, idx) => ({
      tenant_id: safeStr(r.tenant_id),
      slug: safeStr(r.slug),
      email_owner: safeStr(r.email_owner),
      pin_akses: r.pin_akses ?? '',
      brand_name: safeStr(r.brand_name, 'Toko Digital'),
      tagline: safeStr(r.tagline),
      wa_number: r.wa_number ?? '',
      status: safeStr(r.status, 'ACTIVE'),
      expired_at: safeStr(r.expired_at),
      _rowIndex: typeof r._rowIndex === 'number' ? r._rowIndex : idx + 2,
    }));

  const Master_Products: MasterProductRow[] = masterRaw
    .filter((r) => r && !isBlankObjectRow(r as unknown as Record<string, unknown>, ['prod_id', 'nama_produk']))
    .map((r, idx) => ({
      prod_id: safeStr(r.prod_id),
      kategori: safeStr(r.kategori, 'Umum'),
      nama_produk: safeStr(r.nama_produk),
      ikon_url: safeStr(r.ikon_url),
      gdrive_url: safeStr(r.gdrive_url),
      is_active: safeBool(r.is_active, true),
      _rowIndex: typeof r._rowIndex === 'number' ? r._rowIndex : idx + 2,
    }));

  const Tenant_Products: TenantProductRow[] = tenantProductsRaw
    .filter((r) => r && !isBlankObjectRow(r as unknown as Record<string, unknown>, ['custom_id', 'nama_produk', 'tenant_id']))
    .map((r, idx) => ({
      custom_id: safeStr(r.custom_id),
      tenant_id: safeStr(r.tenant_id),
      kategori: safeStr(r.kategori, 'Produk Custom'),
      nama_produk: safeStr(r.nama_produk),
      gdrive_url: safeStr(r.gdrive_url),
      harga: r.harga ?? '',
      _rowIndex: typeof r._rowIndex === 'number' ? r._rowIndex : idx + 2,
    }));

  const Buyers_CRM: BuyerCrmRow[] = buyersRaw
    .filter((r) => r && !isBlankObjectRow(r as unknown as Record<string, unknown>, ['trx_id', 'email_pembeli', 'token_akses']))
    .map((r, idx) => ({
      trx_id: safeStr(r.trx_id),
      tenant_id: safeStr(r.tenant_id),
      email_pembeli: safeStr(r.email_pembeli),
      prod_id: safeStr(r.prod_id),
      token_akses: safeStr(r.token_akses),
      created_at: safeStr(r.created_at),
      _rowIndex: typeof r._rowIndex === 'number' ? r._rowIndex : idx + 2,
    }));

  const Testimonials: TestimonialRow[] = testimonialsRaw
    .filter((r) => r && !isBlankObjectRow(r as unknown as Record<string, unknown>, ['testi_id', 'nama_pembeli', 'isi_testimoni']))
    .map((r, idx) => ({
      testi_id: safeStr(r.testi_id),
      tenant_id: safeStr(r.tenant_id),
      nama_pembeli: safeStr(r.nama_pembeli),
      isi_testimoni: safeStr(r.isi_testimoni),
      tanggal: safeStr(r.tanggal),
      _rowIndex: typeof r._rowIndex === 'number' ? r._rowIndex : idx + 2,
    }));

  return {
    Tenants,
    Master_Products,
    Tenant_Products,
    Buyers_CRM,
    Testimonials,
  };
}

export function loadApiSettings(): ApiSettingsState {
  try {
    const apiUrl = localStorage.getItem(STORAGE_KEYS.API_URL) || '';
    const rawDemo = localStorage.getItem(STORAGE_KEYS.DEMO_MODE);
    const useDemoMode = rawDemo === null ? !apiUrl : rawDemo === 'true' || !apiUrl;
    return {
      apiUrl,
      useDemoMode,
    };
  } catch {
    return { apiUrl: '', useDemoMode: true };
  }
}

export function saveApiSettings(apiUrl: string, useDemoMode: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.API_URL, apiUrl.trim());
    localStorage.setItem(STORAGE_KEYS.DEMO_MODE, String(useDemoMode));
  } catch {
    // Abaikan error kuota storage
  }
}

export function loadDemoDatabase(): ResellerDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DEMO_DB);
    if (raw) {
      return normalizeDatabase(JSON.parse(raw) as Partial<ResellerDatabase>);
    }
  } catch {
    // Fallback ke data awal
  }
  const normalized = normalizeDatabase(INITIAL_CONTRACT_DATA);
  saveDemoDatabase(normalized);
  return normalized;
}

export function saveDemoDatabase(db: ResellerDatabase): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DEMO_DB, JSON.stringify(db));
  } catch {
    // Abaikan error kuota storage
  }
}

export function resetDemoDatabase(): ResellerDatabase {
  const normalized = normalizeDatabase(INITIAL_CONTRACT_DATA);
  saveDemoDatabase(normalized);
  return normalized;
}

export function loadAllTenantThemes(): Record<string, TenantThemeConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEMES);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, TenantThemeConfig>;
      return parsed && typeof parsed === 'object' ? parsed : {};
    }
  } catch {
    // Abaikan
  }
  return {};
}

export function getTenantTheme(
  themesMap: Record<string, TenantThemeConfig>,
  tenantId: string
): TenantThemeConfig {
  return themesMap[tenantId] || DEFAULT_TENANT_THEME;
}

export function saveTenantTheme(
  tenantId: string,
  theme: TenantThemeConfig
): Record<string, TenantThemeConfig> {
  const current = loadAllTenantThemes();
  const next = {
    ...current,
    [tenantId]: theme,
  };
  try {
    localStorage.setItem(STORAGE_KEYS.THEMES, JSON.stringify(next));
  } catch {
    // Abaikan
  }
  return next;
}

function buildGetUrl(baseUrl: string, action: string): string {
  const trimmed = baseUrl.trim();
  const separator = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${separator}action=${encodeURIComponent(action)}&_t=${Date.now()}`;
}

export async function testAppsScriptConnection(apiUrl: string): Promise<{
  ok: boolean;
  message: string;
  counts?: Record<SheetTabName, number>;
}> {
  const trimmed = apiUrl.trim();
  if (!trimmed) {
    return { ok: false, message: 'URL Web App Google Apps Script belum diisi.' };
  }
  if (!trimmed.startsWith('https://')) {
    return {
      ok: false,
      message: 'URL harus diawali https:// (contoh: https://script.google.com/macros/s/.../exec).',
    };
  }

  try {
    const response = await fetch(buildGetUrl(trimmed, 'getAllData'), {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `Server merespons status HTTP ${response.status}. Pastikan deployment Web App diatur "Who has access: Anyone".`,
      };
    }

    const json = (await response.json()) as Partial<ResellerDatabase> & {
      ok?: boolean;
      error?: string;
    };

    if (json && json.ok === false && json.error) {
      return { ok: false, message: `Error Apps Script: ${json.error}` };
    }

    const expectedKeys: SheetTabName[] = [
      'Tenants',
      'Master_Products',
      'Tenant_Products',
      'Buyers_CRM',
      'Testimonials',
    ];
    const hasContract = expectedKeys.some((k) => Array.isArray(json[k]));
    if (!hasContract) {
      return {
        ok: false,
        message:
          'Format JSON tidak sesuai kontrak LB_Web_Reseller. Pastikan Code.gs terbaru sudah di-deploy.',
      };
    }

    const normalized = normalizeDatabase(json);
    return {
      ok: true,
      message: 'Koneksi berhasil! Kontrak 5 tab Google Sheets tervalidasi.',
      counts: {
        Tenants: normalized.Tenants.length,
        Master_Products: normalized.Master_Products.length,
        Tenant_Products: normalized.Tenant_Products.length,
        Buyers_CRM: normalized.Buyers_CRM.length,
        Testimonials: normalized.Testimonials.length,
      },
    };
  } catch (err) {
    return {
      ok: false,
      message: `Gagal terhubung ke Apps Script: ${
        err instanceof Error ? err.message : 'Periksa URL dan izin akses Anyone.'
      }`,
    };
  }
}

export async function fetchAllDataFromSheets(apiUrl: string): Promise<ResellerDatabase> {
  const response = await fetch(buildGetUrl(apiUrl, 'getAllData'), {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} saat membaca data dari Google Sheets.`);
  }

  const json = (await response.json()) as Partial<ResellerDatabase> & {
    ok?: boolean;
    error?: string;
  };

  if (json && json.ok === false && json.error) {
    throw new Error(json.error);
  }

  return normalizeDatabase(json);
}

const SHEET_PRIMARY_KEYS: Record<SheetTabName, string> = {
  Tenants: 'tenant_id',
  Master_Products: 'prod_id',
  Tenant_Products: 'custom_id',
  Buyers_CRM: 'trx_id',
  Testimonials: 'testi_id',
};

import { hashPasswordClient } from './authService';
import { AuthSession } from '../types/reseller';

/**
 * Mutasi CRUD:
 * - Jika Mode Demo Lokal aktif: simpan langsung ke localStorage dengan validasi peran & hash password.
 * - Jika Mode Live Google Sheets aktif: kirim POST dengan text/plain;charset=utf-8 agar bebas CORS preflight.
 */
export async function mutateSheetRow<T extends Record<string, unknown>>(params: {
  apiUrl: string;
  useDemoMode: boolean;
  sheet: SheetTabName;
  action: CrudAction;
  data: T;
  rowIndex?: number;
  currentDemoDb: ResellerDatabase;
  session?: AuthSession | null;
}): Promise<{ ok: boolean; updatedDemoDb?: ResellerDatabase; error?: string }> {
  const { apiUrl, useDemoMode, sheet, action, data, rowIndex, currentDemoDb, session } = params;

  if (!session) {
    return { ok: false, error: 'Anda harus login terlebih dahulu untuk mengubah data.' };
  }

  // Cek otorisasi peran pada sisi client sebelum mengirim mutasi
  if (session.role === 'tenant_admin') {
    if (sheet === 'Master_Products') {
      return {
        ok: false,
        error: 'Hanya Super Admin yang berhak mengelola Master_Products.',
      };
    }
    if (sheet === 'Tenants') {
      if (action !== 'update' || safeStr(data.tenant_id) !== safeStr(session.tenant_id)) {
        return {
          ok: false,
          error: 'Admin Toko hanya dapat memperbarui profil tokonya sendiri.',
        };
      }
    } else if (safeStr(data.tenant_id) !== safeStr(session.tenant_id)) {
      return {
        ok: false,
        error: 'Admin Toko hanya dapat mengelola data milik tokonya sendiri.',
      };
    }
  }

  if (useDemoMode || !apiUrl.trim()) {
    const nextDb: ResellerDatabase = {
      Tenants: [...currentDemoDb.Tenants],
      Master_Products: [...currentDemoDb.Master_Products],
      Tenant_Products: [...currentDemoDb.Tenant_Products],
      Buyers_CRM: [...currentDemoDb.Buyers_CRM],
      Testimonials: [...currentDemoDb.Testimonials],
    };

    const list = nextDb[sheet] as unknown as Array<Record<string, unknown>>;
    const pkKey = SHEET_PRIMARY_KEYS[sheet];
    const preparedData: Record<string, unknown> = { ...data };

    if (sheet === 'Tenants' && (action === 'create' || action === 'update')) {
      const rawPin = safeStr(preparedData.pin_akses).trim();
      if (rawPin && rawPin !== '******' && !rawPin.startsWith('sha256$')) {
        preparedData.pin_akses = await hashPasswordClient(rawPin);
      } else if (action === 'update') {
        delete preparedData.pin_akses;
      }
    }

    if (action === 'create') {
      const nextRowIdx =
        list.reduce((max, item) => Math.max(max, Number(item._rowIndex || 1)), 1) + 1;
      list.push({ ...preparedData, _rowIndex: nextRowIdx });
    } else if (action === 'update') {
      const idx = list.findIndex(
        (item) =>
          (rowIndex && item._rowIndex === rowIndex) ||
          (preparedData[pkKey] && safeStr(item[pkKey]) === safeStr(preparedData[pkKey]))
      );
      if (idx === -1) {
        return { ok: false, error: `Data tidak ditemukan pada tab ${sheet}.` };
      }
      list[idx] = { ...list[idx], ...preparedData };
    } else if (action === 'delete') {
      const idx = list.findIndex(
        (item) =>
          (rowIndex && item._rowIndex === rowIndex) ||
          (preparedData[pkKey] && safeStr(item[pkKey]) === safeStr(preparedData[pkKey]))
      );
      if (idx === -1) {
        return { ok: false, error: `Data tidak ditemukan untuk dihapus pada tab ${sheet}.` };
      }
      list.splice(idx, 1);
    }

    const normalized = normalizeDatabase(nextDb);
    saveDemoDatabase(normalized);
    return { ok: true, updatedDemoDb: normalized };
  }

  // Wajib gunakan text/plain;charset=utf-8 agar tidak memicu preflight OPTIONS CORS di Google Apps Script
  try {
    const response = await fetch(apiUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      redirect: 'follow',
      body: JSON.stringify({
        action,
        sheet,
        _rowIndex: rowIndex ?? data._rowIndex,
        sessionToken: session.sessionToken,
        data,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Gagal menyimpan ke Google Sheets (HTTP ${response.status}).`,
      };
    }

    const result = (await response.json()) as { ok?: boolean; error?: string };
    if (result && result.ok === false) {
      return { ok: false, error: result.error || 'Terjadi kesalahan pada Apps Script.' };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim data ke Google Apps Script.',
    };
  }
}
