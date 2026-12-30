import type { GovernmentTransaction, GovernmentTransactionStatus, GovernmentTransactionType } from "./government-transactions-core.mjs";

export type BaladyStatusReading = {
  rawStatus: string;
  mappedStatus: GovernmentTransactionStatus | null;
};

export type BaladyParsedEntry = {
  requestNumber: string;
  rawStatus: string | null;
  mappedStatus: GovernmentTransactionStatus | null;
  statuses: BaladyStatusReading[];
  serviceName: string | null;
  beneficiaryName: string | null;
  city: string | null;
  requestDate: string | null;
  lastMovementText: string | null;
  lastMovementDate: string | null;
};

export type BaladyParseConflict = {
  requestNumber: string;
  statuses: (string | null)[];
};

export type BaladySyncReviewKind =
  | "changed" | "unchanged" | "dual_status" | "new_transaction"
  | "unknown_status" | "duplicate_ours";

export type BaladyFieldChange = {
  field: string;
  label: string;
  before: string | null;
  after: string;
  isNew: boolean;
};

export type BaladySyncReviewItem = {
  id: string;
  requestNumber: string;
  rawStatus: string | null;
  mappedStatus: GovernmentTransactionStatus | null;
  statuses: BaladyStatusReading[];
  serviceName: string | null;
  beneficiaryName: string | null;
  city: string | null;
  requestDate: string | null;
  lastMovementText: string | null;
  lastMovementDate: string | null;
  derivedType: GovernmentTransactionType;
  fieldChanges: BaladyFieldChange[];
  transactionId: string | null;
  currentStatus: GovernmentTransactionStatus | null;
  ownerName: string | null;
  duplicateCount: number;
  isNew: boolean;
  kind: BaladySyncReviewKind;
};

export type BaladySyncDecision = "confirm" | "reject";

export const BALADY_PORTAL_URL: string;

export function normalizeBaladyText(value: unknown): string;
export function mapBaladyStatusText(
  text: string,
): { status: GovernmentTransactionStatus; matchedPhrase: string } | null;
export function isBaladyNonStatusText(text: unknown): boolean;
export function isBaladyServiceLikeText(text: unknown): boolean;
export function cleanBaladyServiceName(
  value: unknown, beneficiary?: unknown, city?: unknown,
): string | null;
export function deriveTransactionTypeFromService(
  serviceName: unknown,
): GovernmentTransactionType;
export function parseBaladyDate(value: unknown): string | null;
export function baladyPasteToText(input: unknown): string;
export function parseBaladySessionPaste(
  input: unknown,
): { entries: BaladyParsedEntry[]; conflicts: BaladyParseConflict[] };
export function buildBaladySyncReview(
  parsed: { entries: BaladyParsedEntry[]; conflicts: BaladyParseConflict[] },
  transactions: GovernmentTransaction[],
  organizationId: string | null,
): BaladySyncReviewItem[];
export function baladySyncEventPayload(item: BaladySyncReviewItem): {
  summary: string;
  metadata: Record<string, unknown>;
};
export function applyConfirmedBaladyChanges(
  review: BaladySyncReviewItem[],
  decisions: Record<string, BaladySyncDecision>,
  saveChange: (item: BaladySyncReviewItem) => Promise<void>,
): Promise<{
  saved: string[];
  skipped: string[];
  failures: { id: string; requestNumber: string; message: string }[];
}>;

export type BaladySyncClassification = {
  action: "auto" | "unchanged" | "exception";
  reason: string | null;
};
export type BaladyAutoSyncSummary = {
  created: number; updated: number; unchanged: number; exceptions: number;
};
export type BaladySyncUndoRecord = {
  id: string;
  requestNumber: string;
  kind: BaladySyncReviewKind;
  transactionId: string | null;
  created: boolean;
  before: Record<string, unknown> | null;
};
export function classifyBaladySyncItem(
  item: BaladySyncReviewItem,
): BaladySyncClassification;
export function planBaladyAutoSync(review: BaladySyncReviewItem[]): {
  auto: BaladySyncReviewItem[];
  unchanged: BaladySyncReviewItem[];
  exceptions: (BaladySyncReviewItem & { exceptionReason: string })[];
  summary: BaladyAutoSyncSummary;
};
export function applyBaladyAutoSync(
  review: BaladySyncReviewItem[],
  saveChange: (item: BaladySyncReviewItem) => Promise<
    { transactionId: string; created: boolean; before: Record<string, unknown> | null } | undefined
  >,
): Promise<{
  saved: BaladySyncUndoRecord[];
  failures: { id: string; requestNumber: string; message: string }[];
  exceptions: (BaladySyncReviewItem & { exceptionReason: string })[];
  summary: BaladyAutoSyncSummary;
}>;
export function planBaladySyncUndo(saved: BaladySyncUndoRecord[]): {
  actions: (BaladySyncUndoRecord & { type: "delete_created" | "restore" })[];
  unrecoverable: (string | null)[];
};
