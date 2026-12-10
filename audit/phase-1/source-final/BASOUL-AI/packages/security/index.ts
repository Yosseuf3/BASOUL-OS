import { z } from "zod";
const Message = z.object({ role: z.enum(["system", "user", "assistant", "tool"]), content: z.string().trim().min(1).max(12_000) });
const Input = z.object({
  messages: z.array(Message).min(1).max(50),
  memoryEnabled: z.boolean().optional(),
  privateSession: z.boolean().optional(),
  personalityMode: z.enum(["companion", "executive", "engineering", "creative", "research", "quiet"]).optional(),
  excludedMemoryIds: z.array(z.string().uuid()).max(100).optional(),
  sessionId: z.string().uuid().optional(),
}).strict();
export function validateConversationInput(input: unknown): { ok: true; messages: z.infer<typeof Message>[] } | { ok: false; error: string } { const result = Input.safeParse(input); return result.success ? { ok: true, messages: result.data.messages } : { ok: false, error: "Invalid conversation request" } }
export function containsSensitiveMaterial(value: string) { return /(?:sk-[a-z0-9_-]{20,}|password\s*[:=]|api[_ -]?key\s*[:=])/i.test(value) }
export class SlidingWindowRateLimiter { #hits = new Map<string, number[]>(); constructor(private readonly limit = 20, private readonly windowMs = 60_000) {} allow(key: string, now = Date.now()) { const recent = (this.#hits.get(key) ?? []).filter((time) => now - time < this.windowMs); if (recent.length >= this.limit) return false; recent.push(now); this.#hits.set(key, recent); return true } }
