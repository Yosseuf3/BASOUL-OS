import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeUntrustedEvidence } from "@/packages/multimodal/fusion";

const requestSchema = z.object({ action: z.enum(["create", "turn", "interrupt", "export", "delete"]), sessionId: z.string().max(100).optional(), text: z.string().max(20_000).optional(), modalities: z.array(z.enum(["text", "voice", "image", "document", "screen"])).max(5).default(["text"]), consent: z.boolean().default(false) });
const windows = new Map<string, { count: number; resetAt: number }>();
function allowed(key: string) { const now = Date.now(); const entry = windows.get(key); if (!entry || entry.resetAt < now) { windows.set(key, { count: 1, resetAt: now + 60_000 }); return true; } entry.count += 1; return entry.count <= 30; }
export async function POST(request: NextRequest) {
  if (!allowed(request.headers.get("x-forwarded-for") ?? "local")) return NextResponse.json({ error: "Request limit reached. Try again shortly." }, { status: 429 });
  if (Number(request.headers.get("content-length") ?? 0) > 2_000_000) return NextResponse.json({ error: "Multimodal request is too large." }, { status: 413 });
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid multimodal request." }, { status: 400 });
  const { action, modalities, consent, text = "" } = parsed.data;
  if (modalities.some((modality) => modality !== "text") && !consent) return NextResponse.json({ error: "Explicit capture consent is required." }, { status: 403 });
  const evidence = sanitizeUntrustedEvidence(text);
  return NextResponse.json({ ok: true, action, sessionId: parsed.data.sessionId ?? `session_${crypto.randomUUID()}`, stored: false, rawAudioRetained: false, externalWrites: false, evidence, timestamp: Date.now() }, { headers: { "cache-control": "no-store" } });
}
export async function DELETE() { return NextResponse.json({ ok: true, deleted: true, sourceDataRetained: false }, { headers: { "cache-control": "no-store" } }); }
