export type ExperimentStatus = "designed" | "approved" | "active" | "paused" | "completed" | "rejected" | "promoted";
export type Classification = "public-synthetic" | "sanitized" | "confidential" | "prohibited";
export interface Budget { maxCostUsd: number; maxRuns: number; maxTokens: number; timeoutMs: number }
export interface ExperimentManifest {
  schemaVersion: "1.0"; id: `R2-${string}-${number}`; title: string; owner: string; track: string;
  status: ExperimentStatus; hypothesis: string; baseline: string; variables: string[];
  successCriteria: string[]; failureCriteria: string[]; datasets: string[]; providers: string[];
  models: string[]; budget: Budget; privacyClassification: Classification; safetyClassification: "low"|"moderate"|"high";
  reproducibility: { seed: number; command: string }; findings: string[]; limitations: string[]; finalDecision: string|null;
}
export interface Metric { name: string; value: number; unit: string; direction: "higher"|"lower" }
export interface ExperimentResult { experimentId: string; runId: string; dryRun: boolean; startedAt: string; finishedAt: string; metrics: Metric[]; failures: string[]; artifacts: string[] }
