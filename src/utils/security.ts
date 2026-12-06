/**
 * Security & formatting utilities for untrusted dynamic URLs, colors, and WhatsApp links.
 */

export function sanitizeHttpUrl(rawUrl: string | undefined | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  // Allow safe relative paths within the app if explicitly starting with '/'
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidGasExecUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeHexColor(rawHex: string | undefined | null, fallback: string): string {
  if (!rawHex || typeof rawHex !== 'string') return fallback;
  const trimmed = rawHex.trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function expandHex(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
    );
  }
  return '#' + clean;
}

/**
 * Computes high-contrast text color (#061109 or #FFFFFF) for buttons filled with a dynamic accent color.
 */
export function getContrastTextColor(hexColor: string): string {
  const validHex = sanitizeHexColor(hexColor, '#4AF626');
  const full = expandHex(validHex).replace('#', '');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.42 ? '#061109' : '#FFFFFF';
}

export function sanitizeWhatsAppNumber(rawPhone: string | undefined | null): string {
  if (!rawPhone || typeof rawPhone !== 'string') return '';
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  return digits;
}

export function buildWhatsAppOrderUrl(phone: string | undefined | null, message: string): string {
  const digits = sanitizeWhatsAppNumber(phone);
  if (!digits) return '';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function parseDisplayPriceToNumber(hargaTampil: string | number | undefined | null): number {
  const raw = String(hargaTampil ?? '');
  const digits = raw.replace(/[^\d]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

/**
 * Formats numbers with Indonesian thousand-dot separators (e.g. 75000 -> "75.000").
 * Preserves non-numeric text such as "Gratis".
 */
export function formatThousandsDots(raw: string | number | undefined | null): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'number') {
    if (Number.isNaN(raw)) return '';
    return Math.round(raw)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  let str = String(raw).trim();
  if (!str) return '';

  // Strip leading "Rp" if used inside numeric input
  str = str.replace(/^rp\s*/i, '');

  // Collapse existing Indonesian thousand separators before re-formatting cleanly
  while (/\d\.\d{3}(?!\d)/.test(str)) {
    str = str.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2');
  }

  // Format every digit sequence with thousand dots
  return str.replace(/\d+/g, (num) => {
    const cleanNum = num.replace(/^0+(?=\d)/, '');
    return cleanNum.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  });
}

/**
 * Formats a product price for display with thousand dots and "Rp " prefix when numeric.
 */
export function formatHargaRupiah(raw: string | number | undefined | null): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw).trim();
  if (!str) return '';

  // If there are no digits at all (e.g. "Gratis", "Hubungi Admin"), return as-is
  if (!/\d/.test(str)) return str;

  const formattedBody = formatThousandsDots(str);
  if (!formattedBody) return '';

  // Avoid double currency if user explicitly used another currency symbol
  if (/^(\$|USD|EUR|SGD|MYR|IDR)/i.test(formattedBody)) {
    return formattedBody;
  }

  return `Rp ${formattedBody}`;
}

export function sanitizeSlug(rawSlug: string): string {
  return rawSlug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}
