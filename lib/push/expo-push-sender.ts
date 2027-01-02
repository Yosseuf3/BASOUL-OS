import {
  buildExpoPushMessages,
  chunkPushMessages,
} from "@/features/notifications/push-core.mjs";

/**
 * Expo Push API sender — no new secret: Expo's push endpoint needs no API
 * key for sending to your own app's tokens (an optional access token only
 * hardens it). Delivery to devices still requires the platform
 * credentials configured in EAS by the owner (FCM V1 for Android, APNs key
 * for iOS); without them Expo returns per-message errors, which this
 * function reports honestly instead of pretending delivery.
 */
export type ExpoPushSendResult = {
  attempted: number;
  accepted: number;
  errors: string[];
};

export async function sendExpoPush(
  tokens: string[],
  input: { title: string; body: string; data?: Record<string, unknown> },
  fetchImpl: typeof fetch = fetch,
): Promise<ExpoPushSendResult> {
  const messages = buildExpoPushMessages(tokens, input);
  const result: ExpoPushSendResult = { attempted: messages.length, accepted: 0, errors: [] };
  for (const chunk of chunkPushMessages(messages)) {
    try {
      const response = await fetchImpl("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
        },
        body: JSON.stringify(chunk),
      });
      const payload = (await response.json().catch(() => null)) as {
        data?: Array<{ status?: string; message?: string; details?: { error?: string } }>;
        errors?: Array<{ message?: string }>;
      } | null;
      if (!response.ok || !payload) {
        result.errors.push(`expo_push_http_${response.status}`);
        continue;
      }
      for (const ticket of payload.data ?? []) {
        if (ticket.status === "ok") result.accepted += 1;
        else result.errors.push(ticket.details?.error || ticket.message || "expo_push_rejected");
      }
      for (const error of payload.errors ?? []) {
        result.errors.push(error.message || "expo_push_error");
      }
    } catch {
      result.errors.push("expo_push_network_error");
    }
  }
  return result;
}
