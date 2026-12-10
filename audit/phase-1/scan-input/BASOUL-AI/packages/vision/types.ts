export type VisionMode = "image" | "document" | "screen" | "architecture";
export type FindingKind = "observed" | "inferred" | "retrieved" | "recommended";

export type VisualRegion = {
  page?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
};

export type VisualSource = {
  id: string;
  name: string;
  mimeType: string;
  pageCount?: number;
  capturedBy: "upload" | "screen" | "window" | "region" | "browser-tab";
  temporary: true;
};

export type VisualEvidence = {
  id: string;
  sourceId: string;
  page?: number;
  region?: VisualRegion;
  excerpt?: string;
};

export type VisualFinding = {
  id: string;
  kind: FindingKind;
  statement: string;
  confidence: number;
  evidenceIds: string[];
};

export type ArchitectureStructure = {
  planType: "floor-plan" | "site-plan" | "section" | "elevation" | "unknown";
  rooms: string[];
  elements: Array<{ type: "wall" | "door" | "window" | "stair" | "dimension" | "annotation" | "grid"; label: string; evidenceId: string; confidence: number }>;
  issues: string[];
  questions: string[];
};

export type VisionAnalysis = {
  id: string;
  mode: VisionMode;
  provider: string;
  status: "complete" | "partial";
  summary: string;
  findings: VisualFinding[];
  evidence: VisualEvidence[];
  architecture?: ArchitectureStructure;
  warnings: string[];
  createdAt: string;
  retention: "delete-by-default";
};

export type VisionRequest = {
  source: VisualSource;
  mode: VisionMode;
  question?: string;
  userConstraints?: string[];
  extractedText?: string;
};

export type VisionCapabilities = {
  image: boolean;
  document: boolean;
  screen: boolean;
  ocr: boolean;
  regions: boolean;
  charts: boolean;
  architecture: boolean;
  grounding: boolean;
};

export interface VisionProvider {
  readonly id: string;
  readonly capabilities: VisionCapabilities;
  analyze(request: VisionRequest, signal?: AbortSignal): Promise<VisionAnalysis>;
  health(): Promise<{ healthy: boolean; provider: string; message?: string }>;
}
