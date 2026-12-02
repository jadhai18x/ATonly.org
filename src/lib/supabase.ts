import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const ADMIN_EMAIL = 'toonzajr10@gmail.com';

const RAW_SUPABASE_URL = 'https://qcvcqplubzoqyqfbcgmw.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_hyuaJfUOt6tdGDmjyfDd8w_bGmxNAN4';

export const supabaseUrl = new URL(RAW_SUPABASE_URL).origin;
export const isSupabaseConfigured = true;

export const supabase: SupabaseClient = createClient(supabaseUrl, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function requireSupabase(): SupabaseClient {
  return supabase;
}
