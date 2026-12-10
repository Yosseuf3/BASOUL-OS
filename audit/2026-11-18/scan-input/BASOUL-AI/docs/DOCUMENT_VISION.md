# Document Vision

The document contract supports PDFs, presentations, scans, screenshots, forms, tables, charts, and diagrams through page-aware sources and region evidence. Original page order is preserved. OCR is a fallback capability, not an automatic source of invented text.

Alpha accepts validated metadata and produces deterministic evidence-backed mock findings. Production storage is disabled: documents are not persisted by `/api/vision`. Future provider adapters may receive approved server-side bytes after a dedicated encrypted temporary-storage ADR.

Unreadable text is reported as unreadable. Citations use source ID, page, normalized region coordinates, and optional excerpts.
