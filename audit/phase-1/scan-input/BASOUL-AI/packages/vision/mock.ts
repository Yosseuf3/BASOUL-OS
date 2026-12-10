import type { ArchitectureStructure, VisionAnalysis, VisionProvider, VisionRequest, VisualEvidence, VisualFinding } from "./types";

const capabilities = { image: true, document: true, screen: true, ocr: true, regions: true, charts: true, architecture: true, grounding: true } as const;

function evidence(sourceId: string, page = 1): VisualEvidence[] {
  return [
    { id: "evidence-overview", sourceId, page, region: { page, x: 0.04, y: 0.04, width: 0.92, height: 0.92, label: "Visible source area" } },
    { id: "evidence-primary", sourceId, page, region: { page, x: 0.12, y: 0.16, width: 0.52, height: 0.46, label: "Primary observed region" } },
  ];
}

function standardFindings(request: VisionRequest): VisualFinding[] {
  const label = request.mode === "document" ? "page layout and content regions" : request.mode === "screen" ? "visible interface structure and controls" : "visible composition, objects, and regions";
  return [
    { id: "finding-observed", kind: "observed", statement: `The source contains ${label}.`, confidence: 0.94, evidenceIds: ["evidence-overview"] },
    { id: "finding-inferred", kind: "inferred", statement: "The primary region appears to carry the source's main informational intent.", confidence: 0.68, evidenceIds: ["evidence-primary"] },
  ];
}

function architecture(): ArchitectureStructure {
  return {
    planType: "floor-plan",
    rooms: ["Room A", "Room B", "Circulation"],
    elements: [
      { type: "wall", label: "Visible wall network", evidenceId: "evidence-overview", confidence: 0.91 },
      { type: "door", label: "Possible door opening", evidenceId: "evidence-primary", confidence: 0.73 },
      { type: "dimension", label: "Dimension annotation present; value requires readable source", evidenceId: "evidence-primary", confidence: 0.61 },
    ],
    issues: ["Load-bearing status cannot be confirmed visually.", "Exact dimensions are not claimed without legible dimension text."],
    questions: ["Which drawing scale and revision should govern the review?", "Which user-stated constraints should be checked?"],
  };
}

export class MockVisionProvider implements VisionProvider {
  readonly id = "mock";
  readonly capabilities = capabilities;
  async analyze(request: VisionRequest, signal?: AbortSignal): Promise<VisionAnalysis> {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const citations = evidence(request.source.id);
    const findings = request.mode === "architecture"
      ? [
          { id: "finding-observed", kind: "observed" as const, statement: "A plan-like drawing with bounded spaces, line networks, openings, and annotations is visible.", confidence: 0.9, evidenceIds: ["evidence-overview"] },
          { id: "finding-inferred", kind: "inferred" as const, statement: "The connected spaces may represent rooms and circulation; engineering function is unconfirmed.", confidence: 0.65, evidenceIds: ["evidence-primary"] },
        ]
      : standardFindings(request);
    return { id: crypto.randomUUID(), mode: request.mode, provider: this.id, status: "complete", summary: request.mode === "architecture" ? "Architecture review foundation complete with explicit uncertainty." : "Deterministic visual analysis complete.", findings, evidence: citations, architecture: request.mode === "architecture" ? architecture() : undefined, warnings: ["Mock analysis demonstrates contracts and evidence flow; it does not claim unreadable text or hidden state."], createdAt: new Date().toISOString(), retention: "delete-by-default" };
  }
  async health() { return { healthy: true, provider: this.id, message: "Deterministic mock vision provider ready" }; }
}
