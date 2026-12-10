# YOSSEUF R1 v0.1.1 Alpha

Provider Architecture update for the R1 Alpha milestone.

Adds a provider-agnostic LLM runtime with normalized contracts for chat, streaming, tool calls, structured output, embeddings, token usage, retries, typed errors, and health checks. Includes a provider registry, environment-driven runtime selection, ordered fallback, OpenAI/Anthropic/Google/Ollama adapter scaffolds, future-provider extension points, and a deterministic mock provider.

The core conversation engine depends only on `LLMProvider`. Alpha remains mock-first and makes no live provider requests; no API keys are required.
