import AsyncStorage from "@react-native-async-storage/async-storage";
import * as LocalAuthentication from "expo-local-authentication";
import { localizedText, type MobileLocale } from "../../i18n/language";

// Optional biometric app lock (Face ID / fingerprint). It is never forced:
// the user enables it from the account screen, and only after a successful
// biometric check. The session itself stays in the Keychain (secureStorage);
// this lock only gates showing the already signed-in workspace. When
// biometrics are unavailable the app must not lock the user out, and the
// system passcode remains an allowed fallback during the prompt.

export const BIOMETRIC_LOCK_KEY = "basoul:biometric-lock-enabled";
export const BIOMETRIC_RELOCK_AFTER_MS = 5 * 60 * 1000;

export async function loadBiometricLockEnabled(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(BIOMETRIC_LOCK_KEY)) === "1";
  } catch {
    return false;
  }
}

export async function saveBiometricLockEnabled(enabled: boolean): Promise<void> {
  if (enabled) await AsyncStorage.setItem(BIOMETRIC_LOCK_KEY, "1");
  else await AsyncStorage.removeItem(BIOMETRIC_LOCK_KEY);
}

export async function isBiometricAvailable(): Promise<boolean> {
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && isEnrolled;
  } catch {
    return false;
  }
}

export type BiometricAuthResult =
  | { success: true }
  | { success: false; unavailable: boolean };

export async function authenticateBiometric(locale: MobileLocale = "ar"): Promise<BiometricAuthResult> {
  if (!(await isBiometricAvailable())) return { success: false, unavailable: true };
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: localizedText(locale, "تحقق بهويتك لفتح BASOUL", "Verify your identity to open BASOUL"),
      cancelLabel: localizedText(locale, "إلغاء", "Cancel"),
      fallbackLabel: localizedText(locale, "استخدام رمز الجهاز", "Use device passcode"),
      disableDeviceFallback: false,
    });
    return result.success
      ? { success: true }
      : { success: false, unavailable: false };
  } catch {
    return { success: false, unavailable: false };
  }
}

export function shouldRelock(
  enabled: boolean,
  backgroundedAt: number | null,
  now: number = Date.now(),
): boolean {
  return enabled && backgroundedAt !== null && now - backgroundedAt >= BIOMETRIC_RELOCK_AFTER_MS;
}
