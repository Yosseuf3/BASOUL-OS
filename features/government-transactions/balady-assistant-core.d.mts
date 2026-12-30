export type BaladyAssistantRow = {
  requestNumber: string;
  rawStatus: string;
  serviceName?: string | null;
  beneficiaryName?: string | null;
  city?: string | null;
  requestDate?: string | null;
  lastMovementText?: string | null;
  lastMovementDate?: string | null;
};

export const BALADY_ASSISTANT_OS_ORIGIN: string;
export const BALADY_ASSISTANT_HASH_PREFIX: string;
export const BALADY_ASSISTANT_MAX_ROWS: number;

export function collectBaladyAssistantRows(doc: Document): BaladyAssistantRow[];
export function baladyAssistantRowsToText(rows: BaladyAssistantRow[]): string;
export function encodeBaladyAssistantHash(rows: BaladyAssistantRow[]): string;
export function decodeBaladyAssistantHash(hash: string): string | null;
export function buildBaladyAssistantBookmarklet(origin?: string): string;
export function detectBaladyAssistantInstallSurface(input?: {
  userAgent?: string;
  maxTouchPoints?: number;
  coarsePointer?: boolean;
  viewportWidth?: number;
}): "mobile" | "desktop";
