import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { OrganizationRole } from "@/lib/organizations/rbac";
import {
  DEFAULT_ATTACHMENT_CHECKLIST,
  onlyOwnOrganization,
  validateTransactionInput,
  type GovernmentAttachmentStatus,
  type GovernmentTransaction,
  type GovernmentTransactionAttachment,
  type GovernmentTransactionEvent,
  type GovernmentTransactionInput,
} from "./government-transactions-core.mjs";
import {
  applyConfirmedBaladyChanges,
  baladySyncEventPayload,
  type BaladySyncDecision,
  type BaladySyncReviewItem,
} from "./balady-sync-core.mjs";


export type OrganizationMember = {
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  status: "active" | "invited" | "suspended";
};

export type GovernmentWorkspaceContext = {
  organizationId: string;
  currentUserId: string;
  role: OrganizationRole;
  members: OrganizationMember[];
};

/**
 * Resolve the organization the signed-in account acts in (first active
 * membership, matching loadWorkspaceData) plus its active members.
 * Returns null when the account has no active organization: the caller must
 * show nothing rather than guess a tenant.
 */
export async function loadGovernmentContext(session: Session): Promise<GovernmentWorkspaceContext | null> {
  const { data: membership, error } = await supabase
    .from("organization_memberships")
    .select("organization_id,role,status")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!membership) return null;

  const { data: members, error: membersError } = await supabase
    .from("organization_memberships")
    .select("organization_id,user_id,role,status")
    .eq("organization_id", membership.organization_id)
    .eq("status", "active")
    .order("created_at", { ascending: true });
  if (membersError) throw membersError;

  return {
    organizationId: membership.organization_id as string,
    currentUserId: session.user.id,
    role: membership.role as OrganizationRole,
    // Defence in depth: never surface a member row from another organization.
    members: onlyOwnOrganization((members ?? []) as OrganizationMember[], membership.organization_id),
  };
}

export async function listGovernmentTransactions(organizationId: string): Promise<GovernmentTransaction[]> {
  const { data, error } = await supabase
    .from("government_transactions")
    .select("*")
    .eq("organization_id", organizationId)
    .order("deadline_at", { ascending: true, nullsFirst: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as GovernmentTransaction[], organizationId);
}

export async function createGovernmentTransaction(
  context: GovernmentWorkspaceContext,
  input: GovernmentTransactionInput,
  projectIds: string[],
): Promise<GovernmentTransaction> {
  const errors = validateTransactionInput(input, {
    memberIds: context.members.map((m) => m.user_id),
    projectIds,
  });
  if (errors.length) throw new Error(errors.join(" "));
  const { data, error } = await supabase
    .from("government_transactions")
    .insert({
      ...input,
      request_number: input.request_number.trim(),
      organization_id: context.organizationId,
      user_id: context.currentUserId,
    })
    .select("*")
    .single();
  if (error) throw error;
  const transaction = data as GovernmentTransaction;

  // Seed the required-attachment checklist for the type. A checklist failure
  // must not orphan the transaction silently: surface it to the caller.
  const labels = DEFAULT_ATTACHMENT_CHECKLIST[transaction.type] ?? [];
  if (labels.length) {
    const { error: checklistError } = await supabase
      .from("government_transaction_attachments")
      .insert(labels.map((label, index) => ({
        organization_id: context.organizationId,
        transaction_id: transaction.id,
        label,
        status: "missing" as GovernmentAttachmentStatus,
        sort_order: index,
      })));
    if (checklistError) {
      throw new Error(`أُنشئت المعاملة لكن تعذر إنشاء قائمة المرفقات: ${checklistError.message}`);
    }
  }
  return transaction;
}

export async function updateGovernmentTransaction(
  context: GovernmentWorkspaceContext,
  id: string,
  input: GovernmentTransactionInput,
  projectIds: string[],
): Promise<GovernmentTransaction> {
  const errors = validateTransactionInput(input, {
    memberIds: context.members.map((m) => m.user_id),
    projectIds,
  });
  if (errors.length) throw new Error(errors.join(" "));
  const { data, error } = await supabase
    .from("government_transactions")
    .update({ ...input, request_number: input.request_number.trim() })
    .eq("id", id)
    .eq("organization_id", context.organizationId)
    .select("*")
    .single();
  if (error) throw error;
  return data as GovernmentTransaction;
}

export async function deleteGovernmentTransaction(context: GovernmentWorkspaceContext, id: string): Promise<void> {
  const { error } = await supabase
    .from("government_transactions")
    .delete()
    .eq("id", id)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}

/** Bulk insert validated CSV rows; returns per-row failures instead of hiding them. */
export async function importGovernmentTransactions(
  context: GovernmentWorkspaceContext,
  rows: GovernmentTransactionInput[],
): Promise<{ inserted: number; failures: { request_number: string; message: string }[] }> {
  const failures: { request_number: string; message: string }[] = [];
  let inserted = 0;
  for (const row of rows) {
    try {
      await createGovernmentTransaction(context, row, []);
      inserted += 1;
    } catch (error) {
      failures.push({
        request_number: row.request_number,
        message: error instanceof Error ? error.message : "تعذر الاستيراد",
      });
    }
  }
  return { inserted, failures };
}

export async function listTransactionEvents(
  context: GovernmentWorkspaceContext,
  transactionId: string,
): Promise<GovernmentTransactionEvent[]> {
  const { data, error } = await supabase
    .from("government_transaction_events")
    .select("*")
    .eq("organization_id", context.organizationId)
    .eq("transaction_id", transactionId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as GovernmentTransactionEvent[], context.organizationId);
}

export async function listTransactionAttachments(
  context: GovernmentWorkspaceContext,
  transactionId: string,
): Promise<GovernmentTransactionAttachment[]> {
  const { data, error } = await supabase
    .from("government_transaction_attachments")
    .select("*")
    .eq("organization_id", context.organizationId)
    .eq("transaction_id", transactionId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as GovernmentTransactionAttachment[], context.organizationId);
}

export async function saveTransactionAttachment(
  context: GovernmentWorkspaceContext,
  transactionId: string,
  input: { id?: string; label: string; status: GovernmentAttachmentStatus; project_file_id: string | null; note: string | null },
): Promise<void> {
  const payload = {
    organization_id: context.organizationId,
    transaction_id: transactionId,
    label: input.label.trim(),
    status: input.status,
    project_file_id: input.project_file_id,
    note: input.note,
  };
  if (!payload.label) throw new Error("اسم المرفق مطلوب.");
  const result = input.id
    ? await supabase.from("government_transaction_attachments").update(payload)
        .eq("id", input.id).eq("organization_id", context.organizationId)
    : await supabase.from("government_transaction_attachments").insert(payload);
  if (result.error) throw result.error;
}

export async function deleteTransactionAttachment(context: GovernmentWorkspaceContext, id: string): Promise<void> {
  const { error } = await supabase
    .from("government_transaction_attachments")
    .delete()
    .eq("id", id)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}

export type MyTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_date: string | null;
  project_id: string;
  assignee_id: string | null;
  organization_id: string;
};

/** "مهامي": tasks assigned to the signed-in engineer in this organization. */
export async function listMyTasks(context: GovernmentWorkspaceContext): Promise<MyTask[]> {
  const { data, error } = await supabase
    .from("tasks")
    .select("id,title,status,priority,due_date,project_id,assignee_id,organization_id")
    .eq("organization_id", context.organizationId)
    .eq("assignee_id", context.currentUserId)
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as MyTask[], context.organizationId);
}

/**
 * Member display label. The schema stores no member names/emails reachable
 * from the client (memberships carry user_id + role only), so show the role
 * and a short id rather than inventing a name.
 */
export function memberLabel(context: GovernmentWorkspaceContext, userId: string | null): string {
  if (!userId) return "غير مسندة";
  if (userId === context.currentUserId) return "أنا";
  const member = context.members.find((m) => m.user_id === userId);
  const roleLabels: Record<OrganizationRole, string> = {
    owner: "مالك", admin: "مدير", member: "مهندس", viewer: "مشاهد",
  };
  return member ? `${roleLabels[member.role]} · ${userId.slice(0, 6)}` : `عضو سابق · ${userId.slice(0, 6)}`;
}
/**
 * Persist ONLY the Balady items the owner explicitly confirmed in the
 * review screen. Existing transactions update field by field (captured
 * non-empty fields only, never erasing); a confirmed item not yet in
 * our data is CREATED with its captured fields (owner decision
 * 2026-12-30). Every save also appends an event recording the Balady
 * status reading(s) — BOTH when two were read («تسجل بالحالتين») —
 * plus service/beneficiary/city/dates in metadata. Requires the
 * balady-fields migration; before it, saves fail loudly.
 */
export async function applyBaladySyncDecisions(
  context: GovernmentWorkspaceContext,
  transactions: GovernmentTransaction[],
  review: BaladySyncReviewItem[],
  decisions: Record<string, BaladySyncDecision>,
  projectIds: string[],
): Promise<{ saved: string[]; skipped: string[]; failures: { id: string; requestNumber: string; message: string }[] }> {
  const byId = new Map(transactions.map((t) => [t.id, t]));
  return applyConfirmedBaladyChanges(review, decisions, async (item) => {
    if (!item.mappedStatus) throw new Error("حالة غير معروفة — لن تُحفظ.");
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
      await updateGovernmentTransaction(
        context, transaction.id, { ...transaction, ...captured }, projectIds,
      );
    } else {
      const created = await createGovernmentTransaction(context, {
        type: item.derivedType,
        authority: "balady",
        status: item.mappedStatus,
        request_number: item.requestNumber,
        owner_name: item.beneficiaryName,
        service_name: item.serviceName,
        city: item.city,
        last_movement_text: item.lastMovementText,
        last_movement_at: item.lastMovementDate
          ? `${item.lastMovementDate}T00:00:00+03:00` : null,
        project_id: null,
        assignee_id: null,
        received_date: item.requestDate,
        deadline_at: null,
        external_url: null,
        notes: null,
      }, projectIds);
      transactionId = created.id;
    }
    const payload = baladySyncEventPayload(item);
    const { error } = await supabase.from("government_transaction_events").insert({
      organization_id: context.organizationId,
      transaction_id: transactionId,
      user_id: context.currentUserId,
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
