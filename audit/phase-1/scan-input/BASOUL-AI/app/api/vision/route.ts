import { MockVisionProvider, VisionEngine, VisionProviderRegistry, validateVisualFile, visualEvidenceForAgency } from "@/packages/vision";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  mode: z.enum(["image", "document", "screen", "architecture"]),
  source: z.object({
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(180),
    mimeType: z.string().max(120),
    size: z.number().int().positive(),
    pageCount: z.number().int().positive().max(500).optional(),
    capturedBy: z.enum(["upload", "screen", "window", "region", "browser-tab"]),
  }),
  question: z.string().trim().max(1_000).optional(),
  userConstraints: z.array(z.string().trim().max(300)).max(20).optional(),
  extractedText: z.string().max(8_000).optional(),
}).strict();

const registry = new VisionProviderRegistry().register(new MockVisionProvider());
const engine = new VisionEngine(registry);

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 32_000) return Response.json({ error: "Vision request metadata is too large" }, { status: 413 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid visual analysis request" }, { status: 400 });
  const validation = validateVisualFile(parsed.data.source);
  if (!validation.ok && parsed.data.mode !== "screen") return Response.json({ error: validation.error }, { status: 415 });
  const source = { ...parsed.data.source, temporary: true as const };
  try {
    const analysis = await engine.analyze({ source, mode: parsed.data.mode, question: parsed.data.question, userConstraints: parsed.data.userConstraints, extractedText: parsed.data.extractedText }, request.signal);
    return Response.json({ analysis, agencyEvidence: visualEvidenceForAgency(analysis), stored: false, expiresAt: null, externalActionAllowed: false }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "Visual analysis could not be completed safely. The temporary source was not retained." }, { status: 500 });
  }
}

export async function DELETE() {
  return Response.json({ deleted: true, retainedSources: 0 }, { headers: { "cache-control": "no-store" } });
}
