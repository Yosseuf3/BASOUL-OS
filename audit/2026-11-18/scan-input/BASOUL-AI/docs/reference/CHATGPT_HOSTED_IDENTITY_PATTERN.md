# ChatGPT-Hosted Identity Pattern

Status: Non-runtime reference only.
Origin: extracted from the retired `Yosseuf3/yosseuf-ai-core` starter before archive.

## Purpose

Preserve the small amount of reusable security logic that existed in the old AI Core repository without creating a runtime dependency on it.

This reference does **not** change R1 authentication, authorization, production identity, Supabase configuration, or deployment behavior.

## Reusable rules

When R1 or a future BASOUL AI surface is hosted in an environment that injects authenticated ChatGPT identity headers:

1. Treat hosting-provided identity headers as an identity signal only.
2. Read the authenticated email server-side from the trusted hosting boundary.
3. Treat an optional full name as presentation metadata, not authority.
4. Decode percent-encoded UTF-8 metadata defensively and tolerate malformed input.
5. Fall back to email when optional profile metadata is unavailable.
6. Validate post-authentication return paths before redirecting:
   - require a same-origin relative path beginning with `/`;
   - reject protocol-relative paths beginning with `//`;
   - reject malformed URLs;
   - reject sign-in, sign-out, and callback paths to avoid redirect loops.
7. Keep identity separate from membership and authorization. A valid external identity must never imply BASOUL workspace membership, organization access, administrator rights, or tool permissions.

## Reference pseudocode

```ts
function safeRelativeReturnPath(value: string): string {
  if (!value.startsWith('/') || value.startsWith('//')) return '/';

  let url: URL;
  try {
    url = new URL(value, 'https://app.local');
  } catch {
    return '/';
  }

  if (url.origin !== 'https://app.local') return '/';
  if (isReservedAuthPath(url.pathname)) return '/';

  return `${url.pathname}${url.search}${url.hash}`;
}
```

## BASOUL boundary

This pattern may be used only if the hosting environment actually guarantees the referenced identity headers. It must not replace:

- BASOUL OS Supabase Auth;
- organization-aware authorization;
- RLS;
- secure invitation/member administration;
- R1 governed tool authorization;
- consent and privacy gates.

Any production adoption requires a fresh threat model and explicit integration contract.
