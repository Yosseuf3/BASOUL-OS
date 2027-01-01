# PWA readiness and Microsoft Store path

BASOUL OS ships to Windows as a PWA: an MSIX package generated from the
live site (PWABuilder) that runs in a standalone window on the Edge
runtime. Same account, same web data, web updates arrive immediately.
There are no extra native Windows features.

## Service worker contract

`public/sw.js` exists for installability and an offline notice only:

- Network-first for every navigation; pages are never cached.
- API, auth and organization data are never intercepted or stored.
- The single cached asset is the public `/offline.html` notice.
- A new worker skips waiting and claims clients, so no stale shell
  is trapped after a deploy.

Behavior is covered by `tests/pwa-service-worker.test.mjs`.

## Store submission outline

1. Developer account in Partner Center (free via
   storedeveloper.microsoft.com; individual accounts cannot later
   convert to company accounts — decide before registering).
2. Reserve the product name; copy Package ID, Publisher ID and
   publisher display name from Product identity.
3. Generate the Windows package at pwabuilder.com from
   https://os.basoul.net with those identity values.
4. Upload the `.msixbundle` (and classic bundle), complete the
   listing (Business category, Arabic and English, privacy policy
   at legal.basoul.net, reviewer account notes), submit for
   certification.

The full listing pack is prepared outside the repository for the
owner's decision; nothing here submits or publishes anything.
