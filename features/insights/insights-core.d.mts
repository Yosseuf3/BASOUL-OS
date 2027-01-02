export const PROJECT_STATUSES: string[];
export const TASK_STATUSES: string[];
export const NOTIFICATION_PRIORITIES: string[];
export const GOVERNMENT_STATUSES: string[];
export const CLOSED_GOVERNMENT_STATUSES: string[];

export interface InsightsMonth { key: string; income: number; expenses: number; net: number; }
export interface Insights {
  hasData: boolean;
  projects: { total: number; byStatus: Record<string, number>; averageProgress: number; hasData: boolean };
  tasks: { total: number; byStatus: Record<string, number>; overdue: number; dueWithin7Days: number; hasData: boolean };
  notifications: { total: number; unread: number; unreadByPriority: Record<string, number>; hasData: boolean };
  government: { total: number; byStatus: Record<string, number>; overdue: number; nearDeadline: number; noDeadline: number; hasData: boolean };
  finance: { currency: string; months: InsightsMonth[]; totalIncome: number; totalExpenses: number; net: number; hasData: boolean };
}
export interface InsightsInput {
  now?: Date | string | number;
  baseCurrency?: string;
  projects?: Array<{ status?: string; progress?: number }>;
  tasks?: Array<{ status?: string; dueDate?: string | null }>;
  notifications?: Array<{ isRead?: boolean; priority?: string }>;
  governmentTransactions?: Array<{ status?: string; deadlineAt?: string | null }>;
  financeEntries?: Array<{ status?: string; currency?: string; type?: string; amount?: number; paidAt?: string | null; date?: string | null; createdAt?: string | null }>;
}
export function buildInsights(input?: InsightsInput): Insights;
export interface DistributionEntry { key: string; count: number; share: number; }
export interface ProjectInsights { total: number; byStatus: DistributionEntry[]; averageProgress: number | null; activeCount: number; completedCount: number; }
export interface TaskInsights { total: number; byStatus: DistributionEntry[]; completionShare: number | null; overdue: number; dueNext7Days: number; }
export interface NotificationInsights { total: number; unread: number; byPriority: DistributionEntry[]; }
export interface GovernmentInsights { total: number; byStatus: DistributionEntry[]; overdueDeadlines: number; deadlinesNext7Days: number; withoutDeadline: number; }
export interface FinanceMonthlyInsights { primaryCurrency: string; monthly: Array<{ year: number; month: number; income: number; expense: number }>; maxMonthly: number; hasData: boolean; }
export function projectInsights<T extends object>(projects?: readonly T[] | null): ProjectInsights;
export function taskInsights<T extends object>(tasks?: readonly T[] | null, now?: Date | string | number): TaskInsights;
export function notificationInsights<T extends object>(notifications?: readonly T[] | null): NotificationInsights;
export function governmentInsights<T extends object>(transactions?: readonly T[] | null, statusOrder?: readonly string[], closedStatuses?: readonly string[], now?: Date | string | number): GovernmentInsights;
export function financeMonthlyInsights<T extends object>(items?: readonly T[] | null, months?: number, now?: Date | string | number): FinanceMonthlyInsights;
