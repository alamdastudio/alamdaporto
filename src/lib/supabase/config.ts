function findEnvBySuffix(suffixes: string[]): string {
  for (const suffix of suffixes) {
    const direct = (process.env[suffix] || "").trim();
    if (direct) return direct;
  }
  for (const [key, rawVal] of Object.entries(process.env)) {
    const val = (rawVal || "").trim();
    if (!val) continue;
    for (const suffix of suffixes) {
      if (key.endsWith(`_${suffix}`)) {
        return val;
      }
    }
  }
  return "";
}

export function getSupabaseConfig() {
  const url = findEnvBySuffix([
    "NEXT_PUBLIC_SUPABASE_URL",
    "SUPABASE_URL",
  ]).replace(/\/+$/, "");

  const anonKey = findEnvBySuffix([
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY",
    "SUPABASE_ANON_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_PUBLISHABLE_DEFAULT_KEY",
  ]);

  return { url, anonKey };
}

export function getSupabaseServiceRoleKey(): string {
  return findEnvBySuffix([
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_SECRET_KEY",
  ]);
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabaseConfig();
  const serviceKey = getSupabaseServiceRoleKey();
  const key = anonKey || serviceKey;
  return Boolean(
    url &&
      key &&
      url.startsWith("http") &&
      !url.includes("your-project-id") &&
      !key.includes("your-supabase-anon-key")
  );
}
