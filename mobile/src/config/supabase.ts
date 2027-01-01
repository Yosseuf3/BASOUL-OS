import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import { secureStorage } from "./secureStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isMobileConfigured = Boolean(url && anonKey);

// The session persists in the iOS Keychain / Android Keystore via
// chunked SecureStore (see secureStorage.ts), migrating any session an
// older build left in AsyncStorage, so the user stays signed in until
// they explicitly sign out. App.tsx binds auto-refresh to AppState.
export const supabase = url && anonKey
  ? createClient(url, anonKey, {
      auth: {
        storage: secureStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
