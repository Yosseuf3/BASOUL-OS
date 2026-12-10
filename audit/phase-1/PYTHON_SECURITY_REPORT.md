# Python gateway security

Phase 1 source remediation only. Status: PARTIAL. No push, PR, deployment, production SQL, database wake, credential rotation, store submission, paid build or purchase. Findings are tied to exact baseline lines; resulting commit/file hashes and full patches provide final-source locations.

BAS-OS-PY-PYTHON-MULTIPART and BAS-OS-PY-STARLETTE: all 13 original advisory records are retained in evidence/execution-ledger.json. Compatible chain: FastAPI 0.140.0, Starlette 1.3.1, python-multipart 0.0.31; ezdxf 1.4.2 and uvicorn 0.34.2 retained. requirements.lock pins all transitive packages with hashes. Both Dockerfiles use --require-hashes and include worker helpers; their CLI versus HTTP entrypoints are preserved.

Fresh Python 3.12.15 Debian venv installation, pip check and 10 unit tests PASS. pip-audit 2.9.0 reports zero advisories for all 24 locked packages (python-after-audit.json). Test-only httpx 0.28.1 is installed separately. Initial Alpine resolution and initial network timeout are retained as failed attempts, superseded by the final Debian clean run; no unsupported dependency forcing.

ASGI authentication uses constant-time comparison before multipart receive. Aggregate body 4.4 MB, file 4 MiB, read 10s, worker 30s, output JSON 4.4 MB. Internal worker runs with allowlisted environment, excludes service credential, process-group timeout kill/reap, suppressed child output and no shell. Fresh resource wrapper sets address space 1 GiB, CPU 30s, output file 32 MiB, descriptors 64 and process count 32 before exec. Limits are per process/per UID as supported by Linux; root/cgroup/global concurrency constraints are not claimed. Production container configuration and simultaneous-worker aggregate memory remain unverified.

Minimal resource-budget security correction is supplemental to P1 intake hardening; original P4 converter-budget finding is not silently reassigned or counted among the 60. Existing CAD conversion behavior retained.

Reproduce: create Python 3.12 venv, pip install --require-hashes -r tools/cad-ingestion/requirements.lock; pip check; install httpx==0.28.1 as test tooling; python -m unittest discover -s tools/cad-ingestion -p test_security.py -v. Exact commands and exits: python-final-results.json. No external converter fidelity or deployed gateway test.
