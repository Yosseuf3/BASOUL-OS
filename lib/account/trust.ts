// Account trust layer: personal-data export and account-deletion policy.
//
// Pure logic only. Data access stays in the UI layer, where every query is
// scoped with `.eq("user_id", <session user id>)` on top of organization RLS,
// and `filterOwnRows` re-checks ownership client-side as defense in depth so
// an export can never contain another member's rows even if a query or a
// policy regresses.

/**
 * Proposed deletion grace period, announced in the UI before confirmation.
 * The request can be cancelled by signing in again during this window.
 * Changing the number is an owner policy decision; the database migration
 * carries the same value and a test keeps the two in sync.
 */
export const DELETION_GRACE_DAYS = 30;

/** Tables whose rows belong to a user through `user_id` and are exportable. */
export const EXPORT_TABLES = [
  "projects",
  "tasks",
  "clients",
  "content_items",
  "knowledge_items",
  "finance_transactions",
  "activity_events",
  "notifications",
] as const;

export type ExportTable = (typeof EXPORT_TABLES)[number];

export type MembershipSummary = {
  organizationId: string;
  organizationName: string;
  role: string;
  status: string;
  /** Active members of the organization, including the user. */
  activeMemberCount: number;
  /** Active owners of the organization, including the user when owner. */
  activeOwnerCount: number;
};

export type DeletionEligibility = {
  /** True when nothing blocks requesting deletion. */
  eligible: boolean;
  /**
   * Organizations where the user is the only active owner while other
   * members remain. Deletion is blocked until ownership is transferred, so
   * a shared organization is never orphaned or deleted under its members.
   */
  blockingOrganizations: MembershipSummary[];
  /** Organizations only the user belongs to; they are deleted with the account. */
  soleMemberOrganizations: MembershipSummary[];
  /** Shared organizations that stay intact; only the user's access is removed. */
  retainedOrganizations: MembershipSummary[];
};

export function evaluateDeletionEligibility(
  memberships: MembershipSummary[],
): DeletionEligibility {
  const active = memberships.filter((membership) => membership.status === "active");
  const blockingOrganizations = active.filter(
    (membership) =>
      membership.role === "owner" &&
      membership.activeOwnerCount <= 1 &&
      membership.activeMemberCount > 1,
  );
  const soleMemberOrganizations = active.filter(
    (membership) => membership.activeMemberCount <= 1,
  );
  const retainedOrganizations = active.filter(
    (membership) =>
      membership.activeMemberCount > 1 && !blockingOrganizations.includes(membership),
  );
  return {
    eligible: blockingOrganizations.length === 0,
    blockingOrganizations,
    soleMemberOrganizations,
    retainedOrganizations,
  };
}

/** Explicit confirmation: the user must type their own account email. */
export function isDeletionConfirmationValid(
  accountEmail: string,
  typedConfirmation: string,
): boolean {
  const expected = accountEmail.trim().toLowerCase();
  return expected.length > 0 && typedConfirmation.trim().toLowerCase() === expected;
}

export type ExportRow = Record<string, unknown>;

/** Keep only rows owned by `userId`; rows without a matching owner are dropped. */
export function filterOwnRows(rows: ExportRow[], userId: string): ExportRow[] {
  if (!userId) return [];
  return rows.filter((row) => row.user_id === userId);
}

export type AccountExport = {
  exportedAt: string;
  account: { id: string; email: string; fullName: string };
  memberships: Array<{
    organizationId: string;
    organizationName: string;
    role: string;
    status: string;
  }>;
  data: Partial<Record<ExportTable, ExportRow[]>>;
  /** Tables that could not be read, named so the export never silently omits. */
  unavailableTables: string[];
};

export function buildAccountExport(input: {
  exportedAt: string;
  account: { id: string; email: string; fullName: string };
  memberships: MembershipSummary[];
  tables: Partial<Record<ExportTable, ExportRow[]>>;
  unavailableTables?: string[];
}): AccountExport {
  const data: Partial<Record<ExportTable, ExportRow[]>> = {};
  for (const table of EXPORT_TABLES) {
    const rows = input.tables[table];
    if (rows) data[table] = filterOwnRows(rows, input.account.id);
  }
  return {
    exportedAt: input.exportedAt,
    account: input.account,
    memberships: input.memberships.map((membership) => ({
      organizationId: membership.organizationId,
      organizationName: membership.organizationName,
      role: membership.role,
      status: membership.status,
    })),
    data,
    unavailableTables: input.unavailableTables ?? [],
  };
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * One readable CSV for the whole export: a leading `table` column names the
 * source table of every row, followed by the union of that export's columns.
 */
export function exportToCsv(accountExport: AccountExport): string {
  const columns: string[] = [];
  for (const table of EXPORT_TABLES) {
    for (const row of accountExport.data[table] ?? []) {
      for (const key of Object.keys(row)) {
        if (!columns.includes(key)) columns.push(key);
      }
    }
  }
  const lines = [["table", ...columns].map(csvCell).join(",")];
  for (const table of EXPORT_TABLES) {
    for (const row of accountExport.data[table] ?? []) {
      lines.push([table, ...columns.map((column) => row[column])].map(csvCell).join(","));
    }
  }
  return lines.join("\n") + "\n";
}

export function deletionExecuteAfter(requestedAt: Date): Date {
  return new Date(requestedAt.getTime() + DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
}
