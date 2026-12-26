import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function stripQuotes(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const supabaseUrl = stripQuotes(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabasePublishableKey = stripQuotes(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
);

const hasValidConfig = Boolean(
  isValidHttpUrl(supabaseUrl) &&
    supabasePublishableKey &&
    !supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !supabasePublishableKey.includes('YOUR_SUPABASE_') &&
    !supabasePublishableKey.startsWith('MY_')
);

function initSupabaseClient(): SupabaseClient | null {
  if (!hasValidConfig) return null;
  try {
    return createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Supabase client disabled due to invalid configuration:', err);
    return null;
  }
}

export const supabase: SupabaseClient | null = initSupabaseClient();
export const isSupabaseConfigured = supabase !== null;

export async function callFunction<T>(
  functionName: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    query?: Record<string, string | number | undefined>;
    accessToken?: string | null;
  } = {}
): Promise<T> {
  const params = new URLSearchParams();
  if (options.query) {
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
  }
  const qs = params.toString();
  const url = `/.netlify/functions/${functionName}${qs ? `?${qs}` : ''}`;

  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.accessToken) {
    headers['Authorization'] = `Bearer ${options.accessToken}`;
  }

  const response = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : null) || 'Request could not be completed.';
    throw new Error(message);
  }

  return payload as T;
}
