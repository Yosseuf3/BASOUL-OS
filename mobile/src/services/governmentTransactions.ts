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
  applyBaladyAutoSync,
  applyConfirmedBaladyChanges,
  baladySyncEventPayload,
  planBaladySyncUndo,
  type BaladyAutoSyncSummary,
  type BaladySyncDecision,
  type BaladySyncReviewItem,
  type BaladySyncUndoRecord,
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

const SNAPSHOT_FIELDS = [
  "status", "type", "owner_name", "service_name", "city",
  "received_date", "last_movement_text", "last_movement_at",
] as const;

async function saveMobileBaladyItem(
  context: OrganizationContext,
  transactions: GovernmentTransaction[],
  item: BaladySyncReviewItem,
  batch: { id: string; auto: boolean },
): Promise<{ transactionId: string; created: boolean; before: Record<string, unknown> | null }> {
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
  let before: Record<string, unknown> | null = null;
  let created = false;
  if (transactionId) {
    const transaction = transactions.find((t) => t.id === transactionId);
    if (!transaction) throw new Error("المعاملة غير موجودة في هذه المنظمة.");
    if (transaction.organization_id !== context.organizationId) {
      throw new Error("المعاملة ليست في منظمتك.");
    }
    before = Object.fromEntries(
      SNAPSHOT_FIELDS.map((field) => [field, transaction[field] ?? null]),
    );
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
    created = true;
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
    metadata: {
      ...payload.metadata,
      sync_batch_id: batch.id,
      auto_sync: batch.auto,
      created_in_batch: created,
      before,
    },
  });
  if (error) {
    throw new Error(`حُفظت الحالة لكن تعذر تسجيل حدث بلدي في السجل: ${error.message}`);
  }
  return { transactionId, created, before };
}

/** Manual mode: only explicitly confirmed items persist. */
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
  const batch = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, auto: false };
  return applyConfirmedBaladyChanges(review, decisions, async (item) => {
    await saveMobileBaladyItem(context, transactions, item, batch);
  });
}

/**
 * Auto-sync (owner decision 2026-12-30): clean items save without
 * per-item confirmation; only exceptions wait. Never deletes.
 */
export async function applyMobileBaladyAutoSync(
  context: OrganizationContext,
  transactions: GovernmentTransaction[],
  review: BaladySyncReviewItem[],
): Promise<{
  summary: BaladyAutoSyncSummary;
  saved: BaladySyncUndoRecord[];
  exceptions: (BaladySyncReviewItem & { exceptionReason: string })[];
  failures: { id: string; requestNumber: string; message: string }[];
}> {
  const batch = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, auto: true };
  return applyBaladyAutoSync(review, (item) =>
    saveMobileBaladyItem(context, transactions, item, batch));
}

/** Undo last batch: delete batch-created, restore before-snapshots. */
export async function undoMobileBaladySyncBatch(
  context: OrganizationContext,
  saved: BaladySyncUndoRecord[],
): Promise<{ undone: number; failures: { requestNumber: string; message: string }[] }> {
  const { actions, unrecoverable } = planBaladySyncUndo(saved);
  const failures = unrecoverable.map((requestNumber) => ({
    requestNumber: requestNumber ?? "—",
    message: "لا لقطة سابقة محفوظة — تعذر التراجع التلقائي",
  }));
  let undone = 0;
  for (const action of actions) {
    try {
      if (action.type === "delete_created") {
        const { error } = await client()
          .from("government_transactions")
          .delete()
          .eq("id", action.transactionId as string)
          .eq("organization_id", context.organizationId);
        if (error) throw error;
      } else {
        const { error } = await client()
          .from("government_transactions")
          .update(action.before as Record<string, unknown>)
          .eq("id", action.transactionId as string)
          .eq("organization_id", context.organizationId);
        if (error) throw error;
        await client().from("government_transaction_events").insert({
          organization_id: context.organizationId,
          transaction_id: action.transactionId,
          user_id: context.userId,
          event_type: "updated",
          summary: "تراجع عن آخر مزامنة بلدي — استُعيدت الحالة والحقول السابقة",
          metadata: { source: "balady_sync_undo", request_number: action.requestNumber },
        });
      }
      undone += 1;
    } catch (error) {
      failures.push({
        requestNumber: action.requestNumber,
        message: error instanceof Error ? error.message : "تعذر التراجع",
      });
    }
  }
  return { undone, failures };
}
