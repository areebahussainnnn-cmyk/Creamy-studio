import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface BusinessSettingsRow {
  id: number;
  store_name: string;
  tagline: string;
  currency: string;
  currency_symbol: string;
  delivery_fee: number;
  min_delivery_subtotal: number;
  discount_enabled: boolean;
  discount_threshold: number;
  discount_rate: number;
}

export const DEFAULT_SETTINGS: BusinessSettingsRow = {
  id: 1,
  store_name: 'Creamy Studio',
  tagline: 'A Little Scoop of Happiness!',
  currency: 'PKR',
  currency_symbol: 'Rs.',
  delivery_fee: 0,
  min_delivery_subtotal: 250,
  discount_enabled: true,
  discount_threshold: 5000,
  discount_rate: 0.1,
};

export function getServiceClient(): SupabaseClient {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error('Server Supabase configuration is missing.');
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function getAllowedOrigin(requestOrigin: string | null): string | null {
  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (!requestOrigin) return null;
  if (envOrigins.includes(requestOrigin)) return requestOrigin;

  try {
    const parsed = new URL(requestOrigin);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.netlify.app') ||
      parsed.hostname.endsWith('.run.app')
    ) {
      return requestOrigin;
    }
  } catch {
    return null;
  }
  return null;
}

export function jsonResponse(
  status: number,
  body: unknown,
  requestOrigin: string | null = null
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };
  const allowedOrigin = getAllowedOrigin(requestOrigin);
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, PUT, DELETE, OPTIONS';
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function optionsResponse(requestOrigin: string | null): Response {
  const headers: Record<string, string> = {};
  const allowedOrigin = getAllowedOrigin(requestOrigin);
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, PUT, DELETE, OPTIONS';
  }
  return new Response(null, { status: 204, headers });
}

export async function getAuthenticatedUser(
  req: Request,
  supabase: SupabaseClient
): Promise<{ id: string; email?: string; role: string } | null> {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email,
    role: profile?.role || 'customer',
  };
}

export async function requireAdmin(
  req: Request,
  supabase: SupabaseClient
): Promise<{ ok: true; user: { id: string; email?: string; role: string } } | { ok: false; status: number; message: string }> {
  const user = await getAuthenticatedUser(req, supabase);
  if (!user) {
    return { ok: false, status: 401, message: 'Authentication required.' };
  }
  if (user.role !== 'admin') {
    return { ok: false, status: 403, message: 'Administrator privileges required.' };
  }
  return { ok: true, user };
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Authoritative financial calculation rules:
 * - Subtotal = sum(unitPrice * quantity)
 * - Discount applies ONLY when subtotal is STRICTLY GREATER than threshold (Rs. 5,000 does NOT qualify)
 * - Minimum subtotal applies ONLY to delivery orders (default Rs. 250); pickup has no minimum
 * - Final total = subtotal - discount + deliveryFee
 */
export function computeOrderTotals(params: {
  subtotal: number;
  fulfillmentType: 'delivery' | 'pickup';
  settings: BusinessSettingsRow;
}) {
  const subtotal = roundCurrency(params.subtotal);
  const threshold = Number(params.settings.discount_threshold);
  const configuredRate = Number(params.settings.discount_rate);
  const qualifiesForDiscount =
    params.settings.discount_enabled && subtotal > threshold;

  const discountRate = qualifiesForDiscount ? configuredRate : 0;
  const discountAmount = qualifiesForDiscount
    ? roundCurrency(subtotal * configuredRate)
    : 0;

  const deliveryFee =
    params.fulfillmentType === 'delivery'
      ? roundCurrency(Number(params.settings.delivery_fee || 0))
      : 0;

  const totalAmount = roundCurrency(subtotal - discountAmount + deliveryFee);

  return {
    subtotal,
    qualifiesForDiscount,
    discountRate,
    discountAmount,
    deliveryFee,
    totalAmount,
  };
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

export function generateOrderNumber(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const randomBytes = new Uint8Array(4);
  crypto.getRandomValues(randomBytes);
  for (let i = 0; i < 4; i++) {
    suffix += chars[randomBytes[i] % chars.length];
  }
  return `CS-${yy}${mm}${dd}-${suffix}`;
}
