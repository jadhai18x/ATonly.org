import { Session, User } from '@supabase/supabase-js';

const LOCAL_USERS_KEY = 'farm25d_preview_local_users_v1';
const LOCAL_SESSION_KEY = 'farm25d_preview_local_session_v1';
const LOCAL_SAVES_KEY = 'farm25d_preview_player_saves_v1';

interface StoredLocalUserRecord {
  id: string;
  email: string;
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface LocalPlayerSaveRecord {
  user_id: string;
  has_character: boolean;
  game_data: Record<string, unknown>;
  updated_at: string;
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}_${Math.random().toString(16).slice(2)}`;
}

function generateUserId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `local-${crypto.randomUUID()}`;
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic mixing when subtle crypto is unavailable in non-secure contexts
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function toSupabaseCompatibleUser(record: {
  id: string;
  email: string;
  username: string;
  createdAt: string;
}): User {
  return {
    id: record.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: record.email,
    email_confirmed_at: record.createdAt,
    confirmed_at: record.createdAt,
    created_at: record.createdAt,
    updated_at: record.createdAt,
    app_metadata: { provider: 'local-preview', providers: ['local-preview'] },
    user_metadata: { username: record.username },
    identities: [],
  } as unknown as User;
}

function createLocalSession(user: User): Session {
  return {
    access_token: 'local-preview-access-token',
    refresh_token: 'local-preview-refresh-token',
    expires_in: 3600 * 24 * 30,
    expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 30,
    token_type: 'bearer',
    user,
  };
}

export function getLocalSession(): Session | null {
  const stored = readJson<{ user: User } | null>(LOCAL_SESSION_KEY, null);
  if (!stored || !stored.user || typeof stored.user.id !== 'string') return null;
  return createLocalSession(stored.user);
}

export function clearLocalSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function localSignUp(
  email: string,
  password: string,
  username: string
): Promise<{ user: User; session: Session }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim() || cleanEmail.split('@')[0] || 'farmer';
  const users = readJson<StoredLocalUserRecord[]>(LOCAL_USERS_KEY, []);

  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error('ชื่อผู้ใช้หรืออีเมลนี้ถูกสมัครไว้แล้ว กรุณาสลับไปหน้า "เข้าสู่ระบบ"');
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const createdAt = new Date().toISOString();
  const newRecord: StoredLocalUserRecord = {
    id: generateUserId(),
    email: cleanEmail,
    username: cleanUsername,
    salt,
    passwordHash,
    createdAt,
  };

  writeJson(LOCAL_USERS_KEY, [...users, newRecord]);

  const user = toSupabaseCompatibleUser(newRecord);
  const session = createLocalSession(user);
  writeJson(LOCAL_SESSION_KEY, { user });
  return { user, session };
}

export async function localSignInWithPassword(
  email: string,
  password: string
): Promise<{ user: User; session: Session }> {
  const cleanEmail = email.trim().toLowerCase();
  const users = readJson<StoredLocalUserRecord[]>(LOCAL_USERS_KEY, []);
  const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

  if (!found) {
    throw new Error(
      'ไม่พบบัญชีนี้ในโหมดทดสอบออฟไลน์ (กรุณากดแท็บ "สมัครสมาชิก" เพื่อสร้างไอดีทดสอบก่อน)'
    );
  }

  const candidateHash = await hashPassword(password, found.salt);
  if (candidateHash !== found.passwordHash) {
    throw new Error('ชื่อผู้ใช้/อีเมล หรือรหัสผ่านไม่ถูกต้อง');
  }

  const user = toSupabaseCompatibleUser(found);
  const session = createLocalSession(user);
  writeJson(LOCAL_SESSION_KEY, { user });
  return { user, session };
}

export function getLocalPlayerSave(userId: string): LocalPlayerSaveRecord | null {
  const map = readJson<Record<string, LocalPlayerSaveRecord>>(LOCAL_SAVES_KEY, {});
  return map[userId] ?? null;
}

export function upsertLocalPlayerSave(record: LocalPlayerSaveRecord): void {
  const map = readJson<Record<string, LocalPlayerSaveRecord>>(LOCAL_SAVES_KEY, {});
  map[record.user_id] = record;
  writeJson(LOCAL_SAVES_KEY, map);
}

export function getAllLocalPlayerSaves(): LocalPlayerSaveRecord[] {
  const map = readJson<Record<string, LocalPlayerSaveRecord>>(LOCAL_SAVES_KEY, {});
  return Object.values(map);
}
