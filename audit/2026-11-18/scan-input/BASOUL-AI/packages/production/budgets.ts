export type PerformanceMetric = "startup" | "clientBundle" | "hydration" | "render" | "sessionMemory" | "dashboardLoad" | "searchLatency" | "retrievalLatency" | "firstToken" | "firstAudio" | "visualAnalysis";
export type PerformanceBudget = Readonly<{ metric: PerformanceMetric; limit: number; unit: "ms" | "kb" | "mb"; percentile?: "p95" }>;

export const PRODUCTION_PERFORMANCE_BUDGETS: readonly PerformanceBudget[] = [
  { metric: "startup", limit: 2_000, unit: "ms", percentile: "p95" },
  { metric: "clientBundle", limit: 350, unit: "kb" },
  { metric: "hydration", limit: 1_000, unit: "ms", percentile: "p95" },
  { metric: "render", limit: 100, unit: "ms", percentile: "p95" },
  { metric: "sessionMemory", limit: 32, unit: "mb" },
  { metric: "dashboardLoad", limit: 1_200, unit: "ms", percentile: "p95" },
  { metric: "searchLatency", limit: 500, unit: "ms", percentile: "p95" },
  { metric: "retrievalLatency", limit: 800, unit: "ms", percentile: "p95" },
  { metric: "firstToken", limit: 1_200, unit: "ms", percentile: "p95" },
  { metric: "firstAudio", limit: 1_800, unit: "ms", percentile: "p95" },
  { metric: "visualAnalysis", limit: 5_000, unit: "ms", percentile: "p95" },
] as const;

export type BudgetMeasurement = Readonly<{ metric: PerformanceMetric; value: number }>;
export function evaluatePerformanceBudgets(measurements: readonly BudgetMeasurement[]) {
  const measured = new Map(measurements.map((item) => [item.metric, item.value]));
  const results = PRODUCTION_PERFORMANCE_BUDGETS.map((budget) => {
    const value = measured.get(budget.metric);
    return { ...budget, value, passed: value !== undefined && value <= budget.limit };
  });
  return { passed: results.every((result) => result.passed), results } as const;
}
