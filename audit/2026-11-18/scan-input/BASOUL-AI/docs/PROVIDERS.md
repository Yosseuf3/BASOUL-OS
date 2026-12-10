# Providers

`LLMProvider` remains the only model contract visible to conversation. The OpenAI adapter uses the official server-side JavaScript SDK and Responses API for chat, streaming, function tools, JSON Schema output, usage, retries, timeouts, typed errors, embeddings, and health checks. Anthropic, Google, Ollama, mock, and future providers retain the same contract.

Runtime selection uses `R1_LLM_PROVIDER`; `R1_LLM_FALLBACKS` is ordered and must be explicit. CI selects `mock`. Production selects `openai`. Missing credentials produce a safe authentication error. Keys are read only on the server and never use a `NEXT_PUBLIC_` name.

The live smoke command performs model health lookup plus one minimal response without printing credentials or response content.
