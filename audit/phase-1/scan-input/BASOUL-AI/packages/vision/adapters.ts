import type { VisionAnalysis, VisionProvider, VisionRequest } from "./types";

export interface OpenAIVisionClient { analyze(request: VisionRequest, signal?: AbortSignal): Promise<VisionAnalysis>; health(): Promise<boolean> }
export class OpenAIVisionAdapter implements VisionProvider {
  readonly id = "openai";
  readonly capabilities = { image: true, document: true, screen: true, ocr: true, regions: true, charts: true, architecture: true, grounding: true } as const;
  constructor(private readonly client: OpenAIVisionClient) {}
  analyze(request: VisionRequest, signal?: AbortSignal) { return this.client.analyze(request, signal); }
  async health() { return { healthy: await this.client.health(), provider: this.id }; }
}

export type FutureVisionAdapter = "google" | "local" | "ollama-multimodal";
