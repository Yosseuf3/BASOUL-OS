import { AdapterScaffold } from "./base";
import type { ProviderCapabilities } from "./types";
import { OpenAIProvider } from "./openai";

const fullCapabilities: ProviderCapabilities = { chat: true, streaming: true, tools: true, structuredOutput: true, embeddings: true };
export class AnthropicProvider extends AdapterScaffold { readonly id = "anthropic" as const; readonly capabilities = { ...fullCapabilities, embeddings: false } }
export class GoogleProvider extends AdapterScaffold { readonly id = "google" as const; readonly capabilities = fullCapabilities }
export class OllamaProvider extends AdapterScaffold { readonly id = "ollama" as const; readonly capabilities = { ...fullCapabilities, structuredOutput: true } }

export type ProviderEnvironment = Record<string, string | undefined>;
export function adaptersFromEnvironment(env: ProviderEnvironment) { return [
  new OpenAIProvider({ apiKey: env.OPENAI_API_KEY, model: env.R1_OPENAI_MODEL ?? "gpt-5.6-luna", timeoutMs: Number(env.R1_LLM_TIMEOUT_MS || 30000), maxRetries: Number(env.R1_LLM_MAX_RETRIES || 2) }),
  new AnthropicProvider(env.R1_ANTHROPIC_MODEL ?? "anthropic-default", Boolean(env.ANTHROPIC_API_KEY)),
  new GoogleProvider(env.R1_GOOGLE_MODEL ?? "google-default", Boolean(env.GOOGLE_API_KEY)),
  new OllamaProvider(env.R1_OLLAMA_MODEL ?? "ollama-default", Boolean(env.OLLAMA_BASE_URL)),
] }
