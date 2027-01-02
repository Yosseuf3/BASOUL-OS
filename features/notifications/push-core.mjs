// Push / local-notification domain logic — pure, shared by mobile, the web
// sender route and tests. No network, no credentials, no secrets here.
//
// Owner parity definition (2027-01-02): web or mobile, the user must not
// feel a service difference. Deadline awareness therefore exists on BOTH
// surfaces: the web kanban shows deadline alerts in-app, and mobile now
// schedules the same deadlines as on-device notifications (48h / 24h / 2h
// before) plus registers an Expo push token for remote delivery once the
// platform credentials gate (APNs / FCM in EAS) is opened by the owner.
// Remaining difference is declared in docs/mobile/PUSH_AND_3D_PARITY.md.

export const DEADLINE_REMINDER_OFFSETS_HOURS = [48, 24, 2];
export const DEADLINE_REMINDER_PREFIX = "basoul-deadline-";
export const MAX_SCHEDULED_REMINDERS = 40;
const TERMINAL_STATUSES = ["completed", "cancelled", "rejected"];
const HOUR_MS = 60 * 60 * 1000;

function offsetLabel(hours) {
  if (hours >= 48) return "بعد يومين";
  if (hours === 24) return "بعد يوم";
  return `بعد ${hours} ساعة`;
}

/**
 * Plan on-device deadline reminders for government transactions.
 * Only future trigger times are planned (the OS cannot schedule in the
 * past); terminal transactions never remind; an already-overdue deadline
 * stays an in-app alert on both surfaces instead of firing repeatedly on
 * every sync. Identifiers are deterministic per transaction+offset so a
 * resync replaces, never duplicates. Capped to the nearest reminders
 * (iOS allows 64 pending local notifications per app).
 */
export function planDeadlineReminders(transactions, now = new Date()) {
  const nowMs = now.getTime();
  const planned = [];
  for (const transaction of transactions ?? []) {
    if (!transaction?.id || !transaction?.deadline_at) continue;
    if (TERMINAL_STATUSES.includes(transaction.status)) continue;
    const deadlineMs = new Date(transaction.deadline_at).getTime();
    if (!Number.isFinite(deadlineMs) || deadlineMs <= nowMs) continue;
    for (const offsetHours of DEADLINE_REMINDER_OFFSETS_HOURS) {
      const triggerMs = deadlineMs - offsetHours * HOUR_MS;
      if (triggerMs <= nowMs) continue;
      planned.push({
        identifier: `${DEADLINE_REMINDER_PREFIX}${transaction.id}-${offsetHours}h`,
        transactionId: transaction.id,
        requestNumber: transaction.request_number ?? "",
        offsetHours,
        triggerAt: new Date(triggerMs).toISOString(),
        title: "مهلة معاملة حكومية تقترب",
        body: `المعاملة ${transaction.request_number ?? ""} تنتهي مهلتها ${offsetLabel(offsetHours)}. افتح المعاملات الحكومية لمتابعتها.`,
        data: { screen: "governmentTransactions", transactionId: transaction.id },
      });
    }
  }
  return planned
    .sort((a, b) => a.triggerAt.localeCompare(b.triggerAt))
    .slice(0, MAX_SCHEDULED_REMINDERS);
}

export function isDeadlineReminderIdentifier(identifier) {
  return typeof identifier === "string" && identifier.startsWith(DEADLINE_REMINDER_PREFIX);
}

/** Expo push tokens look like ExponentPushToken[...] / ExpoPushToken[...]. */
export function isExpoPushToken(value) {
  return typeof value === "string" && /^Expo(nent)?PushToken\[[^\]]+\]$/.test(value.trim());
}

/**
 * Build Expo Push API messages (https://exp.host/--/api/v2/push/send).
 * Invalid tokens are dropped, never sent. The sender route chunks at 100,
 * the Expo API per-request limit.
 */
export function buildExpoPushMessages(tokens, { title, body, data } = {}) {
  const cleanTitle = String(title ?? "").trim().slice(0, 120);
  const cleanBody = String(body ?? "").trim().slice(0, 500);
  if (!cleanTitle || !cleanBody) return [];
  const seen = new Set();
  const messages = [];
  for (const token of tokens ?? []) {
    if (!isExpoPushToken(token) || seen.has(token)) continue;
    seen.add(token);
    messages.push({
      to: token,
      title: cleanTitle,
      body: cleanBody,
      sound: "default",
      priority: "high",
      channelId: "deadlines",
      data: data && typeof data === "object" ? data : {},
    });
  }
  return messages;
}

export function chunkPushMessages(messages, size = 100) {
  const chunks = [];
  for (let i = 0; i < messages.length; i += size) chunks.push(messages.slice(i, i + size));
  return chunks;
}
