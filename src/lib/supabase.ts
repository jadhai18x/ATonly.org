// ============================================================================
// จุดตั้งค่าเชื่อมต่อ Supabase (นำ URL และ Anon Key จาก Supabase Dashboard มาวางที่นี่
// หรือวางใน <script> ด้านบนของไฟล์ index.html)
// ============================================================================
const SUPABASE_URL = 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

import { createClient as createBundledClient, SupabaseClient } from '@supabase/supabase-js';

export const ADMIN_EMAIL = 'toonzajr10@gmail.com';
export const PLAYER_SAVES_TABLE = 'player_saves';

declare global {
  interface Window {
    __SUPABASE_ENV__?: {
      SUPABASE_URL?: string;
      SUPABASE_ANON_KEY?: string;
      sb?: SupabaseClient | null;
    };
    supabase?: {
      createClient: (
        url: string,
        key: string,
        options?: Record<string, unknown>
      ) => SupabaseClient;
    };
  }
}

function isPlaceholderOrTruncated(val: string, placeholder: string): boolean {
  const v = val.trim();
  return !v || v === placeholder || v.endsWith('...');
}

function pickConfiguredValue(primary: string, fallback: string, placeholder: string): string {
  const p = primary.trim();
  const f = fallback.trim();
  if (!isPlaceholderOrTruncated(p, placeholder)) return p;
  if (!isPlaceholderOrTruncated(f, placeholder)) return f;
  if (p && p !== placeholder) return p;
  if (f && f !== placeholder) return f;
  return '';
}

function resolveSupabaseCredentials(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const winEnv = typeof window !== 'undefined' ? window.__SUPABASE_ENV__ : undefined;
  const rawUrl = pickConfiguredValue(
    winEnv?.SUPABASE_URL ?? '',
    SUPABASE_URL,
    'YOUR_SUPABASE_URL'
  );
  const rawKey = pickConfiguredValue(
    winEnv?.SUPABASE_ANON_KEY ?? '',
    SUPABASE_ANON_KEY,
    'YOUR_SUPABASE_ANON_KEY'
  );

  if (!rawUrl || !rawKey) {
    return { url: '', anonKey: '', configured: false };
  }

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { url: '', anonKey: '', configured: false };
    }
    return {
      url: parsed.origin,
      anonKey: rawKey,
      configured: true,
    };
  } catch {
    return { url: '', anonKey: '', configured: false };
  }
}

const resolved = resolveSupabaseCredentials();

export const supabaseUrl = resolved.url;
export const isSupabaseConfigured = resolved.configured;

function createCdnOrBundledClient(url: string, key: string): SupabaseClient {
  const winEnv = typeof window !== 'undefined' ? window.__SUPABASE_ENV__ : undefined;
  if (
    winEnv?.sb &&
    winEnv.SUPABASE_URL === url &&
    winEnv.SUPABASE_ANON_KEY === key
  ) {
    return winEnv.sb;
  }

  const clientOptions = {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  };

  if (typeof window !== 'undefined' && typeof window.supabase?.createClient === 'function') {
    return window.supabase.createClient(url, key, clientOptions);
  }
  return createBundledClient(url, key, clientOptions);
}

const UNCONFIGURED_MSG = 'Failed to fetch (Supabase credentials not configured)';

function createSafeUnconfiguredClient(): SupabaseClient {
  const authError = { message: UNCONFIGURED_MSG, name: 'AuthRetryableFetchError', status: 0 };
  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: {
          subscription: {
            unsubscribe: () => {},
          },
        },
      }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: authError }),
      signUp: async () => ({ data: { user: null, session: null }, error: authError }),
      signOut: async () => ({ error: null }),
      resend: async () => ({ data: { user: null, session: null }, error: authError }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: authError }),
        }),
        then: undefined,
      }),
      upsert: () => ({
        select: () => ({
          single: async () => ({ data: null, error: authError }),
        }),
      }),
      update: () => ({
        eq: async () => ({ data: null, error: authError }),
      }),
    }),
  } as unknown as SupabaseClient;
}

export const sb: SupabaseClient = isSupabaseConfigured
  ? createCdnOrBundledClient(resolved.url, resolved.anonKey)
  : createSafeUnconfiguredClient();

// --- Auto-Fallback Local Preview Mode State ---
let localPreviewMode = false;
const previewModeListeners = new Set<(enabled: boolean) => void>();

export function isLocalPreviewMode(): boolean {
  return localPreviewMode;
}

export function setLocalPreviewMode(enabled: boolean): void {
  if (localPreviewMode === enabled) return;
  localPreviewMode = enabled;
  previewModeListeners.forEach((listener) => listener(enabled));
}

export function subscribeLocalPreviewMode(listener: (enabled: boolean) => void): () => void {
  previewModeListeners.add(listener);
  return () => {
    previewModeListeners.delete(listener);
  };
}

/**
 * Detects network/sandbox failures (e.g., TypeError: Failed to fetch in AI Studio Preview Sandbox,
 * AuthRetryableFetchError, offline network, or unreachable placeholder endpoint).
 */
export function isNetworkOrFetchError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof TypeError) {
    return true;
  }
  const obj = typeof err === 'object' ? (err as Record<string, unknown>) : null;
  const name = obj && typeof obj.name === 'string' ? obj.name : '';
  const status = obj && typeof obj.status === 'number' ? obj.status : null;
  const message =
    err instanceof Error
      ? err.message
      : obj && typeof obj.message === 'string'
      ? obj.message
      : typeof err === 'string'
      ? err
      : '';

  const lower = message.toLowerCase();
  if (name === 'AuthRetryableFetchError') return true;
  if (status === 0) return true;
  return (
    lower.includes('failed to fetch') ||
    lower.includes('fetch failed') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed') ||
    lower.includes('err_name_not_resolved') ||
    lower.includes('err_internet_disconnected') ||
    lower.includes('err_connection') ||
    lower.includes('typeerror: fetch')
  );
}

/**
 * Convert a bare Username (e.g. "user" or "ADMIN") into a valid synthetic email
 * ("user@farmgame.com" / "admin@farmgame.com") while preserving real emails as-is.
 */
export function resolveAuthEmailFromIdentifier(rawIdentifier: string): {
  email: string;
  username: string;
  isSyntheticEmail: boolean;
} {
  const trimmed = rawIdentifier.trim();
  if (!trimmed) {
    return { email: '', username: '', isSyntheticEmail: false };
  }

  if (trimmed.includes('@')) {
    const cleanEmail = trimmed.toLowerCase();
    const localName = cleanEmail.split('@')[0] || 'farmer';
    return {
      email: cleanEmail,
      username: localName,
      isSyntheticEmail: false,
    };
  }

  const asciiSlug = trimmed
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9._-]/g, '');

  const localPart =
    asciiSlug.length >= 2
      ? asciiSlug
      : `u_${Array.from(trimmed)
          .map((ch) => ch.codePointAt(0)?.toString(16) ?? '')
          .join('')
          .slice(0, 24)}`;

  return {
    email: `${localPart}@farmgame.com`,
    username: trimmed,
    isSyntheticEmail: true,
  };
}

export function isAdminAccountUser(user: {
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): boolean {
  const metaUsername =
    typeof user.user_metadata?.username === 'string'
      ? user.user_metadata.username.trim().toUpperCase()
      : '';
  const emailLower = (user.email ?? '').trim().toLowerCase();
  return (
    metaUsername === 'ADMIN' ||
    emailLower === 'admin@farmgame.com' ||
    emailLower === ADMIN_EMAIL.toLowerCase()
  );
}
