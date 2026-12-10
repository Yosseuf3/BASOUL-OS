# Supabase Project Registry

Last verified: 2026-08-04  
Authority: YOSSEUF HQ

| Environment | Project name | Project reference | Region | Lifecycle |
| --- | --- | --- | --- | --- |
| Production | YOSSEUF Platform Backend | `okghyypmkymxvtsuvdvb` | `ap-northeast-1` | Active and healthy |
| Staging | YOSSEUF Platform Staging | `ogqdfucxwjutkpoahezn` | `ap-northeast-1` | Active and healthy |
| Legacy R1 | YOSSEUF R1 | `esazowqywfcrggxwqkxr` | `ap-south-1` | Paused and retained for rollback |

## Governance

- Production and Staging are isolated Supabase projects.
- Credentials are scoped to the matching environment and are never stored in this registry.
- The legacy R1 project is not a production dependency.
- The legacy R1 project must not be deleted without a separate approved lifecycle decision.
