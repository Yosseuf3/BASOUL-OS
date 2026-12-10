import { ProviderError, type ChatRequest, type ChatResponse, type LLMProvider, type ProviderId, type StreamEvent } from "./types";
export class ProviderRegistry {
  #providers = new Map<ProviderId, LLMProvider>();
  register(provider: LLMProvider) { this.#providers.set(provider.id, provider); return this }
  get(id: ProviderId) { const provider = this.#providers.get(id); if (!provider) throw new ProviderError(id, "unavailable", `Provider is not registered: ${id}`); return provider }
  has(id: ProviderId) { return this.#providers.has(id) }
  list() { return [...this.#providers.values()].map(({ id, capabilities }) => ({ id, capabilities })) }
}
export type RuntimeSelection = { primary: ProviderId; fallbacks?: ProviderId[] };
export class ProviderRouter {
  constructor(private readonly registry: ProviderRegistry, private selection: RuntimeSelection) {}
  select(selection: RuntimeSelection) { this.selection = selection }
  current() { return { ...this.selection, fallbacks: [...(this.selection.fallbacks ?? [])] } }
  async chat<TStructured = unknown>(request: ChatRequest): Promise<ChatResponse<TStructured>> { const chain = [this.selection.primary, ...(this.selection.fallbacks ?? [])]; let lastError: unknown; for (const id of chain) { try { const provider = this.registry.get(id); const health = await provider.health(); if (!health.healthy) throw new ProviderError(id, "unavailable", health.message ?? "Provider unhealthy", true); return await provider.chat<TStructured>(request) } catch (error) { lastError = error } } throw new ProviderError(this.selection.primary, "unavailable", "All configured providers failed", false, lastError) }
  async *stream(request: ChatRequest): AsyncIterable<StreamEvent> { const chain = [this.selection.primary, ...(this.selection.fallbacks ?? [])]; for (const id of chain) { const provider = this.registry.get(id); const health = await provider.health(); if (!health.healthy) continue; yield { type: "provider", provider: id }; let failed = false; for await (const event of provider.stream(request)) { if (event.type === "error") { failed = true; break } yield event } if (!failed) return } yield { type: "error", error: new ProviderError(this.selection.primary, "unavailable", "All configured providers failed") } }
}
