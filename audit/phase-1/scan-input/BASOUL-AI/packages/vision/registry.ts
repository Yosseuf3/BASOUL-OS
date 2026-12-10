import type { VisionProvider } from "./types";

export class VisionProviderRegistry {
  readonly #providers = new Map<string, VisionProvider>();
  register(provider: VisionProvider) { if (this.#providers.has(provider.id)) throw new Error(`Vision provider already registered: ${provider.id}`); this.#providers.set(provider.id, provider); return this; }
  get(id: string) { const provider = this.#providers.get(id); if (!provider) throw new Error(`Vision provider not registered: ${id}`); return provider; }
  list() { return [...this.#providers.values()].map(({ id, capabilities }) => ({ id, capabilities })); }
}
