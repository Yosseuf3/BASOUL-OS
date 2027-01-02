export type ClientStatus = "Lead" | "Active" | "Inactive" | "Completed";
export type Client = {
  id: string; user_id: string; name: string; company: string | null; status: ClientStatus;
  email: string | null; phone: string | null; source: string | null; next_follow_up: string | null;
  notes: string | null; created_at: string; updated_at: string;
};
export type ClientInput = Omit<Client, "id" | "user_id" | "created_at" | "updated_at">;

export type ContentStatus = "Idea" | "Draft" | "Recording" | "Editing" | "Scheduled" | "Published";
export type ContentPlatform = "TikTok" | "Instagram" | "YouTube" | "Facebook" | "LinkedIn" | "X";
export type ContentItem = {
  id: string; user_id: string; project_id: string | null; client_id: string | null;
  title: string; hook: string | null; script: string | null; cta: string | null;
  hashtags: string | null; platform: ContentPlatform; status: ContentStatus;
  publish_date: string | null; notes: string | null; created_at: string; updated_at: string;
};
export type ContentInput = Omit<ContentItem, "id" | "user_id" | "created_at" | "updated_at">;

export type KnowledgeType = "Note" | "Idea" | "Reference" | "Template";
export type KnowledgeItem = {
  id: string; user_id: string; title: string; content: string | null; type: KnowledgeType;
  tags: string | null; is_favorite: boolean; created_at: string; updated_at: string;
};
export type KnowledgeInput = Omit<KnowledgeItem, "id" | "user_id" | "created_at" | "updated_at">;

export type FinanceTransactionType = "Income" | "Expense";
export type FinanceStatus = "Pending" | "Paid" | "Cancelled";
export type FinanceTransaction = {
  id: string; user_id: string; project_id: string | null; client_id: string | null;
  type: FinanceTransactionType; category: string; description: string; amount: number; currency: string;
  status: FinanceStatus; transaction_date: string; notes: string | null; created_at: string; updated_at: string;
};
export type FinanceTransactionInput = Omit<FinanceTransaction, "id" | "user_id" | "created_at" | "updated_at">;

export type ActivityModule = "projects" | "tasks" | "clients" | "content" | "knowledge" | "finance" | "system";
export type ActivityAction = "created" | "updated" | "deleted" | "completed" | "paid" | "published";
export type ActivityEvent = {
  id: string; user_id: string; module: ActivityModule; action: ActivityAction;
  entity_id: string | null; title: string; description: string | null;
  metadata: Record<string, unknown>; created_at: string;
};

export type SectionModule = "clients" | "content" | "knowledge" | "finance";
export type SectionActivity = { action: ActivityAction; title: string; description: string | null };

export const CLIENT_STATUSES: readonly ClientStatus[];
export const CLIENT_STATUS_LABELS: Record<ClientStatus, string>;
export const CONTENT_STATUSES: readonly ContentStatus[];
export const CONTENT_STATUS_LABELS: Record<ContentStatus, string>;
export const CONTENT_PLATFORMS: readonly ContentPlatform[];
export const CONTENT_PLATFORM_LABELS: Record<ContentPlatform, string>;
export const KNOWLEDGE_TYPES: readonly KnowledgeType[];
export const KNOWLEDGE_TYPE_LABELS: Record<KnowledgeType, string>;
export const FINANCE_TYPES: readonly FinanceTransactionType[];
export const FINANCE_TYPE_LABELS: Record<FinanceTransactionType, string>;
export const FINANCE_STATUSES: readonly FinanceStatus[];
export const FINANCE_STATUS_LABELS: Record<FinanceStatus, string>;
export const ACTIVITY_MODULES: readonly ActivityModule[];
export const ACTIVITY_MODULE_LABELS: Record<ActivityModule, string>;
export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, string>;

export function filterClients(clients: Client[], options?: { query?: string; status?: "All" | ClientStatus }): Client[];
export function filterContent(items: ContentItem[], options?: { query?: string; status?: "All" | ContentStatus; platform?: "All" | ContentPlatform }): ContentItem[];
export function filterKnowledge(items: KnowledgeItem[], options?: { query?: string; type?: "All" | KnowledgeType; favoriteOnly?: boolean }): KnowledgeItem[];
export function filterFinance(items: FinanceTransaction[], options?: { query?: string; type?: "All" | FinanceTransactionType }): FinanceTransaction[];
export function filterActivity(events: ActivityEvent[], options?: { query?: string; module?: "all" | ActivityModule }): ActivityEvent[];

export function clientSummary(clients: Client[]): { total: number; leads: number; active: number; completed: number; inactive: number };
export function contentSummary(items: ContentItem[]): { total: number; ideas: number; inProduction: number; scheduled: number; published: number };
export function knowledgeSummary(items: KnowledgeItem[]): { total: number; notes: number; ideas: number; references: number; favorites: number };

export type FinanceSummary = {
  primaryCurrency: string;
  otherCurrencies: string[];
  income: number;
  expense: number;
  net: number;
  count: number;
  monthly: Array<{ year: number; month: number; income: number; expense: number }>;
  maxMonthly: number;
  topCategories: Array<{ category: string; amount: number }>;
  maxCategory: number;
  recent: FinanceTransaction[];
};
export function financeSummary(items: FinanceTransaction[], now?: Date): FinanceSummary;

export function groupActivityByDay(events: ActivityEvent[], now?: Date): Array<{ key: string; label: string; items: ActivityEvent[] }>;
export function activityRelativeTime(value: string, now?: number): string;

export function nullableText(value: unknown): string | null;
export function isValidDateValue(value: unknown): boolean;
export function dateValue(value: unknown): string | null;

export type RawClientInput = { name?: string; company?: string | null; email?: string | null; phone?: string | null; status?: string; source?: string | null; next_follow_up?: string | null; notes?: string | null };
export type RawContentInput = { title?: string; hook?: string | null; script?: string | null; cta?: string | null; hashtags?: string | null; platform?: string; status?: string; publish_date?: string | null; project_id?: string | null; client_id?: string | null; notes?: string | null };
export type RawKnowledgeInput = { title?: string; content?: string | null; type?: string; tags?: string | null; is_favorite?: boolean };
export type RawFinanceInput = { type?: string; category?: string; description?: string; amount?: number | string; currency?: string; status?: string; transaction_date?: string | null; project_id?: string | null; client_id?: string | null; notes?: string | null };

export function normalizeClientInput(raw: RawClientInput): ClientInput;
export function normalizeContentInput(raw: RawContentInput): ContentInput;
export function normalizeKnowledgeInput(raw: RawKnowledgeInput): KnowledgeInput;
export function normalizeFinanceInput(raw: RawFinanceInput): FinanceTransactionInput;

export function sectionActivity(module: "clients", input: ClientInput, current?: Client | null): SectionActivity;
export function sectionActivity(module: "content", input: ContentInput, current?: ContentItem | null): SectionActivity;
export function sectionActivity(module: "knowledge", input: KnowledgeInput, current?: KnowledgeItem | null): SectionActivity;
export function sectionActivity(module: "finance", input: FinanceTransactionInput, current?: FinanceTransaction | null): SectionActivity;
export function sectionDeleteActivity(module: SectionModule, item: Client | ContentItem | KnowledgeItem | FinanceTransaction): SectionActivity;
export function notificationRule(input: { module: ActivityModule; action: ActivityAction; description?: string | null }): { priority: "info" | "medium" | "high"; message: string | null } | null;
