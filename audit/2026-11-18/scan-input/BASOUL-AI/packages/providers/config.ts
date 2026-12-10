import { adaptersFromEnvironment, type ProviderEnvironment } from "./adapters";
import { MockProvider } from "./mock";
import { ProviderRegistry, ProviderRouter } from "./registry";
import type { ProviderId } from "./types";
export type ProviderRuntime = { registry: ProviderRegistry; router: ProviderRouter };
export function createProviderRuntime(env: ProviderEnvironment = {}): ProviderRuntime { const registry = new ProviderRegistry(); registry.register(new MockProvider()); for (const adapter of adaptersFromEnvironment(env)) registry.register(adapter); const primary = (env.R1_LLM_PROVIDER || "mock") as ProviderId; const fallbacks = (env.R1_LLM_FALLBACKS || "mock").split(",").map((id) => id.trim()).filter(Boolean) as ProviderId[]; return { registry, router: new ProviderRouter(registry, { primary, fallbacks: fallbacks.filter((id) => id !== primary) }) } }
