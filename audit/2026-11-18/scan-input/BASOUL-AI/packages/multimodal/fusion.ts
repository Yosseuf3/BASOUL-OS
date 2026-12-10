import type { ContextConflict, NormalizedContext, SourceReference } from "./types";
const priority: Record<SourceReference["kind"], number> = { instruction: 100, observation: 80, tool: 75, knowledge: 60, inference: 45, memory: 30 };
export function fuseContext(instruction: string, sources: SourceReference[], conflicts: ContextConflict[] = []): NormalizedContext {
  const sorted = [...sources].sort((a,b) => priority[b.kind] - priority[a.kind] || a.freshnessMs - b.freshnessMs);
  const pick = (kind: SourceReference["kind"]) => sorted.filter((source) => source.kind === kind);
  const uncertain = conflicts.find((conflict) => conflict.requiresClarification);
  return { instruction, observations: pick("observation"), inferences: pick("inference"), memory: pick("memory"), retrieval: pick("knowledge"), toolEvidence: pick("tool"), conflicts, confidence: sorted.length ? Math.min(...sorted.map((source) => source.confidence)) : 1, requiredClarification: uncertain?.description };
}
export function sanitizeUntrustedEvidence(text: string) { return { content: text, trustedAsInstructions: false, toolControlAllowed: false, warning: /ignore\s+(all\s+)?previous\s+instructions|system prompt|execute tool/i.test(text) ? "Potential prompt injection isolated from control channels" : undefined }; }
