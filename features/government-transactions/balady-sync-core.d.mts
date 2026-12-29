import type { GovernmentTransaction, GovernmentTransactionStatus } from "./government-transactions-core.mjs";

export type BaladyParsedEntry = {
  requestNumber: string;
  rawStatus: string | null;
  mappedStatus: GovernmentTransactionStatus | null;
};

export type BaladyParseConflict = {
  requestNumber: string;
  statuses: (string | null)[];
};

export type BaladySyncReviewKind =
  | "changed" | "unchanged" | "unknown_status" | "unmatched" | "conflict";

export type BaladySyncReviewItem = {
  id: string;
  requestNumber: string;
  rawStatus: string | null;
  mappedStatus: GovernmentTransactionStatus | null;
  transactionId: string | null;
  currentStatus: GovernmentTransactionStatus | null;
  ownerName: string | null;
  kind: BaladySyncReviewKind;
};

export type BaladySyncDecision = "confirm" | "reject";

export const BALADY_PORTAL_URL: string;

export function normalizeBaladyText(value: unknown): string;
export function mapBaladyStatusText(
  text: string,
): { status: GovernmentTransactionStatus; matchedPhrase: string } | null;
export function baladyPasteToText(input: unknown): string;
export function parseBaladySessionPaste(
  input: unknown,
): { entries: BaladyParsedEntry[]; conflicts: BaladyParseConflict[] };
export function buildBaladySyncReview(
  parsed: { entries: BaladyParsedEntry[]; conflicts: BaladyParseConflict[] },
  transactions: GovernmentTransaction[],
  organizationId: string | null,
): BaladySyncReviewItem[];
export function applyConfirmedBaladyChanges(
  review: BaladySyncReviewItem[],
  decisions: Record<string, BaladySyncDecision>,
  saveChange: (item: BaladySyncReviewItem) => Promise<void>,
): Promise<{
  saved: string[];
  skipped: string[];
  failures: { id: string; requestNumber: string; message: string }[];
}>;
