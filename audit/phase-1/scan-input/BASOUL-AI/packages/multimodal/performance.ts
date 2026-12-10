export const performanceBudgetsMs = { firstTextToken: 1200, firstAudioChunk: 1800, transcription: 1500, visualAnalysis: 5000, interruptionStop: 100, faceStateUpdate: 50, ttsDrift: 80 } as const;
export const sessionMemoryBudgetBytes = 2_000_000;
export function evaluatePerformance(metrics: Partial<Record<keyof typeof performanceBudgetsMs, number>>, sessionBytes = 0) { return { withinBudget: Object.entries(metrics).every(([key,value]) => value <= performanceBudgetsMs[key as keyof typeof performanceBudgetsMs]) && sessionBytes <= sessionMemoryBudgetBytes, metrics, sessionBytes }; }
