# BASOUL Design System — Package Distribution Contract

Status: architecture decision prepared for implementation
Date: 2026-08-31
Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.

## Decision

BASOUL Design System will use **private, versioned package distribution through an approved package registry** as the canonical cross-repository consumption model.

This decision keeps BASOUL OS, BASOUL AI and BASOUL Accounting as independent bounded contexts while giving them one reproducible source for shared design mechanics.

## Authority boundary

- BASOUL Brand Foundation remains the visual-brand authority.
- This repository remains the authority for YVL mechanics, reusable components, tokens, motion, CSS utilities and related semantic design mechanics.
- Product repositories may provide semantic adapters, but must not fork or copy canonical mechanics as an undocumented workaround.
- Consumer adoption must be explicit and version-pinned.

## Compatibility identifiers

Existing `@yosseuf/*` package identifiers remain frozen for the first distribution phase. This architecture decision does **not** rename package identifiers, repositories, domains or other external identifiers.

A future `@basoul/*` namespace migration, if desired, is a separate identifier decision and requires its own compatibility and release plan.

## Publication model

1. Build and quality-check every publishable workspace package.
2. Produce package tarballs/dry-runs in CI before any registry publication.
3. Publish immutable semantic versions to a private approved registry.
4. Consumers pin an explicit released version; floating Git refs are not canonical dependencies.
5. Package provenance must map each released version to a Git commit and CI run.
6. Rollback is performed by pinning the previous known-good package version; consumers must not depend on mutable tags alone.

## First-phase packages

The current workspace contains reusable packages for components, config, CSS, icons, motion, Tailwind integration, themes and tokens. Publication eligibility is determined package-by-package by the repository quality gate; the root `@yosseuf/foundation` workspace remains private and is not itself a distribution artifact unless separately approved.

## Consumer migration order

1. BASOUL OS — compare existing product-local YVL adapters against the released package contract and migrate without visual redesign.
2. BASOUL AI — consume only the mechanics/components required by its product surface.
3. BASOUL Accounting — consume only after its accounting runtime remains green; visual adoption must not alter accounting semantics or tenant/security boundaries.

Each product migration must keep the approved BASOUL Brand Foundation intact and pass its own CI/preview gates.

## Release gate before first publication

The first actual registry publication is an external distribution action and remains gated until all of the following are verified:

- registry/provider is selected and authenticated;
- package visibility is private;
- package ownership and access controls are verified;
- `npm pack --dry-run` (or registry-equivalent dry run) succeeds for each candidate;
- secrets are stored only in the approved CI secret store;
- no package-name collision or accidental public publication is possible;
- rollback/install test succeeds from an isolated consumer fixture.

No package has been published by this decision document.
