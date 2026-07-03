import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * true quando as variáveis NEXT_PUBLIC_SUPABASE_* estão configuradas.
 * Sem elas o app roda em MODO LOCAL (localStorage, sem login).
 */
export const cloudEnabled = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

let client: SupabaseClient | null = null;

/** Cliente Supabase singleton (null em modo local) */
export function getSupabase(): SupabaseClient | null {
  if (!cloudEnabled) return null;
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return client;
}
