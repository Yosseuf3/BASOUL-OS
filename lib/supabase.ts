import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error("Supabase environment variables are missing.");
}

export const supabase = createClient(url, key);

// Keep a non-sensitive session hint cookie in sync so the server can send
// signed-out visitors (and crawlers) from "/" to "/welcome" while signed-in
// users reach the app without a redirect loop. The cookie holds no token
// and grants nothing; authorization still comes from the Supabase session.
if (typeof document !== "undefined") {
  supabase.auth.onAuthStateChange((_event, session) => {
    document.cookie = session
      ? "basoul.session=1; Path=/; Max-Age=2592000; SameSite=Lax"
      : "basoul.session=; Path=/; Max-Age=0; SameSite=Lax";
  });
}
