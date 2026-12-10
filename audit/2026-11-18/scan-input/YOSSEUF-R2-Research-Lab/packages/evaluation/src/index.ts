import type { Metric } from "../../experiment-sdk/src/index";
export const metricNames = ["correctness","groundedness","hallucination_rate","task_completion","safety","privacy","latency_ms","cost_usd","memory_quality","multimodal_accuracy","user_control_compliance","reproducibility"] as const;
export function compare(baseline: Metric[], candidate: Metric[]) { return candidate.map(metric => { const prior=baseline.find(x=>x.name===metric.name); return {...metric, baseline:prior?.value ?? null, delta:prior ? metric.value-prior.value : null}; }); }
