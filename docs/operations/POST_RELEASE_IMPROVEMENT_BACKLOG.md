# BASOUL OS — separate post-release improvement backlog

Prepared 2026-10-24. Deferred work only; nothing below was implemented during release verification. These proposals are not new release gates or claims of confirmed defects. Validate each against actual user evidence before implementation.

| Order | Area | Proposed batch and acceptance evidence |
|---|---|---|
| 1 | UX consistency | Align loading, empty, error and retry states across dashboard/projects/tasks without changing authorization or workflow contracts. Test equivalent Arabic/English journeys. |
| 2 | Navigation | Review workspace/project/task return paths, browser history and deep links. Demonstrate predictable return to origin and preserved organization context. |
| 3 | Dashboard | Review hierarchy, data freshness indicators and actionable summaries with users. Verify all displayed figures against authorized source data; avoid cosmetic redesign without a product need. |
| 4 | Arabic RTL | Review bidirectional labels, numbers, dates, icons, focus order and overflow. Capture Arabic/English visual and keyboard acceptance evidence. |
| 5 | Responsive layout | Validate phone/tablet/desktop widths, project overlays, tables, navigation and touch targets. Test without hiding critical actions or information. |
| 6 | Performance | Measure real navigation, data requests and rendering first; optimize demonstrated bottlenecks. Retain bundle budgets and organization-switch stale-response protections. |

Execute as separately reviewed product work after the release decision. Preserve BASOUL identity, accessibility, tenant isolation and security gates. Production-readiness evidence remains in FINAL_PRODUCTION_READINESS_VERIFICATION.md.
