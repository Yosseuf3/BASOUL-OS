import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import appConfig from "../../app.json";
import { supabase } from "../config/supabase";
import type { OrganizationContext } from "../organizations/context";
// Shared pure core with the web app (Metro watches the repository root):
// the same deadline rules as the web kanban alerts — no second logic.
import {
  isDeadlineReminderIdentifier,
  planDeadlineReminders,
} from "../../../features/notifications/push-core.mjs";
import type { GovernmentTransaction } from "../../../features/government-transactions/government-transactions-core.mjs";

/**
 * Push + local deadline reminders (owner decision 2027-01-02: close the
 * gap, no paid dependency).
 *
 * What works with zero new credentials, in the next native build:
 * - permission request (only from the explicit enable tap),
 * - on-device local notifications for government-transaction deadlines
 *   (48h / 24h / 2h before), scheduled from the same shared core as web,
 * - Expo push-token registration, stored locally and upserted to
 *   `push_tokens` once that migration is applied (owner gate; until then
 *   the upsert fails soft and the token stays on-device).
 *
 * What still needs owner-held platform credentials before REMOTE push can
 * deliver (declared, not hidden): Android needs an FCM V1 service account
 * + google-services.json in EAS; iOS needs an APNs key, which needs the
 * Apple Developer account that is currently blocked. Local reminders need
 * neither. See docs/mobile/PUSH_AND_3D_PARITY.md.
 */

const ENABLED_KEY = "basoul.push.enabled";
const TOKEN_KEY = "basoul.push.expoToken";
export const DEADLINES_CHANNEL_ID = "deadlines";

export type PushStatus = {
  enabled: boolean;
  permission: "granted" | "denied" | "undetermined";
  /** Expo token obtained on this device (remote delivery still gated). */
  tokenRegistered: boolean;
  /** Token also saved server-side (false until the migration is applied). */
  tokenSynced: boolean;
  scheduledReminders: number;
};

let handlerInstalled = false;
export function installNotificationHandler() {
  if (handlerInstalled) return;
  handlerInstalled = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(DEADLINES_CHANNEL_ID, {
    name: "مهل المعاملات الحكومية",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
}

export async function loadPushEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(ENABLED_KEY).catch(() => null)) === "1";
}

async function permissionState(): Promise<PushStatus["permission"]> {
  const current = await Notifications.getPermissionsAsync().catch(() => null);
  if (!current) return "undetermined";
  return current.granted ? "granted" : current.canAskAgain ? "undetermined" : "denied";
}

export async function getPushStatus(): Promise<PushStatus> {
  const [enabled, permission, token, scheduled] = await Promise.all([
    loadPushEnabled(),
    permissionState(),
    AsyncStorage.getItem(TOKEN_KEY).catch(() => null),
    Notifications.getAllScheduledNotificationsAsync().catch(() => []),
  ]);
  return {
    enabled,
    permission,
    tokenRegistered: Boolean(token),
    tokenSynced: false,
    scheduledReminders: scheduled.filter((item) => isDeadlineReminderIdentifier(item.identifier)).length,
  };
}

/**
 * Replace this device's scheduled deadline reminders with the plan for the
 * acting organization's transactions. No-op (and cancels leftovers) when
 * the user has not enabled notifications or permission is not granted, so
 * signing into another organization never leaves the previous one's
 * deadlines on the lock screen.
 */
export async function syncDeadlineReminders(
  transactions: GovernmentTransaction[],
): Promise<number> {
  installNotificationHandler();
  const [enabled, permission, scheduled] = await Promise.all([
    loadPushEnabled(),
    permissionState(),
    Notifications.getAllScheduledNotificationsAsync().catch(() => []),
  ]);
  const ours = scheduled.filter((item) => isDeadlineReminderIdentifier(item.identifier));
  await Promise.all(
    ours.map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => undefined)),
  );
  if (!enabled || permission !== "granted") return 0;
  await ensureAndroidChannel();
  const plan = planDeadlineReminders(transactions);
  let count = 0;
  for (const reminder of plan) {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.identifier,
        content: {
          title: reminder.title,
          body: reminder.body,
          data: reminder.data,
          sound: "default",
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(reminder.triggerAt),
          channelId: DEADLINES_CHANNEL_ID,
        },
      });
      count += 1;
    } catch {
      // One bad trigger must not drop the rest of the plan.
    }
  }
  return count;
}

async function registerExpoToken(context: OrganizationContext): Promise<{ token: string | null; synced: boolean }> {
  const projectId = appConfig.expo.extra?.eas?.projectId;
  let token: string | null = null;
  try {
    const result = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    token = result.data;
  } catch {
    // Simulator, Expo Go, or a build without push entitlement: local
    // reminders still work; remote registration retries on next enable.
    return { token: null, synced: false };
  }
  await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => undefined);
  if (!supabase) return { token, synced: false };
  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: context.userId,
      organization_id: context.organizationId,
      token,
      platform: Platform.OS,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: "token" },
  );
  // Until the push_tokens migration is applied (owner gate) this errors;
  // the token is kept on-device and re-upserted on the next enable/sync.
  return { token, synced: !error };
}

/** Explicit enable tap: permission -> channel -> token -> schedule. */
export async function enablePushNotifications(
  context: OrganizationContext,
  transactions: GovernmentTransaction[],
): Promise<PushStatus> {
  installNotificationHandler();
  await ensureAndroidChannel();
  const requested = await Notifications.requestPermissionsAsync().catch(() => null);
  const granted = Boolean(requested?.granted);
  await AsyncStorage.setItem(ENABLED_KEY, granted ? "1" : "0").catch(() => undefined);
  if (!granted) {
    return {
      enabled: false,
      permission: requested && !requested.canAskAgain ? "denied" : "undetermined",
      tokenRegistered: false,
      tokenSynced: false,
      scheduledReminders: 0,
    };
  }
  const { token, synced } = await registerExpoToken(context);
  const scheduledReminders = await syncDeadlineReminders(transactions);
  return {
    enabled: true,
    permission: "granted",
    tokenRegistered: Boolean(token),
    tokenSynced: synced,
    scheduledReminders,
  };
}

/** Disable: cancel every deadline reminder and forget the preference. */
export async function disablePushNotifications(): Promise<void> {
  await AsyncStorage.setItem(ENABLED_KEY, "0").catch(() => undefined);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  await Promise.all(
    scheduled
      .filter((item) => isDeadlineReminderIdentifier(item.identifier))
      .map((item) => Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => undefined)),
  );
}

/** Immediate local test so the user can verify delivery on this device. */
export async function sendLocalTestNotification(): Promise<boolean> {
  installNotificationHandler();
  if ((await permissionState()) !== "granted") return false;
  await ensureAndroidChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "BASOUL OS",
      body: "إشعارات مهل المعاملات مفعّلة على هذا الجهاز.",
      data: { screen: "governmentTransactions" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: DEADLINES_CHANNEL_ID,
    },
  });
  return true;
}

/**
 * Notification tap -> in-app screen. Returns the unsubscribe function.
 * Only the known government-transactions target is honoured.
 */
export function addNotificationTapListener(onOpenGovernmentTransactions: () => void): () => void {
  installNotificationHandler();
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as { screen?: string } | undefined;
    if (data?.screen === "governmentTransactions") onOpenGovernmentTransactions();
  });
  return () => subscription.remove();
}
