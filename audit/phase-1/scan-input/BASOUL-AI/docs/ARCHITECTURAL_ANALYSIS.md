# Architectural Analysis

Architecture Review mode emits a machine-readable structure containing plan type, rooms, detected element categories, issues, questions, confidence, and region evidence.

Initial categories are walls, doors, windows, rooms, stairs, dimensions, annotations, grids, and axes. Relationships are hypotheses unless visibly supported. Load-bearing function is never asserted from appearance alone, and exact dimensions are never claimed without legible dimension text and governing scale.

The pipeline preserves the original layout and compares it only with user-stated constraints. Redesign is outside the Alpha unless explicitly requested in a later approved workflow.
