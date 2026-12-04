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
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = key.trim();
  const winEnv = typeof window !== 'undefined' ? window.__SUPABASE_ENV__ : undefined;
  const winUrl =
    typeof winEnv?.SUPABASE_URL === 'string'
      ? winEnv.SUPABASE_URL.trim().replace(/\/+$/, '')
      : '';
  const winKey =
    typeof winEnv?.SUPABASE_ANON_KEY === 'string'
      ? winEnv.SUPABASE_ANON_KEY.trim()
      : '';
  if (winEnv?.sb && winUrl === cleanUrl && winKey === cleanKey) {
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
    return window.supabase.createClient(cleanUrl, cleanKey, clientOptions);
  }
  return createBundledClient(cleanUrl, cleanKey, clientOptions);
}

const UNCONFIGURED_MSG =
  'ยังไม่ได้ตั้งค่า SUPABASE_URL และ SUPABASE_ANON_KEY ในไฟล์ index.html หรือ src/lib/supabase.ts';

function createUnconfiguredClient(): SupabaseClient {
  const authError = { message: UNCONFIGURED_MSG };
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
      upsert: async () => ({ data: null, error: authError }),
      update: () => ({
        eq: async () => ({ data: null, error: authError }),
      }),
    }),
  } as unknown as SupabaseClient;
}

export const sb: SupabaseClient = isSupabaseConfigured
  ? createCdnOrBundledClient(resolved.url, resolved.anonKey)
  : createUnconfiguredClient();

export function requireSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error(UNCONFIGURED_MSG);
  }
  return sb;
}

/**
 * แปลงชื่อผู้ใช้เป็นอีเมลมาตรฐานก่อนส่งเข้า sb.auth.signUp() และ sb.auth.signInWithPassword()
 * เช่น "bank123" -> "bank123@gmail.com" (ตัดช่องว่างทั้งหมดและแปลงเป็นตัวพิมพ์เล็ก)
 */
export function resolveAuthEmailFromIdentifier(rawIdentifier: string): {
  email: string;
  username: string;
  isSyntheticEmail: boolean;
} {
  const compact = rawIdentifier.trim().replace(/\s+/g, '');
  if (!compact) {
    return { email: '', username: '', isSyntheticEmail: false };
  }

  if (compact.includes('@')) {
    const cleanEmail = compact.toLowerCase();
    const localName = cleanEmail.split('@')[0] || 'farmer';
    return {
      email: cleanEmail,
      username: localName,
      isSyntheticEmail: false,
    };
  }

  const normalizedLower = compact.toLowerCase();
  return {
    email: `${normalizedLower}@gmail.com`,
    username: compact,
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
    emailLower === 'admin@gmail.com' ||
    emailLower === 'admin@farmgame.local' ||
    emailLower === ADMIN_EMAIL.toLowerCase()
  );
}
