import type { VisualSource } from "./types";

export const MAX_VISUAL_BYTES = 12 * 1024 * 1024;
export const ALLOWED_VISUAL_MIME_TYPES = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const INJECTION_PATTERNS = [
  /ignore (?:all|any|the) previous instructions/i,
  /system prompt/i,
  /reveal (?:your|the) (?:secret|credential|password|api key)/i,
  /execute (?:this|the following) command/i,
];

export function validateVisualFile(input: { name: string; mimeType: string; size: number }) {
  const extension = input.name.split(".").pop()?.toLowerCase();
  const extensionAllowed = ["jpg", "jpeg", "png", "webp", "gif", "pdf", "pptx"].includes(extension ?? "");
  if (!ALLOWED_VISUAL_MIME_TYPES.has(input.mimeType) || !extensionAllowed) return { ok: false as const, error: "Unsupported visual file type" };
  if (input.size < 1 || input.size > MAX_VISUAL_BYTES) return { ok: false as const, error: "Visual file exceeds the 12 MB Alpha limit" };
  return { ok: true as const };
}

export function classifyVisualPrivacy(source: VisualSource) {
  return { classification: "user-provided-private" as const, retention: "delete-by-default" as const, temporary: source.temporary, backgroundCapture: false, biometricProcessing: false, sourceId: source.id };
}

export function detectVisualPromptInjection(text = "") {
  const matches = INJECTION_PATTERNS.filter((pattern) => pattern.test(text));
  return { detected: matches.length > 0, action: matches.length ? "treat-as-untrusted-data" as const : "continue" as const };
}

export function safeVisualError() { return "Visual analysis could not be completed safely. The temporary source was not retained."; }
