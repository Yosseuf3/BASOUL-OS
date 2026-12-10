# BASOUL Design System Consumer Integration Contract

Status: integration-readiness contract  
Date: 2026-08-30  
Copyright © 2026 ELSHENAWY RADWAN

## Authority boundary

BASOUL Design System owns reusable YVL mechanics: spacing, radii, layout geometry, interaction states, motion, accessibility, RTL-safe behavior, semantic component mechanics and adapters.

BASOUL Brand Foundation remains the authority for BASOUL identity, logos, approved colors and brand assets. Consuming this repository must never make Design System a competing brand authority.

## Canonical packages

Current package lineage remains technically named `@yosseuf/*` until a separately approved identifier migration. Technical package names are not product identity.

Consumers must prefer an explicit package/adaptor dependency over copying mechanics into product-local CSS or components.

## Consumer readiness requirements

A BASOUL product is Design-System-integrated only when all of the following are true:

1. The consumed package/adaptor version is explicit and reproducible.
2. Product code does not silently fork canonical mechanics.
3. Product brand assets remain sourced from BASOUL Brand Foundation, not this repository.
4. RTL, keyboard focus, reduced motion, forced colors and responsive contracts remain validated.
5. Product-specific exceptions are documented and tested rather than copied back into canonical mechanics without review.
6. The consumer's CI detects drift or generated-token mismatch where applicable.

## Current ecosystem audit

As of 2026-08-30:

- BASOUL OS has product-local YVL packages/adapters and strong YVL validation scripts, but does not declare the standalone Design System workspace packages as dependencies.
- BASOUL AI does not declare a Design System package dependency.
- BASOUL Accounting does not declare a Design System package dependency and contains product-local YVL-styled CSS.

Therefore ecosystem-wide Design System consumption is **NOT YET VERIFIED**. This is not authorization for a broad visual refactor. Migration should proceed consumer-by-consumer with screenshots, accessibility checks and product quality gates.

## Migration order

1. Establish this repository's own CI quality gate.
2. Inventory equivalence between canonical mechanics and BASOUL OS local YVL adapters.
3. Choose one low-risk primitive as the first consumer contract proof.
4. Prove no brand regression, RTL regression or accessibility regression.
5. Expand gradually to AI and Accounting.

Repository/package renames are explicitly outside this contract.
