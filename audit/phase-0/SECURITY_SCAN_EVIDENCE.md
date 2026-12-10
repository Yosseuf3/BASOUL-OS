# Security scan evidence

## Tooling and isolation

Semgrep image: semgrep/semgrep:1.143.0, resolved digest sha256:e5bde1b0d40a4750d6192a51a60037c217463a6780a8484af0b9bbfddbab55ea. Rule source: semgrep/semgrep-rules at a5ad1714f00c9f7fde980cab0ea1d6dc6d414fd2; JavaScript, TypeScript and Python directories. Source/rules mounted read-only, network none, metrics/version telemetry disabled. No source upload. Gitleaks image/version/digest are recorded in gitleaks-image.txt; the default rule set was explicitly selected, ignore comments ignored, reports restricted to rule/path/line/commit/description.

Python auditor: pip-audit 2.9.0 installed into a disposable venv, avoiding the old Semgrep/Pydantic dependency collision. Tool freeze is python-auditor-tool-lock.stdout. Exact dependency resolution, package download hashes and resolved lock are retained in python-resolution.json and python-resolved-lock.txt. Resolution is a fresh compatible graph, not a verified production container SBOM.

## Commands, outcomes and limits

Semgrep: ["semgrep","scan","--config","/rules/javascript","--config","/rules/typescript","--config","/rules/python","--metrics","off","--disable-version-check","--no-git-ignore","--json","--exclude",".git","--exclude","node_modules","--exclude","*lock*","/source"]; exit 0; COMPLETED_WITH_ERRORS; 169.43s. 656 candidates: five security, the rest portability/correctness/best-practice. 12 partial-parsing warnings remain. No whole-application SAST PASS is asserted. Exact commands/results, sanitized findings and candidate dispositions: semgrep-result.json, semgrep.json, semgrep.stderr, semgrep-triage.json.

The three regex candidates use escaped/fixed version-controlled patterns; reported attacker-controlled regex injection was not supported. Two Python subprocess candidates use list arguments and no shell; shell injection was not demonstrated. Their missing execution/output budget is separately retained as BAS-OS-CAD-CONVERTER-BUDGET.

| Repository | Reachable commits | Gitleaks scanned commit/diff entries | Exit | Candidates | Result |
| --- | --- | --- | --- | --- | --- |
| BASOUL-OS | 785 | 772 | 0 | 0 | COMPLETED |
| BASOUL-Accounting | 455 | 440 | 1 | 11 | COMPLETED |
| BASOUL-AI | 79 | 79 | 0 | 0 | COMPLETED |
| BASOUL-Design-System | 13 | 13 | 0 | 0 | COMPLETED |
| yosseuf-hq | 76 | 74 | 0 | 0 | COMPLETED |
| YOSSEUF-R2-Research-Lab | 10 | 10 | 0 | 0 | COMPLETED |

Gitleaks command is git --log-opts='--all --full-history -m' with network disabled. Scanned counts differ from git rev-list counts because commits with no selected textual diff can be skipped and merge-parent diffs are expanded. Coverage is all fetched advertised branch/tag histories, not provider-retained unreachable/deleted refs. Final Accounting clone contains all 34 advertised tips. Earlier empty/incomplete local runs are preserved and explicitly excluded from final complete-history evidence. Zero scanned commits is never accepted as PASS even when the scanner exits 0.

Eleven historical Accounting candidates: three documented user UUID occurrences and eight UUID identity-map occurrences. They are not credential literals; authorization correctness of historical mappings is a separate issue. No tokens were submitted for validation, no keys were rotated, and no secret/match values were included in reports. Full triage is history-secret-triage.json, with redacted source-shape evidence.

Python: COMPLETED, 395.23s; venv/install/resolve exit 0; advisory scan exit 1 with findings (not scanner failure). 23 resolved packages, 2 affected packages and 13 advisory records. No advisory severity is invented.

| Package | Version | Advisory IDs | Observed applicability limit |
| --- | --- | --- | --- |
| python-multipart | 0.0.20 | PYSEC-2026-1852; PYSEC-2026-3038; PYSEC-2026-3037; PYSEC-2026-3036; PYSEC-2026-3040; PYSEC-2026-3039 | Non-default filename/directory configuration not observed in committed FastAPI gateway; Potentially relevant to multipart serving; exploitability not tested |
| starlette | 0.46.2 | PYSEC-2026-161; PYSEC-2026-249; PYSEC-2026-248; PYSEC-2026-1942; PYSEC-2026-1941; PYSEC-2026-2281; PYSEC-2026-2280 | Potentially relevant to multipart serving; exploitability not tested; Affected optional component/configuration not observed in committed two-route gateway; full deployment remains unknown |

Several records require StaticFiles/FileResponse/HTTPEndpoint or non-default multipart configuration not observed in the two-route gateway. Multipart-serving risks may apply. Preserve package matches while testing exact preconditions before claiming production exposure. Raw auditor output contains advisory descriptions, not application secrets/customer records.

## Remaining coverage gaps

- /source/BASOUL-AI/app/multimodal-workspace.tsx
- /source/BASOUL-AI/app/r1-workspace.tsx
- /source/BASOUL-AI/app/vision-center.tsx
- /source/BASOUL-AI/packages/operations/release.ts
- /source/BASOUL-Accounting/app/dashboard/page.tsx
- /source/BASOUL-Accounting/app/items/page.tsx
- /source/BASOUL-Accounting/app/reports/cash-ledger/page.tsx
- /source/BASOUL-Accounting/mobile/app/invoice-detail.tsx
- /source/BASOUL-Accounting/mobile/app/purchase-invoice.tsx
- /source/BASOUL-Accounting/mobile/app/sales-invoice.tsx
- /source/BASOUL-Accounting/mobile/components/contact-editor.tsx
- /source/YOSSEUF-R2-Research-Lab/app/page.tsx

These files were partially parsed by the pinned scanner. Original TypeScript checks passed at unchanged source, but that is not a substitute for complete SAST parsing. A newer pinned compatible engine or explicit manual security review is required before closing coverage. No source was rewritten merely to satisfy a scanner. The original five-pattern/current-file scan and original runtime tests remain immutable prior evidence, not rerun assertions.

