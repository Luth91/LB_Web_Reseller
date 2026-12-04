import {
  AuthSession,
  AuthStatusInfo,
  ResellerDatabase,
  safeStr,
} from '../types/reseller';
import { saveDemoDatabase } from './sheetsApi';

const SUPER_ADMIN_DEMO_KEY = 'lb_reseller_demo_super_admin_v1';

interface StoredDemoSuperAdmin {
  email: string;
  passwordHash: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSaltHex(byteLength = 12): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

/**
 * Menghasilkan hash kriptografis salted SHA-256 via Web Crypto API (untuk Mode Demo Lokal).
 */
export async function hashPasswordClient(
  plainPassword: string,
  existingSalt?: string
): Promise<string> {
  const salt = existingSalt || generateSaltHex(12);
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}:${plainPassword}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return `sha256$${salt}$${bytesToHex(new Uint8Array(digest))}`;
}

export async function verifyPasswordClient(
  plainPassword: string,
  storedValue: string | number
): Promise<boolean> {
  const stored = safeStr(storedValue).trim();
  if (!stored) return false;
  if (stored.startsWith('sha256$')) {
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const candidate = await hashPasswordClient(plainPassword, parts[1]);
    return candidate === stored;
  }
  return String(plainPassword) === stored;
}

function loadDemoSuperAdmin(): StoredDemoSuperAdmin | null {
  try {
    const raw = localStorage.getItem(SUPER_ADMIN_DEMO_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDemoSuperAdmin>;
    if (parsed.email && parsed.passwordHash) {
      return { email: parsed.email, passwordHash: parsed.passwordHash };
    }
  } catch {
    // Abaikan
  }
  return null;
}

function saveDemoSuperAdmin(record: StoredDemoSuperAdmin): void {
  try {
    localStorage.setItem(SUPER_ADMIN_DEMO_KEY, JSON.stringify(record));
  } catch {
    // Abaikan
  }
}

export async function checkAuthStatus(
  apiUrl: string,
  useDemoMode: boolean
): Promise<AuthStatusInfo> {
  if (useDemoMode || !apiUrl.trim()) {
    return {
      superAdminConfigured: Boolean(loadDemoSuperAdmin()),
    };
  }

  try {
    const trimmed = apiUrl.trim();
    const sep = trimmed.includes('?') ? '&' : '?';
    const res = await fetch(`${trimmed}${sep}action=authStatus&_t=${Date.now()}`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!res.ok) {
      return { superAdminConfigured: true };
    }
    const json = (await res.json()) as { superAdminConfigured?: boolean };
    return {
      superAdminConfigured: Boolean(json?.superAdminConfigured),
    };
  } catch {
    return { superAdminConfigured: true };
  }
}

async function postAppsScriptAuth(
  apiUrl: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await fetch(apiUrl.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    redirect: 'follow',
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Server merespons status HTTP ${response.status}.`);
  }

  const json = (await response.json()) as Record<string, unknown>;
  return json;
}

export async function claimSuperAdminAccount(params: {
  apiUrl: string;
  useDemoMode: boolean;
  email: string;
  password: string;
}): Promise<{ ok: boolean; session?: AuthSession; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Masukkan email Super Admin yang valid.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password Super Admin minimal 6 karakter.' };
  }

  if (params.useDemoMode || !params.apiUrl.trim()) {
    if (loadDemoSuperAdmin()) {
      return { ok: false, error: 'Super Admin sudah diaktivasi. Silakan login.' };
    }
    const passwordHash = await hashPasswordClient(password);
    saveDemoSuperAdmin({ email, passwordHash });
    return {
      ok: true,
      session: {
        role: 'super_admin',
        email,
      },
    };
  }

  try {
    const json = await postAppsScriptAuth(params.apiUrl, {
      action: 'claimSuperAdmin',
      email,
      password,
    });
    if (!json.ok) {
      return {
        ok: false,
        error: safeStr(json.error, 'Gagal mengaktivasi Super Admin.'),
      };
    }
    return {
      ok: true,
      session: {
        role: 'super_admin',
        email: safeStr(json.email, email),
        sessionToken: safeStr(json.sessionToken),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi Apps Script.',
    };
  }
}

export async function loginSuperAdmin(params: {
  apiUrl: string;
  useDemoMode: boolean;
  email: string;
  password: string;
}): Promise<{ ok: boolean; session?: AuthSession; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (!email || !password) {
    return { ok: false, error: 'Email dan password wajib diisi.' };
  }

  if (params.useDemoMode || !params.apiUrl.trim()) {
    const stored = loadDemoSuperAdmin();
    if (!stored) {
      return { ok: false, error: 'Akun Super Admin belum diaktivasi.' };
    }
    const valid = await verifyPasswordClient(password, stored.passwordHash);
    if (email !== stored.email || !valid) {
      return { ok: false, error: 'Email atau password Super Admin tidak cocok.' };
    }
    return {
      ok: true,
      session: {
        role: 'super_admin',
        email: stored.email,
      },
    };
  }

  try {
    const json = await postAppsScriptAuth(params.apiUrl, {
      action: 'loginSuperAdmin',
      email,
      password,
    });
    if (!json.ok) {
      return {
        ok: false,
        error: safeStr(json.error, 'Email atau password Super Admin salah.'),
      };
    }
    return {
      ok: true,
      session: {
        role: 'super_admin',
        email: safeStr(json.email, email),
        sessionToken: safeStr(json.sessionToken),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server login.',
    };
  }
}

export async function loginTenantAdmin(params: {
  apiUrl: string;
  useDemoMode: boolean;
  identifier: string;
  password: string;
  demoDb: ResellerDatabase;
}): Promise<{ ok: boolean; session?: AuthSession; error?: string }> {
  const identifier = params.identifier.trim().toLowerCase();
  const password = params.password;

  if (!identifier || !password) {
    return { ok: false, error: 'Slug/Email toko dan password wajib diisi.' };
  }

  if (params.useDemoMode || !params.apiUrl.trim()) {
    const matched = params.demoDb.Tenants.find(
      (t) =>
        t.slug.trim().toLowerCase() === identifier ||
        t.email_owner.trim().toLowerCase() === identifier
    );
    if (!matched) {
      return { ok: false, error: 'Akun Admin Toko tidak ditemukan.' };
    }
    if (safeStr(matched.status).toUpperCase() === 'INACTIVE') {
      return {
        ok: false,
        error: 'Akun toko sedang dinonaktifkan oleh Super Admin.',
      };
    }
    const valid = await verifyPasswordClient(password, matched.pin_akses);
    if (!valid) {
      return { ok: false, error: 'Password atau PIN akses toko salah.' };
    }
    return {
      ok: true,
      session: {
        role: 'tenant_admin',
        tenant_id: matched.tenant_id,
        brand_name: matched.brand_name,
        email: matched.email_owner,
      },
    };
  }

  try {
    const json = await postAppsScriptAuth(params.apiUrl, {
      action: 'loginTenantAdmin',
      identifier,
      password,
    });
    if (!json.ok) {
      return {
        ok: false,
        error: safeStr(json.error, 'Slug/Email atau password toko salah.'),
      };
    }
    return {
      ok: true,
      session: {
        role: 'tenant_admin',
        tenant_id: safeStr(json.tenant_id),
        brand_name: safeStr(json.brand_name),
        email: safeStr(json.email),
        sessionToken: safeStr(json.sessionToken),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server login.',
    };
  }
}

export async function changeSuperAdminPassword(params: {
  apiUrl: string;
  useDemoMode: boolean;
  session: AuthSession;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (params.newPassword.length < 6) {
    return { ok: false, error: 'Password baru minimal 6 karakter.' };
  }

  if (params.useDemoMode || !params.apiUrl.trim()) {
    const stored = loadDemoSuperAdmin();
    if (!stored) {
      return { ok: false, error: 'Akun Super Admin belum ditemukan.' };
    }
    const valid = await verifyPasswordClient(params.currentPassword, stored.passwordHash);
    if (!valid) {
      return { ok: false, error: 'Password saat ini tidak sesuai.' };
    }
    const nextHash = await hashPasswordClient(params.newPassword);
    saveDemoSuperAdmin({ ...stored, passwordHash: nextHash });
    return { ok: true };
  }

  try {
    const json = await postAppsScriptAuth(params.apiUrl, {
      action: 'changeSuperAdminPassword',
      sessionToken: params.session.sessionToken,
      currentPassword: params.currentPassword,
      newPassword: params.newPassword,
    });
    if (!json.ok) {
      return { ok: false, error: safeStr(json.error, 'Gagal mengubah password.') };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
    };
  }
}

export async function changeTenantAdminPassword(params: {
  apiUrl: string;
  useDemoMode: boolean;
  session: AuthSession;
  tenantId: string;
  currentPassword: string;
  newPassword: string;
  demoDb: ResellerDatabase;
}): Promise<{ ok: boolean; updatedDemoDb?: ResellerDatabase; error?: string }> {
  if (params.newPassword.length < 4) {
    return { ok: false, error: 'Password baru minimal 4 karakter.' };
  }

  if (params.useDemoMode || !params.apiUrl.trim()) {
    const idx = params.demoDb.Tenants.findIndex(
      (t) => t.tenant_id === params.tenantId
    );
    if (idx === -1) {
      return { ok: false, error: 'Data toko tidak ditemukan.' };
    }
    const target = params.demoDb.Tenants[idx];

    if (params.session.role === 'tenant_admin') {
      const valid = await verifyPasswordClient(
        params.currentPassword,
        target.pin_akses
      );
      if (!valid) {
        return { ok: false, error: 'Password saat ini salah.' };
      }
    }

    const hashed = await hashPasswordClient(params.newPassword);
    const nextTenants = [...params.demoDb.Tenants];
    nextTenants[idx] = { ...target, pin_akses: hashed };
    const nextDb: ResellerDatabase = {
      ...params.demoDb,
      Tenants: nextTenants,
    };
    saveDemoDatabase(nextDb);
    return { ok: true, updatedDemoDb: nextDb };
  }

  try {
    const json = await postAppsScriptAuth(params.apiUrl, {
      action: 'changeTenantPassword',
      sessionToken: params.session.sessionToken,
      tenant_id: params.tenantId,
      currentPassword: params.currentPassword,
      newPassword: params.newPassword,
    });
    if (!json.ok) {
      return { ok: false, error: safeStr(json.error, 'Gagal mengubah password toko.') };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi server.',
    };
  }
}
