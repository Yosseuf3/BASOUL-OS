import { ImmutableAuditLog } from "../audit";
import { PermissionEngine } from "../permissions";
import { DagScheduler } from "../scheduler";
import type { ActionResult, ExecutionPlan, PlanStep } from "../types";
import type { ReversibleAction } from "../undo";

export type AgencyPlugin = { id: string; tools: string[]; createAction(step: PlanStep): ReversibleAction<unknown, unknown> | null };

export class PluginRegistry {
  #plugins = new Map<string, AgencyPlugin>();
  register(plugin: AgencyPlugin) { if (this.#plugins.has(plugin.id)) throw new Error("Plugin already registered"); this.#plugins.set(plugin.id, plugin) }
  resolve(step: PlanStep) { return [...this.#plugins.values()].find((plugin) => plugin.tools.includes(step.tool))?.createAction(step) ?? null }
  list() { return [...this.#plugins.values()].map(({ id, tools }) => ({ id, tools: [...tools] })) }
}

export class ActionOrchestrator {
  constructor(readonly plugins = new PluginRegistry(), readonly permissions = new PermissionEngine(), readonly audit = new ImmutableAuditLog(), readonly scheduler = new DagScheduler()) {}
  async execute(plan: ExecutionPlan, actorId: string, signal?: AbortSignal) {
    if (plan.status !== "approved" && plan.status !== "validated") throw new Error("Plan is not executable");
    const executionId = crypto.randomUUID(), startedAt = Date.now(), outcomes = new Map<string, "succeeded" | "failed">(), results: ActionResult[] = [];
    for (const wave of this.scheduler.waves(plan)) {
      const waveResults = await Promise.all(wave.map((step) => this.runStep(plan, step, outcomes, signal)));
      waveResults.forEach((result) => { results.push(result); outcomes.set(result.stepId, result.status === "succeeded" ? "succeeded" : "failed") });
      if (waveResults.some((result) => result.status === "failed" || result.status === "blocked")) break;
    }
    await this.audit.append(this.audit.create(plan, executionId, results, actorId, startedAt));
    return { executionId, results };
  }
  private async runStep(plan: ExecutionPlan, step: PlanStep, outcomes: Map<string, "succeeded" | "failed">, signal?: AbortSignal): Promise<ActionResult> {
    const startedAt = new Date();
    if (!this.scheduler.shouldRun(step, outcomes)) return { stepId: step.id, status: "skipped", startedAt: startedAt.toISOString(), completedAt: new Date().toISOString(), durationMs: 0, artifactIds: [] };
    if (step.classification === "BLOCKED" || !step.requiredPermissions.every((permission) => this.permissions.permits(plan.id, permission, step.classification))) return { stepId: step.id, status: "blocked", startedAt: startedAt.toISOString(), completedAt: new Date().toISOString(), durationMs: 0, error: "Permission or safety gate blocked execution", artifactIds: [] };
    const action = this.plugins.resolve(step);
    if (!action) return { stepId: step.id, status: "blocked", startedAt: startedAt.toISOString(), completedAt: new Date().toISOString(), durationMs: 0, error: "No registered plugin action", artifactIds: [] };
    let attempt = 0, error = "Execution failed";
    while (attempt <= (step.retries ?? 0)) {
      try {
        const output = await action.execute(step.input, signal);
        if (!await action.verify(output)) throw new Error("Verification failed");
        return { stepId: step.id, status: "succeeded", startedAt: startedAt.toISOString(), completedAt: new Date().toISOString(), durationMs: Date.now() - startedAt.getTime(), output, artifactIds: [] };
      } catch (cause) { error = cause instanceof Error ? cause.message : "Execution failed safely"; attempt++ }
    }
    return { stepId: step.id, status: "failed", startedAt: startedAt.toISOString(), completedAt: new Date().toISOString(), durationMs: Date.now() - startedAt.getTime(), error, artifactIds: [] };
  }
}

export function previewOnlyPlugin(): AgencyPlugin { return { id: "alpha-preview", tools: ["orchestrator", "github", "vercel", "supabase"], createAction: (step) => ({ id: `preview:${step.id}`, async execute(input) { return { preview: input, operation: step.operation, externalWriteExecuted: false } }, async undo() {}, async verify(result) { return typeof result === "object" && result !== null && "externalWriteExecuted" in result && result.externalWriteExecuted === false } }) } }
