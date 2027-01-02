export const DEADLINE_REMINDER_OFFSETS_HOURS: number[];
export const DEADLINE_REMINDER_PREFIX: string;
export const MAX_SCHEDULED_REMINDERS: number;
export type DeadlineReminder = {
  identifier: string;
  transactionId: string;
  requestNumber: string;
  offsetHours: number;
  triggerAt: string;
  title: string;
  body: string;
  data: { screen: string; transactionId: string };
};
export function planDeadlineReminders(
  transactions: Array<{ id: string; request_number?: string | null; status?: string; deadline_at?: string | null }>,
  now?: Date,
): DeadlineReminder[];
export function isDeadlineReminderIdentifier(identifier: unknown): boolean;
export function isExpoPushToken(value: unknown): boolean;
export type ExpoPushMessage = {
  to: string; title: string; body: string; sound: string; priority: string;
  channelId: string; data: Record<string, unknown>;
};
export function buildExpoPushMessages(
  tokens: string[],
  input: { title?: string; body?: string; data?: Record<string, unknown> },
): ExpoPushMessage[];
export function chunkPushMessages<T>(messages: T[], size?: number): T[][];
