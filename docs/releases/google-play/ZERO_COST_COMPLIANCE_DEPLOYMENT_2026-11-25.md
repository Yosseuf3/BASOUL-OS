# Zero-cost compliance deployment — 2026-11-25

## Verified publication
- Cloudflare Pages Direct Upload project: basoul-legal (free account; no upgrade/payment).
- Cloudflare account: b37f6967b79b8d68580fc3c23e77a871.
- Canonical URLs: https://legal.basoul.net/privacy and https://legal.basoul.net/account-deletion.
- Both redirect 308 to trailing-slash paths, then HTTP 200 with successful TLS verification.
- Cloudflare Custom domains: Active, SSL enabled.
- Porkbun: added only CNAME legal -> basoul-legal.pages.dev, TTL 600; existing os/other records unchanged.
- Existing https://os.basoul.net returned HTTP 200 after publication.
- Source: approved PR186 commit 0ce3912cf64af9a5a51869a28e138501adfaf4fe, rendered to static HTML; no CAD/container/database/auth dependencies.
- Local static package: E:/Codex/Workspaces/BASOUL-OS-legal-static. Upload ZIP: E:/Codex/Temp/basoul-legal-upload.zip.
- Arabic/English content observed live without authentication. At 390px viewport neither page overflows horizontally.
- Synthetic request preparation produced the correct bilingual mailto draft. No mail sent; no account deleted. Ownership verification remains a separate manual step; full deletion fulfillment has NOT been tested.
- CSP, no-referrer and nosniff headers verified live. No credential fields or third-party application scripts. Browser extensions are outside the deployed application.

## Android35
- Source commit: 5a4894572ce20caa062e339150704f7f5ec48a8d, local branch codex/build35-legal-domain-20261125.
- Mobile links now use the verified canonical legal URLs, with no identity/session query parameters.
- Required SDK57 patches: expo57.0.34, expo-dev-client57.0.22; CLI57.0.35; upstream node-forge1.4.4; CLI no longer depends on Zod.
- Security gate keeps exact reviewed versions/topology and rejects all HIGH/CRITICAL or missing evidence; no exception added.
- Clean root/mobile installations passed; mobile TypeScript passed; Expo Doctor21/21; Android export passed.
- Postpatch root tests289/289, security-policy9/9, crypto12/12 and links3/3 passed.
- Postpatch strict production audit:0 HIGH/CRITICAL,0 LOW,3 MODERATE.
- EAS production AAB build b6530064-1b46-447e-8be7-ae83416c8da3 started for4.0.0(35), existing remote signing credentials retained.
- Artifact, signing and hosted CI status pending verification. Build34 device evidence does not cover Build35.

## Safety
- Additional paid services: none. No Vercel Pro, registry deletion, CAD changes, production promotion, database mutation, credential rotation or Accounting modification.
- No Git push/PR/deployment triggered for mobile changes in this session. Local commit preserves reviewed build inputs; no CI check bypassed.
- Production/public Google Play release remains HOLD.
- Cloudflare Pages deployment: bf58d260-fe9c-41f3-a64f-5e80f82d70db.
- Remaining MODERATE audit chain: expo -> @expo/fingerprint -> minimatch (GHSA-g3hv-75wg-m249). No HIGH gate bypass.
- EAS state observed: IN_QUEUE; no extra paid quota or priority purchased.

- EAS Console confirms Free Tier Queue, waiting for available worker; no payment or quota upgrade requested.
- Existing AAB34 certificate SHA256 (local artifact): 7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac. Compare AAB35 before acceptance.
- Non-mobile CI has not been claimed for new source commit; no remote push was made to avoid another Vercel/CAD build.


## Play Console progress
- Privacy URL saved; Console explicitly confirmed Change saved.
- Data Safety nine types completed and saved; fixed Files/docs sharing to reflect uncertain OpenAI optional sharing, alongside Photos. Final Save confirmed Your change has been saved.
- Deletion request URL saved. No claim that deletion fulfillment was tested.
- Dashboard now exposes Preview and confirm release / Send release for review; existing Alpha draft still needs final binary.
- Console shows0 testers currently opted-in; Egypt/Saudi Arabia and existing BASOUL OS Closed Alpha list remain pending changes. No Accounting settings changed.


## Final artifact — PASS
- EAS status FINISHED, production profile; build b6530064-1b46-447e-8be7-ae83416c8da3.
- AAB: E:/Codex/Backups/BASOUL-OS/build35-20261125/BASOUL-OS-4.0.0-build35.aab.
- Artifact: https://expo.dev/artifacts/eas/AP31Igs1vbHx_unEiJTzb6n_bi1VJQvYpFPCHWWwOuA.aab.
- SHA256: 84ffa65b29cbdf893c0a856913fcc6ecd4257476c5a5976853df1004ca5a5b36.
- Manifest: com.yosseufradwan.os;4.0.0;versionCode35;minSDK24;targetSDK36; no debuggable/testOnly flags.
- Signature certificate SHA256:7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac, matches AAB34. No keystore changed.
- bundletool1.18.3 checksum matches official Google release. Default Arabic JVM locale produced a false dex-name validation error; the identical AAB validated successfully with -Duser.language=en -Duser.country=US. No AAB bytes changed. The validation log is retained beside the AAB.
- jarsigner verified the bundle. Warnings about self-signed certificate/no timestamp and JarInputStream ordering are retained in the log; no assertion of public-CA trust is made. Google Play acceptance has not yet been tested for35.
- Both legal URLs found in embedded Hermes runtime bundle. Limited marker scan found no PEM private-key or sk-proj marker; this is not a comprehensive secret-proof claim.
- Physical-device testing for35 NOT TESTED;34 evidence is not reused.
- Data Safety COMPLETE/SAVED, not Google-approved. Alpha NOT ACTIVATED;0 actual opt-ins last observed. No invitations sent.
- Compliance hosting and artifact ready for Instinct handoff. No connected Instinct delivery tool is available; no external message or upload to another recipient was performed.
- Additional financial cost: $0; no upgrade/payment/priority purchased. Existing product Production remains HOLD.
