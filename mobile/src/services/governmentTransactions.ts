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
  baladySyncEventPayload,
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
 * Persist ONLY the Balady items the owner explicitly confirmed in the
 * «ما تغيّر» review. Existing transactions update captured fields;
 * confirmed new items are created (owner decision 2026-12-30); every
 * save appends an event recording both Balady statuses when two were
 * read. Requires the balady-fields migration.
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
    if (!item.mappedStatus || !TRANSACTION_STATUSES.includes(item.mappedStatus)) {
      throw new Error("حالة غير معروفة — لن تُحفظ.");
    }
    const captured = {
      status: item.mappedStatus,
      ...(item.derivedType !== "other" ? { type: item.derivedType } : {}),
      ...(item.beneficiaryName ? { owner_name: item.beneficiaryName } : {}),
      ...(item.serviceName ? { service_name: item.serviceName } : {}),
      ...(item.city ? { city: item.city } : {}),
      ...(item.requestDate ? { received_date: item.requestDate } : {}),
      ...(item.lastMovementText ? { last_movement_text: item.lastMovementText } : {}),
      ...(item.lastMovementDate
        ? { last_movement_at: `${item.lastMovementDate}T00:00:00+03:00` }
        : {}),
    };
    let transactionId = item.transactionId;
    if (transactionId) {
      const transaction = byId.get(transactionId);
      if (!transaction) throw new Error("المعاملة غير موجودة في هذه المنظمة.");
      if (transaction.organization_id !== context.organizationId) {
        throw new Error("المعاملة ليست في منظمتك.");
      }
      const { error } = await client()
        .from("government_transactions")
        .update(captured)
        .eq("id", transaction.id)
        .eq("organization_id", context.organizationId);
      if (error) throw error;
    } else {
      const { data, error } = await client()
        .from("government_transactions")
        .insert({
          organization_id: context.organizationId,
          user_id: context.userId,
          authority: "balady",
          request_number: item.requestNumber,
          type: item.derivedType,
          owner_name: item.beneficiaryName,
          received_date: item.requestDate,
          ...captured,
        })
        .select("id")
        .single();
      if (error) throw error;
      transactionId = (data as { id: string }).id;
    }
    const payload = baladySyncEventPayload(item);
    const { error } = await client().from("government_transaction_events").insert({
      organization_id: context.organizationId,
      transaction_id: transactionId,
      user_id: context.userId,
      event_type: "updated",
      from_status: item.currentStatus,
      to_status: item.mappedStatus,
      summary: payload.summary,
      metadata: payload.metadata,
    });
    if (error) {
      throw new Error(`حُفظت الحالة لكن تعذر تسجيل حدث بلدي في السجل: ${error.message}`);
    }
  });
}
