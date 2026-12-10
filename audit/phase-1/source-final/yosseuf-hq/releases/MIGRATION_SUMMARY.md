# Ecosystem migration summary

The v1.0.0 ecosystem baseline completes the move from product-by-product coordination to manifest-driven ecosystem governance.

## Completed

- Consolidated portfolio metadata into `manifest/ecosystem.json`.
- Replaced the duplicated registry data file with a registry index.
- Separated ecosystem tags (`ecosystem-v*`) from product tags (`v*`).
- Recorded Foundation v1.0.0 as the shared semantic contract.
- Added architecture, release, quality, and governance evidence to HQ.
- Removed obsolete local database, worker, migration, and styling scaffolds in the HQ hardening release.

## Consumer impact

No product runtime migration is required. Future repositories must register in the manifest and satisfy HQ onboarding and evidence standards before production classification.
