import type { ModalityMetadata, MultimodalSession, MultimodalTurn, SessionMode, SourceReference } from "./types";

const id = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;
export class MultimodalSessionEngine {
  #session: MultimodalSession;
  constructor(mode: SessionMode = "conversation", now = Date.now()) { this.#session = { id: id("session"), mode, createdAt: now, updatedAt: now, turns: [], memoryEnabled: true, personalityMode: "balanced" }; }
  snapshot(): MultimodalSession { return structuredClone(this.#session); }
  addTurn(input: string, modalities: ModalityMetadata[], sources: SourceReference[] = [], now = Date.now()): MultimodalTurn { if (this.#session.deletedAt) throw new Error("Session was deleted"); if (modalities.some((item) => item.modality !== "text" && !item.consentedAt)) throw new Error("Explicit consent is required for captured modalities"); const turn = { id: id("turn"), sessionId: this.#session.id, createdAt: now, input, modalities, sources }; this.#session.turns.push(turn); this.#session.updatedAt = now; return structuredClone(turn); }
  interrupt(turnId: string, now = Date.now()) { return this.#mark(turnId, "interruptedAt", now); }
  cancel(turnId: string, now = Date.now()) { return this.#mark(turnId, "cancelledAt", now); }
  resume(turnId: string, now = Date.now()) { return this.#mark(turnId, "resumedAt", now); }
  export() { return JSON.stringify({ schema: "yosseuf.r1.multimodal-session.v1", exportedAt: Date.now(), session: this.snapshot() }, null, 2); }
  delete(now = Date.now()) { this.#session.turns = []; this.#session.deletedAt = now; this.#session.updatedAt = now; }
  #mark(turnId: string, field: "interruptedAt" | "cancelledAt" | "resumedAt", now: number) { const turn = this.#session.turns.find((item) => item.id === turnId); if (!turn) throw new Error("Turn not found"); turn[field] = now; this.#session.updatedAt = now; return structuredClone(turn); }
}
