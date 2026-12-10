# YOSSEUF Platform v2.0.0 registry record

Date: 2026-08-02  
Owner: Platform Engineering  
Channel: production  
Status: published

## Authority and safety boundary

YOSSEUF Platform v2.0.0 provides read-only engineering intelligence and unified documentation discovery. HQ remains the authoritative governance registry. R1 remains the production product and R2 remains an isolated research environment. This registry update changes no production-product behavior and grants no write integration.

## Evidence

- Implementation and review: https://github.com/Yosseuf3/YOSSEUF-Platform/pull/7
- Platform CI: https://github.com/Yosseuf3/YOSSEUF-Platform/actions/runs/30763963671
- Architecture Review Gate: https://github.com/Yosseuf3/YOSSEUF-Platform/actions/runs/30763963665
- Immutable release: https://github.com/Yosseuf3/YOSSEUF-Platform/releases/tag/v2.0.0
- Production deployment: https://yosseuf-platform.vercel.app
- Deployment evidence ID: `5717013595`

## Risk

The Platform retains three high-severity transitive advisories in the framework dependency graph. The critical audit threshold passes and no compatible framework-level remediation was available at publication. The release adds no server-side write path, background polling, provider SDK, credential requirement, or new production-product authority.

## Migration cost

No consumer migration is mandatory. Existing Platform URLs and read-only workflows remain available. Adopting the shared contracts is opt-in and versioned; migration guides live in the Platform repository.

## Rollback strategy

Promote the preceding known-good Vercel deployment and repoint the production alias. Revert the Platform release commit if a code rollback is required. If the release is rolled back, update this HQ record in a separate reviewed change so registry evidence continues to match production.
