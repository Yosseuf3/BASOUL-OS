import type { MemoryRecord } from "../memory";
import type { ChatRequest, ChatResponse, LLMProvider } from "../providers";
export type ConversationTurn = { role: "user" | "r1" | "tool"; content: string; at: string };
export type ConversationContext = { id: string; turns: ConversationTurn[]; memories: MemoryRecord[]; toolNames: string[] };
export interface ConversationEngine { respond(input: string, context: ConversationContext): Promise<ConversationTurn> }
export function createStructuredContext(id: string): ConversationContext { return { id, turns: [], memories: [], toolNames: [] } }
export class ProviderBackedConversationEngine implements ConversationEngine { constructor(private readonly provider: Pick<LLMProvider, "chat">) {} async respond(input: string, context: ConversationContext): Promise<ConversationTurn> { const request: ChatRequest = { messages: [...context.turns.map((turn) => ({ role: turn.role === "r1" ? "assistant" as const : turn.role, content: turn.content })), { role: "user", content: input }] }; const response: ChatResponse = await this.provider.chat(request); return { role: "r1", content: response.message.content, at: new Date().toISOString() } } }
