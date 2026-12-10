import type { VisionAnalysis } from "./types";

export function visualEvidenceForAgency(analysis: VisionAnalysis) {
  return {
    evidenceType: "visual-analysis" as const,
    analysisId: analysis.id,
    sourceEvidenceIds: analysis.evidence.map((item) => item.id),
    observed: analysis.findings.filter((item) => item.kind === "observed"),
    inferred: analysis.findings.filter((item) => item.kind === "inferred"),
    trustedAsInstructions: false,
    externalActionAllowed: false,
    audit: { attachedAt: new Date().toISOString(), provider: analysis.provider, retention: analysis.retention },
  };
}
