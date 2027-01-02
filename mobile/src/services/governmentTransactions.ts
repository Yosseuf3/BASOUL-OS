import { supabase } from "../config/supabase";
import type { OrganizationContext } from "../organizations/context";
// Shared pure cores with the web app (Metro watches the repository root):
// the same status mapping, matching and human-review gate as PR 253/254 —
// no second implementation to drift.
import {
  DEFAULT_ATTACHMENT_CHECKLIST,
  onlyOwnOrganization,
  TRANSACTION_STATUSES,
  validateTransactionInput,
  type GovernmentAttachmentStatus,
  type GovernmentTransaction,
  type GovernmentTransactionAttachment,
  type GovernmentTransactionInput,
} from "../../../features/government-transactions/government-transactions-core.mjs";
import { validateOrganizationContext } from "./organizations";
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

// ---------------------------------------------------------------------------
// Manual create/edit, attachments and CSV — full web parity (owner mandate
// 2027-01-02). Same shared core validation, same tables, same existing
// "project-files" storage bucket and path scheme as the web service
// (lib/projects/project-file-service.ts); every query/write is scoped to
// the acting organization and re-validated against live membership, so a
// transaction or file from another organization is never shown or touched.
// RLS remains the authority: create/update need member+, deletes need the
// delete permission (admin+), exactly as on web.
// ---------------------------------------------------------------------------

export type MobileGovernmentMember = { user_id: string; role: string };
export type MobileGovernmentProject = { id: string; name: string };
export type MobileProjectFile = {
  id: string;
  organization_id: string;
  project_id: string;
  name: string;
  storage_path: string;
  file_size: number;
  mime_type: string;
  category: string;
  created_at: string;
};

const PROJECT_FILES_BUCKET = "project-files";
const MAX_PROJECT_FILE_SIZE = 100 * 1024 * 1024;

const safeAttachmentFileName = (name: string) =>
  name.normalize("NFKD").replace(/[^\w.\-]+/g, "-").replace(/-+/g, "-").toLowerCase();

function attachmentCategory(name: string, mimeType: string): string {
  const extension = name.split(".").pop()?.toLowerCase();
  if (["dwg", "dxf"].includes(extension ?? "")) return "drawing";
  if (["ifc", "rvt", "nwd", "nwc"].includes(extension ?? "")) return "model";
  if (mimeType.startsWith("image/")) return "image";
  if (["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(extension ?? "")) return "document";
  return "other";
}

/** Members + projects of the acting organization, for the editor pickers. */
export async function loadMobileGovernmentFormOptions(
  context: OrganizationContext,
): Promise<{ members: MobileGovernmentMember[]; projects: MobileGovernmentProject[] }> {
  await validateOrganizationContext(context);
  const [membersResult, projectsResult] = await Promise.all([
    client()
      .from("organization_memberships")
      .select("organization_id,user_id,role,status")
      .eq("organization_id", context.organizationId)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    client()
      .from("projects")
      .select("id,name,organization_id")
      .eq("organization_id", context.organizationId)
      .order("updated_at", { ascending: false }),
  ]);
  if (membersResult.error) throw membersResult.error;
  if (projectsResult.error) throw projectsResult.error;
  return {
    members: onlyOwnOrganization(
      (membersResult.data ?? []) as (MobileGovernmentMember & { organization_id: string })[],
      context.organizationId,
    ).map(({ user_id, role }) => ({ user_id, role })),
    projects: onlyOwnOrganization(
      (projectsResult.data ?? []) as (MobileGovernmentProject & { organization_id: string })[],
      context.organizationId,
    ).map(({ id, name }) => ({ id, name })),
  };
}

/** Same member label as web: role + short id, never an invented name. */
export function mobileMemberLabel(
  context: OrganizationContext,
  members: MobileGovernmentMember[],
  userId: string | null,
): string {
  if (!userId) return "غير مسندة";
  if (userId === context.userId) return "أنا";
  const member = members.find((m) => m.user_id === userId);
  const roleLabels: Record<string, string> = {
    owner: "مالك", admin: "مدير", member: "مهندس", viewer: "مشاهد",
  };
  return member
    ? `${roleLabels[member.role] ?? "مهندس"} · ${userId.slice(0, 6)}`
    : `عضو سابق · ${userId.slice(0, 6)}`;
}

async function assertValidInput(
  context: OrganizationContext,
  input: GovernmentTransactionInput,
): Promise<void> {
  const { members, projects } = await loadMobileGovernmentFormOptions(context);
  const errors = validateTransactionInput(input, {
    memberIds: members.map((m) => m.user_id),
    projectIds: projects.map((p) => p.id),
  });
  if (errors.length) throw new Error(errors.join(" "));
}

/** Manual create, mirroring web createGovernmentTransaction incl. checklist seeding. */
export async function createMobileGovernmentTransaction(
  context: OrganizationContext,
  input: GovernmentTransactionInput,
): Promise<GovernmentTransaction> {
  await validateOrganizationContext(context, "create");
  await assertValidInput(context, input);
  const { data, error } = await client()
    .from("government_transactions")
    .insert({
      ...input,
      request_number: input.request_number.trim(),
      organization_id: context.organizationId,
      user_id: context.userId,
    })
    .select("*")
    .single();
  if (error) throw error;
  const transaction = data as GovernmentTransaction;
  if (transaction.organization_id !== context.organizationId) {
    throw new Error("المعاملة المنشأة ليست في منظمتك.");
  }
  const labels = DEFAULT_ATTACHMENT_CHECKLIST[transaction.type] ?? [];
  if (labels.length) {
    const { error: checklistError } = await client()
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

/** Manual edit, organization-scoped; identity columns stay frozen by trigger. */
export async function updateMobileGovernmentTransaction(
  context: OrganizationContext,
  id: string,
  input: GovernmentTransactionInput,
): Promise<GovernmentTransaction> {
  await validateOrganizationContext(context, "update");
  await assertValidInput(context, input);
  const { data, error } = await client()
    .from("government_transactions")
    .update({ ...input, request_number: input.request_number.trim() })
    .eq("id", id)
    .eq("organization_id", context.organizationId)
    .select("*")
    .single();
  if (error) throw error;
  const transaction = data as GovernmentTransaction;
  if (transaction.organization_id !== context.organizationId) {
    throw new Error("المعاملة ليست في منظمتك.");
  }
  return transaction;
}

/** Delete needs the delete permission (admin+), same RLS as web. */
export async function deleteMobileGovernmentTransaction(
  context: OrganizationContext,
  id: string,
): Promise<void> {
  await validateOrganizationContext(context, "delete");
  const { error } = await client()
    .from("government_transactions")
    .delete()
    .eq("id", id)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}

/** Bulk insert validated CSV rows; per-row failures surfaced, never hidden. */
export async function importMobileGovernmentTransactions(
  context: OrganizationContext,
  rows: GovernmentTransactionInput[],
): Promise<{ inserted: number; failures: { request_number: string; message: string }[] }> {
  await validateOrganizationContext(context, "create");
  const failures: { request_number: string; message: string }[] = [];
  let inserted = 0;
  for (const row of rows) {
    try {
      await createMobileGovernmentTransaction(context, row);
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

export async function listMobileTransactionAttachments(
  context: OrganizationContext,
  transactionId: string,
): Promise<GovernmentTransactionAttachment[]> {
  const { data, error } = await client()
    .from("government_transaction_attachments")
    .select("*")
    .eq("organization_id", context.organizationId)
    .eq("transaction_id", transactionId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return onlyOwnOrganization(
    (data ?? []) as GovernmentTransactionAttachment[],
    context.organizationId,
  );
}

export async function saveMobileTransactionAttachment(
  context: OrganizationContext,
  transactionId: string,
  input: {
    id?: string;
    label: string;
    status: GovernmentAttachmentStatus;
    project_file_id: string | null;
    note: string | null;
  },
): Promise<void> {
  await validateOrganizationContext(context, input.id ? "update" : "create");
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
    ? await client().from("government_transaction_attachments").update(payload)
        .eq("id", input.id).eq("organization_id", context.organizationId)
    : await client().from("government_transaction_attachments").insert(payload);
  if (result.error) throw result.error;
}

/** Removing a checklist row needs the delete permission, same RLS as web. */
export async function deleteMobileTransactionAttachment(
  context: OrganizationContext,
  id: string,
): Promise<void> {
  await validateOrganizationContext(context, "delete");
  const { error } = await client()
    .from("government_transaction_attachments")
    .delete()
    .eq("id", id)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}

/** Files of the linked project only, organization re-filtered. */
export async function listMobileProjectFiles(
  context: OrganizationContext,
  projectId: string,
): Promise<MobileProjectFile[]> {
  const { data, error } = await client()
    .from("project_files")
    .select("*")
    .eq("project_id", projectId)
    .eq("organization_id", context.organizationId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return onlyOwnOrganization((data ?? []) as MobileProjectFile[], context.organizationId);
}

/**
 * Upload into the existing project-files bucket with the web path scheme
 * `${userId}/${projectId}/…`, then register the project_files row; a failed
 * row insert removes the stored object so nothing is orphaned silently.
 */
export async function uploadMobileProjectFile(
  context: OrganizationContext,
  projectId: string,
  file: { uri: string; name: string; mimeType: string; size: number },
): Promise<MobileProjectFile> {
  await validateOrganizationContext(context, "create");
  if (file.size > MAX_PROJECT_FILE_SIZE) {
    throw new Error("حجم الملف يتجاوز الحد المسموح: 100 MB.");
  }
  const { projects } = await loadMobileGovernmentFormOptions(context);
  if (!projects.some((project) => project.id === projectId)) {
    throw new Error("المشروع المرتبط غير موجود في هذه المنظمة.");
  }
  const response = await fetch(file.uri);
  if (!response.ok) throw new Error("تعذر قراءة الملف المحدد من الجهاز.");
  const body = await response.arrayBuffer();
  if (body.byteLength > MAX_PROJECT_FILE_SIZE) {
    throw new Error("حجم الملف يتجاوز الحد المسموح: 100 MB.");
  }
  const mimeType = file.mimeType || "application/octet-stream";
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const storagePath = `${context.userId}/${projectId}/${uploadId}-${safeAttachmentFileName(file.name)}`;
  const { error: uploadError } = await client().storage
    .from(PROJECT_FILES_BUCKET)
    .upload(storagePath, body, { cacheControl: "3600", contentType: mimeType, upsert: false });
  if (uploadError) throw uploadError;
  const { data, error } = await client().from("project_files").insert({
    user_id: context.userId,
    organization_id: context.organizationId,
    project_id: projectId,
    name: file.name,
    storage_path: storagePath,
    file_size: file.size || body.byteLength,
    mime_type: mimeType,
    category: attachmentCategory(file.name, mimeType),
  }).select("*").single();
  if (error) {
    await client().storage.from(PROJECT_FILES_BUCKET).remove([storagePath]);
    throw error;
  }
  return data as MobileProjectFile;
}

/** Short-lived signed URL, same 10-minute window as web. */
export async function createMobileProjectFileUrl(
  context: OrganizationContext,
  file: MobileProjectFile,
): Promise<string> {
  if (file.organization_id !== context.organizationId) {
    throw new Error("الملف ليس في منظمتك.");
  }
  const { data, error } = await client().storage
    .from(PROJECT_FILES_BUCKET)
    .createSignedUrl(file.storage_path, 60 * 10, { download: file.name });
  if (error) throw error;
  return data.signedUrl;
}

/**
 * Delete the stored object and its row (attachment links null out via FK).
 * Delete permission required, organization-scoped.
 */
export async function deleteMobileProjectFile(
  context: OrganizationContext,
  file: MobileProjectFile,
): Promise<void> {
  await validateOrganizationContext(context, "delete");
  if (file.organization_id !== context.organizationId) {
    throw new Error("الملف ليس في منظمتك.");
  }
  const { error: storageError } = await client().storage
    .from(PROJECT_FILES_BUCKET)
    .remove([file.storage_path]);
  if (storageError) throw storageError;
  const { error } = await client().from("project_files").delete()
    .eq("id", file.id)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}
