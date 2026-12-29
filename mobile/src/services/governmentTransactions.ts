import { supabase } from "../config/supabase";
import type { OrganizationContext } from "../organizations/context";
// Shared pure cores with the web app (Metro watches the repository root):
// the same status mapping, matching and human-review gate as PR 253/254 —
// no second implementation to drift.
import {
  onlyOwnOrganization,
  TRANSACTION_STATUSES,
  type GovernmentTransaction,
} from "../../../features/government-transactions/government-transactions-core.mjs";
import {
  applyConfirmedBaladyChanges,
  type BaladySyncDecision,
  type BaladySyncReviewItem,
} from "../../../features/government-transactions/balady-sync-core.mjs";

function client() {
  if (!supabase) throw new Error("Mobile Supabase is not configured");
  return supabase;
}

/**
 * Government transactions of the acting organization only. The query is
 * organization-scoped and the result is re-filtered client-side
 * (defence in depth): a transaction from another organization is never
 * shown to this account.
 */
export async function listMobileGovernmentTransactions(
  context: OrganizationContext,
): Promise<GovernmentTransaction[]> {
  const { data, error } = await client()
    .from("government_transactions")
    .select("*")
    .eq("organization_id", context.organizationId)
    .order("deadline_at", { ascending: true, nullsFirst: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as GovernmentTransaction[], context.organizationId);
}

/**
 * Persist ONLY the Balady changes the owner explicitly confirmed in the
 * «ما تغيّر» review. Extraction/matching never reach this function, and
 * undecided, rejected, unknown-status, unmatched and conflict items are
 * skipped by applyConfirmedBaladyChanges (the single PR 253 gate). Each
 * save is a status-only, organization-scoped update; the existing
 * database triggers log the event, exactly as on the web.
 */
export async function applyMobileBaladyDecisions(
  context: OrganizationContext,
  transactions: GovernmentTransaction[],
  review: BaladySyncReviewItem[],
  decisions: Record<string, BaladySyncDecision>,
): Promise<{
  saved: string[];
  skipped: string[];
  failures: { id: string; requestNumber: string; message: string }[];
}> {
  const byId = new Map(transactions.map((t) => [t.id, t]));
  return applyConfirmedBaladyChanges(review, decisions, async (item) => {
    const transaction = item.transactionId ? byId.get(item.transactionId) : undefined;
    if (!transaction || !item.mappedStatus) {
      throw new Error("المعاملة غير موجودة في هذه المنظمة.");
    }
    if (transaction.organization_id !== context.organizationId) {
      throw new Error("المعاملة ليست في منظمتك.");
    }
    if (!TRANSACTION_STATUSES.includes(item.mappedStatus)) {
      throw new Error("حالة غير معروفة — لن تُحفظ.");
    }
    const { error } = await client()
      .from("government_transactions")
      .update({ status: item.mappedStatus })
      .eq("id", transaction.id)
      .eq("organization_id", context.organizationId);
    if (error) throw error;
  });
}
