# Development guide

Operations development uses deterministic registry and health fixtures. No GitHub, Vercel, Supabase, or provider credential is required by CI. Connector implementations must preserve abort signals, bounded retries, source metadata, partial results, and read-only authority.

Multimodal development defaults to deterministic mock LLM, STT, TTS, vision, and lip-sync providers. `npm run check` covers lint, types, tests, and build; `npm run audit:production` gates dependencies. No live credential is required.

Use Node.js 22.13+ and install with `npm install`. `npm run dev` starts the local application. `npm run check` is the release gate: lint, strict typecheck, architecture tests, and production build.

## Contribution rules

- Keep capability packages independent of `app/`.
- Add a provider through an existing interface before changing consumers.
- Memory writes require provenance; future durable providers must support deletion.
- Tool adapters must disclose mock state and return typed results.
- Preserve keyboard focus, reduced motion, forced colors, responsive layout, and RTL behavior.
- Do not introduce Media Identity into product UI.

## LLM providers

CI selects `R1_LLM_PROVIDER=mock` and requires no credentials. Development may select OpenAI through ignored server environment values; `R1_LLM_FALLBACKS` is an explicit ordered list. Run `npm run check` for deterministic validation and `npm run test:live` only after secure project-key setup. Never log environment values. A Supabase project must be explicitly provisioned before applying the durable-memory migration.
# Embodied development

No microphone, speaker, browser speech service, or API credential is required for CI. Contract and privacy tests use deterministic mocks and source-level boundary checks. Manual browser checks should verify permission denial, cancellation, the 20-second cap, English/Arabic selection, text fallback, playback interruption, reduced motion, and responsive layout.
# v0.4 development

CI runs with mock LLM and memory providers and needs no credential. Apply both checked Supabase migrations in order for durable development, then run database security and performance advisors. Verify two authenticated users cannot select, update, export, or delete each other’s rows. Exercise denied memory candidates, proposal edits, private sessions, category clearing, exports, personality migrations, all six modes, and current-input precedence.
# v0.5 agency development

New plugins register tools and return reversible actions. They must not perform work during planning, validation, or registration. Test safe, approval-required, and blocked classifications; cyclic and missing dependencies; parallel waves; conditions; bounded retries; permission expiry; approval timeout; verification failure; rollback failure; immutable audit; and report completeness.
# Vision development

Use `R1_VISION_PROVIDER=mock` for local development and CI. Add providers only through `VisionProvider`; keep SDK clients inside adapters. Run `npm run check` and `npm run audit:production`. Fixtures must be deterministic and contain no real biometric or sensitive personal data.
