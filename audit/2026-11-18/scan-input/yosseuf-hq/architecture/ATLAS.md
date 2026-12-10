# Architecture atlas

This map is derived from the dependency edges in `manifest/ecosystem.json`. Arrows point from consumer to dependency.

```mermaid
flowchart TB
  HQ["YOSSEUF HQ\nCommand Center"] --> OS["YOSSEUF OS\nProduction Experience"]
  HQ --> DS["Design System\nFoundation v1.0.0"]
  OS --> DS
  DH["Digital Human\nPlanned"] --> AI["AI Core\nPlanned Runtime"]
  DH --> DS
  WEB["Website\nPlanned Gateway"] --> DS
  FUTURE["Future Products\nPortfolio"] --> AI
  HQ -. "governs status" .-> DH
  HQ -. "governs status" .-> WEB
  HQ -. "governs intake" .-> FUTURE
```

## Relationship contract

Solid edges are runtime or experience dependencies. Dotted edges are governance relationships. HQ coordinates evidence and releases but does not become a runtime dependency of every product.
