import { createClient } from "@supabase/supabase-js";

export function createAIStorageClient(env: NodeJS.ProcessEnv, authorization: string) {
  const url = env.BASOUL_CANONICAL_SUPABASE_URL ?? env.R1_SUPABASE_URL ?? env.SUPABASE_URL;
  const key = env.BASOUL_CANONICAL_SUPABASE_PUBLISHABLE_KEY ?? env.R1_SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_PUBLISHABLE_KEY;
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !key || !token) throw new Error("AI storage unavailable");
  return createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
}
