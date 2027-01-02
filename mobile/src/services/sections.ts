import { supabase } from "../config/supabase";
import type { OrganizationContext } from "../organizations/context";
import { requireOrganizationRecord, validateOrganizationContext } from "./organizations";
import {
  normalizeClientInput,
  normalizeContentInput,
  normalizeFinanceInput,
  normalizeKnowledgeInput,
  notificationRule,
  sectionActivity,
  sectionDeleteActivity,
  type ActivityEvent,
  type ActivityModule,
  type Client,
  type ContentItem,
  type FinanceTransaction,
  type KnowledgeItem,
  type RawClientInput,
  type RawContentInput,
  type RawFinanceInput,
  type RawKnowledgeInput,
  type SectionActivity,
  type SectionModule,
} from "../../../features/sections/sections-core.mjs";

// Data layer for the clients / content / knowledge / finance / activity
// sections, mirroring the web service surface (authorized workspace API +
// recordActivity) on the existing tables and RLS — no new tables, no
// migration. Reads are pinned to the selected organization; writes carry
// user_id + organization_id explicitly (the web relies on the column
// default, which resolves to the first membership, so explicit is the
// multi-organization-correct equivalent). Updates are additionally
// scoped to the signed-in user because the RLS update policy's WITH
// CHECK requires user_id = auth.uid(): editing another member's row is
// rejected by the database on web too. Deletes require the delete
// permission (admin+) exactly as RLS enforces; the pre-check turns the
// web's silent zero-row delete into a visible error.

const CLIENT_COLUMNS = "id,user_id,name,company,status,email,phone,source,next_follow_up,notes,created_at,updated_at";
const CONTENT_COLUMNS = "id,user_id,project_id,client_id,title,hook,script,cta,hashtags,platform,status,publish_date,notes,created_at,updated_at";
const KNOWLEDGE_COLUMNS = "id,user_id,title,content,type,tags,is_favorite,created_at,updated_at";
const FINANCE_COLUMNS = "id,user_id,project_id,client_id,type,category,description,amount,currency,status,transaction_date,notes,created_at,updated_at";
const ACTIVITY_COLUMNS = "id,user_id,module,action,entity_id,title,description,metadata,created_at";

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

async function listSection<T>(context: OrganizationContext, table: string, columns: string, orderColumn: string): Promise<T[]> {
  const client = requireSupabase();
  await validateOrganizationContext(context);
  const { data, error } = await client
    .from(table)
    .select(columns)
    .eq("organization_id", context.organizationId)
    .order(orderColumn, { ascending: false });
  if (error) throw error;
  return (data ?? []) as T[];
}

export const loadMobileClients = (context: OrganizationContext) =>
  listSection<Client>(context, "clients", CLIENT_COLUMNS, "updated_at");
export const loadMobileContent = (context: OrganizationContext) =>
  listSection<ContentItem>(context, "content_items", CONTENT_COLUMNS, "updated_at");
export const loadMobileKnowledge = (context: OrganizationContext) =>
  listSection<KnowledgeItem>(context, "knowledge_items", KNOWLEDGE_COLUMNS, "updated_at");
export const loadMobileFinance = (context: OrganizationContext) =>
  listSection<FinanceTransaction>(context, "finance_transactions", FINANCE_COLUMNS, "updated_at");
export const loadMobileActivity = (context: OrganizationContext) =>
  listSection<ActivityEvent>(context, "activity_events", ACTIVITY_COLUMNS, "created_at");

// Linked-project counts for the client cards (web counts
// projects.client_id per client).
export async function loadMobileClientProjectCounts(context: OrganizationContext): Promise<Record<string, number>> {
  const client = requireSupabase();
  await validateOrganizationContext(context);
  const { data, error } = await client
    .from("projects")
    .select("client_id")
    .eq("organization_id", context.organizationId)
    .not("client_id", "is", null);
  if (error) throw error;
  const counts: Record<string, number> = {};
  for (const row of (data ?? []) as Array<{ client_id: string | null }>) {
    if (row.client_id) counts[row.client_id] = (counts[row.client_id] ?? 0) + 1;
  }
  return counts;
}

// Activity + notification write with the same titles and rule as the web
// (lib/events/activity-service.ts). Non-fatal like the web: a failed log
// never rolls back the section write that already succeeded.
async function recordSectionActivity(
  context: OrganizationContext,
  module: ActivityModule,
  activity: SectionActivity,
  entityId: string | null,
): Promise<void> {
  try {
    const client = requireSupabase();
    const { data, error } = await client.from("activity_events").insert({
      user_id: context.userId,
      organization_id: context.organizationId,
      module,
      action: activity.action,
      entity_id: entityId,
      title: activity.title,
      description: activity.description,
      metadata: {},
    }).select("id").single();
    if (error || !data) return;
    const rule = notificationRule({ module, action: activity.action, description: activity.description });
    if (!rule) return;
    await client.from("notifications").insert({
      user_id: context.userId,
      organization_id: context.organizationId,
      activity_event_id: data.id,
      module,
      priority: rule.priority,
      title: activity.title,
      message: rule.message,
      entity_id: entityId,
    });
  } catch {
    // Mirrors the web logActivity warning path.
  }
}

async function saveSectionRow<T extends { id: string }>(
  context: OrganizationContext,
  table: string,
  columns: string,
  input: object,
  current: T | null | undefined,
  links: Array<{ table: string; id: string | null }>,
): Promise<T> {
  const client = requireSupabase();
  await validateOrganizationContext(context, current ? "update" : "create");
  for (const link of links) {
    if (link.id) await requireOrganizationRecord(context, link.table, link.id);
  }
  if (current) {
    const { data, error } = await client
      .from(table)
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq("id", current.id)
      .eq("organization_id", context.organizationId)
      .eq("user_id", context.userId)
      .select(columns)
      .single();
    if (error) throw error;
    if (!data) throw new Error("تعذر تحديث العنصر؛ قد يكون من إنشاء عضو آخر.");
    return data as unknown as T;
  }
  const { data, error } = await client
    .from(table)
    .insert({ ...input, user_id: context.userId, organization_id: context.organizationId })
    .select(columns)
    .single();
  if (error) throw error;
  return data as unknown as T;
}

export async function saveMobileClient(context: OrganizationContext, raw: RawClientInput, current?: Client | null): Promise<Client> {
  const input = normalizeClientInput(raw);
  const saved = await saveSectionRow<Client>(context, "clients", CLIENT_COLUMNS, input, current, []);
  await recordSectionActivity(context, "clients", sectionActivity("clients", input, current), saved.id);
  return saved;
}

export async function saveMobileContent(context: OrganizationContext, raw: RawContentInput, current?: ContentItem | null): Promise<ContentItem> {
  const input = normalizeContentInput(raw);
  const saved = await saveSectionRow<ContentItem>(context, "content_items", CONTENT_COLUMNS, input, current, [
    { table: "projects", id: input.project_id },
    { table: "clients", id: input.client_id },
  ]);
  await recordSectionActivity(context, "content", sectionActivity("content", input, current), saved.id);
  return saved;
}

export async function saveMobileKnowledge(context: OrganizationContext, raw: RawKnowledgeInput, current?: KnowledgeItem | null): Promise<KnowledgeItem> {
  const input = normalizeKnowledgeInput(raw);
  const saved = await saveSectionRow<KnowledgeItem>(context, "knowledge_items", KNOWLEDGE_COLUMNS, input, current, []);
  await recordSectionActivity(context, "knowledge", sectionActivity("knowledge", input, current), saved.id);
  return saved;
}

export async function saveMobileFinance(context: OrganizationContext, raw: RawFinanceInput, current?: FinanceTransaction | null): Promise<FinanceTransaction> {
  const input = normalizeFinanceInput(raw);
  const saved = await saveSectionRow<FinanceTransaction>(context, "finance_transactions", FINANCE_COLUMNS, input, current, [
    { table: "projects", id: input.project_id },
    { table: "clients", id: input.client_id },
  ]);
  await recordSectionActivity(context, "finance", sectionActivity("finance", input, current), saved.id);
  return saved;
}

async function deleteSectionRow(
  context: OrganizationContext,
  table: string,
  module: SectionModule,
  item: Client | ContentItem | KnowledgeItem | FinanceTransaction,
): Promise<void> {
  const client = requireSupabase();
  await validateOrganizationContext(context, "delete");
  const { data, error } = await client
    .from(table)
    .delete()
    .eq("id", item.id)
    .eq("organization_id", context.organizationId)
    .select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("تعذر حذف العنصر؛ تحقق من صلاحيتك.");
  await recordSectionActivity(context, module, sectionDeleteActivity(module, item), item.id);
}

export const deleteMobileClient = (context: OrganizationContext, item: Client) =>
  deleteSectionRow(context, "clients", "clients", item);
export const deleteMobileContent = (context: OrganizationContext, item: ContentItem) =>
  deleteSectionRow(context, "content_items", "content", item);
export const deleteMobileKnowledge = (context: OrganizationContext, item: KnowledgeItem) =>
  deleteSectionRow(context, "knowledge_items", "knowledge", item);
export const deleteMobileFinance = (context: OrganizationContext, item: FinanceTransaction) =>
  deleteSectionRow(context, "finance_transactions", "finance", item);

// Web clear deletes by user_id alone (every organization the user belongs
// to); mobile scopes to the selected organization so switching tenants
// cannot wipe another tenant's log. RLS still requires delete permission.
export async function clearMobileActivity(context: OrganizationContext): Promise<void> {
  const client = requireSupabase();
  await validateOrganizationContext(context, "delete");
  const { error } = await client
    .from("activity_events")
    .delete()
    .eq("user_id", context.userId)
    .eq("organization_id", context.organizationId);
  if (error) throw error;
}
