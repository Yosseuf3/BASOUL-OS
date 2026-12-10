# Performance budgets — frozen for v0.9.0-rc.1

Beta budgets: first text token 1,200 ms; first audio chunk 1,800 ms; transcription 1,500 ms; visual analysis 5,000 ms; interruption stop 100 ms; face update 50 ms; TTS drift 80 ms; session memory 2 MB. Diagnostics report breaches. Privacy, evidence integrity, and approval correctness take precedence over latency.

Production candidate p95 budgets are: startup 2,000 ms, hydration 1,000 ms, rendering 100 ms, dashboard loading 1,200 ms, search 500 ms, retrieval 800 ms, first token 1,200 ms, first audio 1,800 ms, and visual analysis 5,000 ms. The initial client JavaScript budget is 350 KB and process session memory budget is 32 MB. `packages/production/budgets.ts` is the executable source of truth. A missing measurement fails certification.
