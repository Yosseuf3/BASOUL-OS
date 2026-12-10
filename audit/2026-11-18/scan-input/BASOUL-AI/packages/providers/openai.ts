import OpenAI from "openai";
import { withRetry } from "./base";
import { ProviderError, type ChatRequest, type ChatResponse, type EmbeddingRequest, type EmbeddingResponse, type HealthCheck, type ProviderCapabilities, type StreamEvent, type ToolCall } from "./types";

export type OpenAIProviderConfig = { apiKey?: string; model: string; embeddingModel?: string; timeoutMs?: number; maxRetries?: number };

export class OpenAIProvider {
  readonly id = "openai" as const;
  readonly capabilities: ProviderCapabilities = { chat: true, streaming: true, tools: true, structuredOutput: true, embeddings: true };
  readonly model: string;
  private readonly client?: OpenAI;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly embeddingModel: string;

  constructor(config: OpenAIProviderConfig) {
    this.model = config.model;
    this.timeoutMs = config.timeoutMs ?? 30_000;
    this.maxRetries = config.maxRetries ?? 2;
    this.embeddingModel = config.embeddingModel ?? "text-embedding-3-small";
    if (config.apiKey) this.client = new OpenAI({ apiKey: config.apiKey, timeout: this.timeoutMs, maxRetries: 0, dangerouslyAllowBrowser: false });
  }

  private requireClient() {
    if (!this.client) throw new ProviderError(this.id, "authentication", "OpenAI is selected but OPENAI_API_KEY is missing", false);
    return this.client;
  }

  private input(request: ChatRequest): OpenAI.Responses.ResponseInput {
    return request.messages.map((message) => ({ role: message.role === "system" ? "developer" : message.role === "tool" ? "user" : message.role, content: message.content })) as OpenAI.Responses.ResponseInput;
  }

  private tools(request: ChatRequest) {
    return request.tools?.map((tool) => ({ type: "function" as const, name: tool.name, description: tool.description, parameters: tool.inputSchema, strict: true }));
  }

  private normalizeError(error: unknown) {
    if (error instanceof ProviderError) return error;
    if (error instanceof OpenAI.APIError) {
      const code = error.status === 401 ? "authentication" : error.status === 429 ? "rate_limit" : error.status && error.status >= 500 ? "unavailable" : "invalid_request";
      return new ProviderError(this.id, code, `OpenAI request failed (${error.status ?? "network"})`, code === "rate_limit" || code === "unavailable", error);
    }
    if (error instanceof Error && error.name === "AbortError") return new ProviderError(this.id, "cancelled", "Generation cancelled");
    return new ProviderError(this.id, "unknown", "OpenAI request failed", false, error);
  }

  async chat<TStructured = unknown>(request: ChatRequest): Promise<ChatResponse<TStructured>> {
    try {
      return await withRetry(this.id, async () => {
        const response = await this.requireClient().responses.create({ model: request.model ?? this.model, input: this.input(request), tools: this.tools(request), tool_choice: request.tools?.length ? "auto" : undefined, max_output_tokens: request.maxTokens ?? 1200, temperature: request.temperature, text: request.structuredOutput ? { format: { type: "json_schema", name: request.structuredOutput.name, schema: request.structuredOutput.schema, strict: request.structuredOutput.strict ?? true } } : undefined }, { signal: request.signal, timeout: this.timeoutMs });
        const toolCalls: ToolCall[] = response.output.filter((item) => item.type === "function_call").map((item) => ({ id: item.call_id, name: item.name, arguments: JSON.parse(item.arguments || "{}") as Record<string, unknown> }));
        const usage = response.usage;
        const structured = request.structuredOutput && response.output_text ? JSON.parse(response.output_text) as TStructured : undefined;
        return { provider: this.id, model: response.model, message: { role: "assistant", content: response.output_text }, toolCalls, structured, usage: { input: usage?.input_tokens ?? 0, output: usage?.output_tokens ?? 0, total: usage?.total_tokens ?? 0, cached: usage?.input_tokens_details?.cached_tokens ?? 0 }, finishReason: toolCalls.length ? "tool_call" : response.status === "incomplete" ? "length" : "stop" };
      }, { maxAttempts: this.maxRetries + 1, baseDelayMs: 250, maxDelayMs: 2_000, retryableCodes: ["rate_limit", "timeout", "unavailable"] });
    } catch (error) { throw this.normalizeError(error); }
  }

  async *stream(request: ChatRequest): AsyncIterable<StreamEvent> {
    try {
      const stream = await this.requireClient().responses.create({ model: request.model ?? this.model, input: this.input(request), tools: this.tools(request), tool_choice: request.tools?.length ? "auto" : undefined, max_output_tokens: request.maxTokens ?? 1200, stream: true }, { signal: request.signal, timeout: this.timeoutMs });
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") yield { type: "text_delta", delta: event.delta };
        else if (event.type === "response.function_call_arguments.delta") yield { type: "tool_call_delta", delta: event.delta };
        else if (event.type === "response.completed") {
          const usage = event.response.usage;
          yield { type: "usage", usage: { input: usage?.input_tokens ?? 0, output: usage?.output_tokens ?? 0, total: usage?.total_tokens ?? 0, cached: usage?.input_tokens_details?.cached_tokens ?? 0 } };
          yield { type: "done" };
        } else if (event.type === "error") yield { type: "error", error: new ProviderError(this.id, "unknown", "OpenAI streaming failed") };
      }
    } catch (error) { yield { type: "error", error: this.normalizeError(error) }; }
  }

  async embed(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    try {
      const response = await this.requireClient().embeddings.create({ model: request.model ?? this.embeddingModel, input: request.input, dimensions: request.dimensions }, { signal: request.signal, timeout: this.timeoutMs });
      return { provider: this.id, model: response.model, embeddings: response.data.map((item) => item.embedding), usage: { input: response.usage.prompt_tokens, output: 0, total: response.usage.total_tokens } };
    } catch (error) { throw this.normalizeError(error); }
  }

  async health(): Promise<HealthCheck> {
    const started = Date.now();
    if (!this.client) return { healthy: false, provider: this.id, latencyMs: 0, message: "OPENAI_API_KEY is missing", checkedAt: new Date().toISOString() };
    try {
      await this.client.models.retrieve(this.model, { timeout: 5_000 });
      return { healthy: true, provider: this.id, latencyMs: Date.now() - started, message: "Connected", checkedAt: new Date().toISOString() };
    } catch (error) {
      const safe = this.normalizeError(error);
      return { healthy: false, provider: this.id, latencyMs: Date.now() - started, message: safe.message, checkedAt: new Date().toISOString() };
    }
  }
}
