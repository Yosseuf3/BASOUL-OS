# Dependency Audit — 2026-08-01

`npm audit` was run after the v0.1.0 production build. The non-breaking remediation updated safe transitive dependencies. Eleven residual advisories (one low, ten high) remain in the dashboard toolchain (`vinext`/Next.js, Vite, Cloudflare tooling, and transitive packages).

The available automated remediation requires forcing versions outside the starter's tested ranges. That change is not accepted silently because it may invalidate the dashboard runtime. The dashboard has no server actions, user input, authentication, uploads, rewrites, remote images, or external data; it is a static, read-only build and is not deployed. This reduces exposure but does not resolve the advisories.

Release posture: local research foundation only. Before hosting, upgrade the Sites toolchain as a reviewed unit, rerun `npm test` and `npm audit`, and require zero applicable high-severity findings or documented security acceptance. This is a deployment blocker, not a hidden exception.
