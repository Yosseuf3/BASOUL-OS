# Ecosystem registry

HQ `manifest/ecosystem.json` remains authoritative. The connector normalizes owner, version, branch, release, CI, deployment, roadmap, dependencies, risks, freshness, and source reference for seven required repositories. Reads tolerate partial failure and visibly label stale or unknown states. Deterministic fixtures replace live credentials in CI.
