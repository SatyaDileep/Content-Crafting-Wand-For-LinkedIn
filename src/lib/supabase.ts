import type { SupabaseClient } from "@supabase/supabase-js"

/**
 * Optional Supabase integration. The app is local-first: with no env vars set it
 * never loads the Supabase client and behaves exactly as before (localStorage only).
 * Set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY to enable Google sign-in + draft sync.
 * NEVER put the service_role key in a VITE_ variable — it would ship to the browser.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export function supabaseConfigured(): boolean {
  return Boolean(url && anonKey)
}

let clientPromise: Promise<SupabaseClient | null> | undefined

export function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured()) return Promise.resolve(null)
  if (!clientPromise) {
    clientPromise = import("@supabase/supabase-js")
      .then(m => m.createClient(url!, anonKey!, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      }))
      .catch(() => null)
  }
  return clientPromise
}
