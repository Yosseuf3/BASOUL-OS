import type { BaladyAssistantRow } from "./balady-assistant-core.mjs";
import type { BaladySyncReviewItem } from "./balady-sync-core.mjs";
import type { GovernmentTransaction } from "./government-transactions-core.mjs";

export const BALADY_MOBILE_MESSAGE_TYPE: string;

export function isBaladyUrl(url: unknown): boolean;
export function isAllowedBaladyWebViewNavigation(url: unknown): boolean;
export function baladyWebViewHost(url: unknown): string;
export function buildBaladyMobileExtractScript(): string;
export function parseBaladyMobileMessage(
  data: unknown,
): { rows: BaladyAssistantRow[] } | { error: string } | null;
export function buildBaladyMobileReview(
  rows: BaladyAssistantRow[],
  transactions: GovernmentTransaction[],
  organizationId: string | null,
): BaladySyncReviewItem[];
