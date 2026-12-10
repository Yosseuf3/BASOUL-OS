export type ProviderId = "openai" | "anthropic" | "google" | "ollama" | "mock" | (string & {});
export type MessageRole = "system" | "user" | "assistant" | "tool";
export type ChatMessage = { role: MessageRole; content: string; name?: string; toolCallId?: string };
export type ToolDefinition = { name: string; description: string; inputSchema: Record<string, unknown> };
export type ToolCall = { id: string; name: string; arguments: Record<string, unknown> };
export type TokenUsage = { input: number; output: number; total: number; cached?: number };
export type FinishReason = "stop" | "length" | "tool_call" | "content_filter" | "error" | "unknown";
export type JsonSchema = { name: string; schema: Record<string, unknown>; strict?: boolean };

export type ChatRequest = { model?: string; messages: ChatMessage[]; tools?: ToolDefinition[]; structuredOutput?: JsonSchema; temperature?: number; maxTokens?: number; metadata?: Record<string, string>; signal?: AbortSignal };
export type ChatResponse<TStructured = unknown> = { provider: ProviderId; model: string; message: ChatMessage; toolCalls: ToolCall[]; structured?: TStructured; usage: TokenUsage; finishReason: FinishReason };
export type StreamEvent = { type: "provider" | "text_delta" | "tool_call_delta" | "usage" | "done" | "error"; provider?: ProviderId; model?: string; delta?: string; toolCall?: Partial<ToolCall>; usage?: TokenUsage; error?: ProviderError };
export type EmbeddingRequest = { model?: string; input: string | string[]; dimensions?: number; signal?: AbortSignal };
export type EmbeddingResponse = { provider: ProviderId; model: string; embeddings: number[][]; usage: TokenUsage };
export type HealthCheck = { healthy: boolean; provider: ProviderId; latencyMs: number; message?: string; checkedAt: string };
export type RetryPolicy = { maxAttempts: number; baseDelayMs: number; maxDelayMs: number; retryableCodes: ProviderErrorCode[] };

export type ProviderErrorCode = "authentication" | "rate_limit" | "timeout" | "unavailable" | "invalid_request" | "unsupported" | "cancelled" | "unknown";
export class ProviderError extends Error { constructor(readonly provider: ProviderId, readonly code: ProviderErrorCode, message: string, readonly retryable = false, readonly cause?: unknown) { super(message); this.name = "ProviderError" } }

export type ProviderCapabilities = { chat: boolean; streaming: boolean; tools: boolean; structuredOutput: boolean; embeddings: boolean };
export interface LLMProvider {
  readonly id: ProviderId;
  readonly capabilities: ProviderCapabilities;
  chat<TStructured = unknown>(request: ChatRequest): Promise<ChatResponse<TStructured>>;
  stream(request: ChatRequest): AsyncIterable<StreamEvent>;
  embed(request: EmbeddingRequest): Promise<EmbeddingResponse>;
  health(): Promise<HealthCheck>;
}
