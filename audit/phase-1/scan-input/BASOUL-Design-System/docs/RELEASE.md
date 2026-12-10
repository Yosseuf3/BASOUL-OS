# Release policy

Foundation uses semantic versioning. Tokens are public API: removing or changing the meaning of a token is breaking; adding tokens is minor; documentation and non-semantic corrections are patch changes.

A release requires `npm run quality`, a clean generated diff, accessibility review for changed color pairs, migration notes for breaking changes, aligned package versions, and an annotated Git tag. Foundation v1 packages are versioned together.
