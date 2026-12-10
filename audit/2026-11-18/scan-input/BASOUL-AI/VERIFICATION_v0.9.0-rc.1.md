# YOSSEUF R1 v0.9.0-rc.1 verification

Candidate date: 2026-08-02.

## Local gate

- Lint: passed with zero warnings
- Typecheck: passed
- Tests: 79 passed, 0 failed
- Production build: passed; all pages and route handlers compiled
- Production dependency audit: 0 vulnerabilities
- Secret scan: clean; no environment file is tracked
- API and documentation freeze: implemented
- Accessibility recovery states: implemented
- Performance and failure certification contracts: implemented

## Measured evidence

- Compressed root runtime: 128.4 KB / 350 KB budget
- Built application warm response: 637 ms / 2,000 ms startup-response budget
- Home response: HTTP 200, 10,341 bytes
- Health response: HTTP 200, `cache-control: no-store`, `v0.9.0-rc.1`
- Privacy and approval correctness retain priority over latency; provider/audio/visual runtime budgets remain enforced by their existing diagnostics.

## Publication gate

- Pull request: #7 merged to `main` as `a4a12a874aca9db23dc54b47b68acebf6c5a3c66`
- Pull-request CI: run 25 passed
- Main CI: run 30719846433 passed
- Production deployment: GitHub deployment 5708577122 succeeded on the exact merge commit
- Production endpoint: `https://yosseuf-r1.vercel.app`
- Health flow: built endpoint verified locally; production artifact and deployment status verified through Vercel Git integration
- GitHub prerelease: approved for `v0.9.0-rc.1` publication
- Unresolved blockers: 0
