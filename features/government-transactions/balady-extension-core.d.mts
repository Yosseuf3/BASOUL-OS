export const BALADY_EXTENSION_PERMISSIONS: string[];
export const BALADY_EXTENSION_BASE_PATH: string;
export const BALADY_EXTENSION_FILES: string[];
export const BALADY_EXTENSION_DOWNLOAD_NAME: string;
export const BALADY_EXTENSION_FOLDER_NAME: string;

export function isBaladyHostname(hostname: string): boolean;
export function buildBaladyExtensionExtractorSource(): string;
export function crc32(bytes: Uint8Array): number;
export function buildStoreZip(
  entries: { name: string; data: string | Uint8Array }[],
): Uint8Array;
