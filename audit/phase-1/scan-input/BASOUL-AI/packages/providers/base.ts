import { ProviderError, type ChatRequest, type ChatResponse, type EmbeddingRequest, type EmbeddingResponse, type HealthCheck, type LLMProvider, type ProviderCapabilities, type ProviderId, type RetryPolicy, type StreamEvent } from "./types";

export const defaultRetryPolicy: RetryPolicy = { maxAttempts: 3, baseDelayMs: 250, maxDelayMs: 2_000, retryableCodes: ["rate_limit", "timeout", "unavailable"] };
export async function withRetry<T>(provider: ProviderId, operation: () => Promise<T>, policy = defaultRetryPolicy): Promise<T> { let last: unknown; for (let attempt = 1; attempt <= policy.maxAttempts; attempt++) { try { return await operation() } catch (error) { last = error; const retryable = error instanceof ProviderError && error.retryable && policy.retryableCodes.includes(error.code); if (!retryable || attempt === policy.maxAttempts) throw error; const delay = Math.min(policy.baseDelayMs * 2 ** (attempt - 1), policy.maxDelayMs); await new Promise((resolve) => setTimeout(resolve, delay)) } } throw new ProviderError(provider, "unknown", "Retry policy exhausted", false, last) }

export abstract class AdapterScaffold implements LLMProvider {
  abstract readonly id: ProviderId;
  abstract readonly capabilities: ProviderCapabilities;
  constructor(readonly model: string, protected readonly configured: boolean) {}
  protected unavailable(feature: string): never { throw new ProviderError(this.id, this.configured ? "unsupported" : "authentication", `${this.id} ${feature} is not connected in Alpha`, false) }
  async chat<TStructured = unknown>(request: ChatRequest): Promise<ChatResponse<TStructured>> { void request; return this.unavailable("chat") }
  async *stream(request: ChatRequest): AsyncIterable<StreamEvent> { void request; yield { type: "error", error: new ProviderError(this.id, "unsupported", `${this.id} streaming is not connected in Alpha`) } }
  async embed(request: EmbeddingRequest): Promise<EmbeddingResponse> { void request; return this.unavailable("embeddings") }
  async health(): Promise<HealthCheck> { return { healthy: false, provider: this.id, latencyMs: 0, message: this.configured ? "Adapter scaffold ready" : "Not configured", checkedAt: new Date().toISOString() } }
}
