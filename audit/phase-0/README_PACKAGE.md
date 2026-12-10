# BASOUL Phase 0 package

Start with PHASE_0_EXECUTIVE_SUMMARY.md. MASTER_FINDINGS_REGISTER.csv is the authoritative planning register; FINDINGS_TRACEABILITY.json preserves all 118 original IDs and the complete canonical records. Seventy-one original-linked groups plus three new Phase 0 groups yield 74 records; two source-fixed records are retained, leaving 72 actionable records.

This package contains the requested reports, register, traceability, evidence, SHA256SUMS.txt and verification scripts. Large isolated clones, scanner images/rule checkout and metadata fixtures remain local under audit/phase-0/isolated/ and are intentionally excluded. Exact commit, rule/image version, command, exit-code and object/ref evidence is included for reconstruction. The immutable original audit ZIP is included under evidence/; original-relative references resolve inside that nested package or the preserved original audit directory.

SHA256SUMS.txt covers reports, evidence and verification scripts. It excludes itself and the enclosing ZIP to avoid circular hashes. A separate ZIP SHA-256 sidecar is provided. Artifact-validation PASS concerns traceability/integrity only; the overall status remains PARTIAL because production SQL/store and Semgrep parsing coverage gates remain open.

Verification scripts are audit utilities, not approval to perform remediation. Running them can install local tools or fetch source/metadata; inspect their exact scope before replay. No production/customer source data or secret values are required for the packaged checks. Generated fixtures are verification artifacts, not changed product source.

Phase 0 ends here. Phase 1 specification is ready for engineering review, and implementation requires explicit engineering approval. No production or source-code remediation has been performed.
