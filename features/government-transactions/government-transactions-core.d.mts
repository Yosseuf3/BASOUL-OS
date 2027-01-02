export type GovernmentTransactionType =
  | "survey_decision" | "building_license" | "structural_license"
  | "supervision" | "subdivision" | "qualification" | "other";
export type GovernmentTransactionAuthority =
  | "balady" | "municipality" | "chamber" | "engineers_authority" | "other";
export type GovernmentTransactionStatus =
  | "draft" | "sent_to_office" | "in_office" | "at_municipality"
  | "approved_awaiting_payment" | "completed" | "returned"
  | "rejected" | "cancelled";
export type GovernmentAttachmentStatus = "uploaded" | "missing" | "returned";

export type GovernmentTransaction = {
  id: string;
  organization_id: string;
  user_id: string;
  project_id: string | null;
  assignee_id: string | null;
  type: GovernmentTransactionType;
  authority: GovernmentTransactionAuthority;
  status: GovernmentTransactionStatus;
  request_number: string;
  owner_name: string | null;
  service_name?: string | null;
  city?: string | null;
  last_movement_text?: string | null;
  last_movement_at?: string | null;
  received_date: string | null;
  status_changed_at: string;
  deadline_at: string | null;
  external_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type GovernmentTransactionInput = {
  type: GovernmentTransactionType;
  authority: GovernmentTransactionAuthority;
  status: GovernmentTransactionStatus;
  request_number: string;
  owner_name: string | null;
  service_name?: string | null;
  city?: string | null;
  last_movement_text?: string | null;
  last_movement_at?: string | null;
  project_id: string | null;
  assignee_id: string | null;
  received_date: string | null;
  deadline_at: string | null;
  external_url: string | null;
  notes: string | null;
};

export type GovernmentTransactionEvent = {
  id: string;
  organization_id: string;
  transaction_id: string;
  user_id: string | null;
  event_type: string;
  from_status: GovernmentTransactionStatus | null;
  to_status: GovernmentTransactionStatus | null;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type GovernmentTransactionAttachment = {
  id: string;
  organization_id: string;
  transaction_id: string;
  project_file_id: string | null;
  label: string;
  status: GovernmentAttachmentStatus;
  note: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type DeadlineState = {
  kind: "none" | "done" | "overdue" | "due_soon" | "ok";
  hoursLeft: number | null;
};

export const TRANSACTION_TYPES: GovernmentTransactionType[];
export const TRANSACTION_TYPE_LABELS: Record<GovernmentTransactionType, string>;
export const TRANSACTION_AUTHORITIES: GovernmentTransactionAuthority[];
export const TRANSACTION_AUTHORITY_LABELS: Record<GovernmentTransactionAuthority, string>;
export const TRANSACTION_STATUSES: GovernmentTransactionStatus[];
export const TRANSACTION_STATUS_LABELS: Record<GovernmentTransactionStatus, string>;
export const ATTACHMENT_STATUSES: GovernmentAttachmentStatus[];
export const ATTACHMENT_STATUS_LABELS: Record<GovernmentAttachmentStatus, string>;
export const DEFAULT_ATTACHMENT_CHECKLIST: Record<GovernmentTransactionType, string[]>;

export function deadlineState(
  transaction: Pick<GovernmentTransaction, "deadline_at" | "status">,
  now?: Date,
  soonHours?: number,
): DeadlineState;
export function deadlineLabel(state: DeadlineState): string;
export function deadlineAlerts<T extends Pick<GovernmentTransaction, "deadline_at" | "status">>(
  transactions: T[],
  now?: Date,
  soonHours?: number,
): { transaction: T; state: DeadlineState }[];
export function onlyOwnOrganization<T extends { organization_id?: string }>(rows: T[], organizationId: string | null): T[];
export function filterTransactions(
  transactions: GovernmentTransaction[],
  filters?: {
    type?: string; authority?: string; assigneeId?: string; status?: string;
    query?: string; mineOnly?: boolean; currentUserId?: string | null;
  },
): GovernmentTransaction[];
export function kanbanColumns(transactions: GovernmentTransaction[]): {
  columns: { status: GovernmentTransactionStatus; label: string; items: GovernmentTransaction[] }[];
  unplaced: number;
};
export function isValidExternalUrl(value: string | null | undefined): boolean;
export function validateTransactionInput(
  input: Partial<GovernmentTransactionInput>,
  options?: { memberIds?: string[] | null; projectIds?: string[] | null },
): string[];
export function describeTransactionChanges(
  before: GovernmentTransaction | null,
  after: GovernmentTransaction,
  memberLabel?: (id: string | null) => string,
): string[];
export function parseCsv(text: string): string[][];
export function parseTransactionCsv(
  text: string,
  options?: { existingKeys?: Set<string> },
): { rows: GovernmentTransactionInput[]; errors: { line: number; message: string }[] };
export function transactionKey(transaction: Pick<GovernmentTransaction, "authority" | "request_number">): string;
export function transactionsToCsv(transactions: GovernmentTransaction[]): string;
