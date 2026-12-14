import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  getSupabaseConfig,
  getSupabaseServiceRoleKey,
  isSupabaseConfigured,
} from "./config";

export async function createServerSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const cookieStore = await cookies();
  const { url, anonKey } = getSupabaseConfig();
  const effectiveKey = anonKey || getSupabaseServiceRoleKey();
  if (!effectiveKey) return null;

  return createServerClient(url, effectiveKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options: CookieOptions;
        }[]
      ) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where setting cookies is ignored.
        }
      },
    },
  });
}

/**
 * Server-only privileged Supabase client (uses SUPABASE_SERVICE_ROLE_KEY when set).
 * Always verify getAdminSession() / getMemberSession() before calling this in API routes!
 * Falls back to cookie-scoped createServerSupabaseClient() if no service role key is set.
 */
export async function createAdminSupabaseClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const { url } = getSupabaseConfig();
  const serviceKey = getSupabaseServiceRoleKey();
  if (serviceKey) {
    return createSupabaseJsClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return createServerSupabaseClient();
}
