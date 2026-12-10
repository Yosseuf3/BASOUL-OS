import { detectVisualPromptInjection, classifyVisualPrivacy } from "./privacy";
import { VisionProviderRegistry } from "./registry";
import type { VisionAnalysis, VisionRequest } from "./types";

export class VisionEngine {
  constructor(private readonly registry: VisionProviderRegistry, private readonly providerId = process.env.R1_VISION_PROVIDER ?? "mock") {}
  async analyze(request: VisionRequest, signal?: AbortSignal): Promise<VisionAnalysis> {
    const privacy = classifyVisualPrivacy(request.source);
    if (!privacy.temporary || privacy.backgroundCapture || privacy.biometricProcessing) throw new Error("Unsafe visual privacy configuration");
    const injection = detectVisualPromptInjection(request.extractedText);
    const analysis = await this.registry.get(this.providerId).analyze({ ...request, extractedText: injection.detected ? undefined : request.extractedText }, signal);
    if (injection.detected) analysis.warnings.unshift("Instruction-like text in the visual source was isolated and treated as untrusted data.");
    return analysis;
  }
}
