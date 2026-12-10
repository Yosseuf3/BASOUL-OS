# Program Charter

## Mandate

The YOSSEUF PMO converts HQ direction into coordinated, measurable execution across the ecosystem. HQ owns governance and strategic decisions. The PMO owns execution visibility, planning discipline, dependency coordination, risk escalation, and evidence-based reporting.

## Scope

The PMO manages portfolios, programs, project/repository inventory, milestones, cross-project dependencies, executive reporting, release coordination, engineering capacity assumptions, risks, and strategic roadmaps.

Out of scope: production code, deployment logic, product ownership, source-repository substitution, and unilateral changes to HQ policy.

## Outcomes

1. One authoritative execution view across all portfolios.
2. Traceable program-to-project-to-milestone relationships.
3. Early detection of blockers, circular dependencies, missing prerequisites, and schedule conflicts.
4. Comparable health, readiness, quality, and risk reporting.
5. Decisions supported by dated, linked evidence.

## Roles and decision rights

| Role | Accountable for |
|---|---|
| HQ | Strategy, governance, portfolio priorities, material scope/funding decisions, risk acceptance |
| PMO lead | PMO integrity, portfolio coordination, executive reporting, escalation |
| Portfolio owner | Portfolio outcomes, sequencing, cross-program trade-offs |
| Program owner | Program plan, milestone outcomes, dependency and risk management |
| Project owner | Repository/project delivery evidence and current status |
| Risk owner | Mitigation, trigger monitoring, escalation |

Named people are maintained in the registries after confirmation; absence of a name does not transfer accountability to PMO.

## Cadence

| Cadence | Activity | Output |
|---|---|---|
| Weekly | Delivery, dependency, risk, and decision review | Weekly report |
| Monthly | Portfolio and capacity review | Monthly report and portfolio summary |
| Quarterly | Strategy, roadmap, and risk review with HQ | Quarterly review |
| Event-driven | Blocker, critical risk, release gate, or material change | Escalation/update |

## Controls

- Every status claim has a source and review date.
- Completed milestones require acceptance evidence.
- Release readiness requires recorded gate evidence; schedule alone is insufficient.
- Red risks and blocked critical-path items are escalated immediately.
- HQ decisions are referenced, not duplicated or reinterpreted.
- Records use ISO dates (`YYYY-MM-DD`) and stable identifiers.

## Change control

Material scope, priority, acceptance, or risk-acceptance changes require an HQ decision reference. PMO may correct records, refine estimates, and coordinate sequencing while preserving an audit trail in `CHANGELOG.md`.

## Success measures

- 100% of known repositories registered.
- 100% of active milestones have owner, acceptance criteria, and evidence state.
- No unresolved circular dependency on an approved critical path.
- Weekly reports issued on cadence.
- All Red items have an owner, mitigation, trigger, and escalation record.

## Approval

| Field | Value |
|---|---|
| Charter version | 1.0 |
| Operational proposal date | 2026-08-02 |
| Effective date | 2026-08-02 |
| HQ approver role | Engineering Council |
| Approval evidence | [HQ PR #7](https://github.com/Yosseuf3/yosseuf-hq/pull/7), merged as `a1030f1` |
| PMO coordinator role | Program Management Office |
| Next review | 2026-08-09 |

Role-based activation is HQ-approved. It does not create architecture authority, risk-acceptance authority, product write access, deployment access, or permission changes for PMO.
