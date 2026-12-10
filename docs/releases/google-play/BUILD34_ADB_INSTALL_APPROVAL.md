# Build34 local-update candidate — approval required

Date: November 2, 2026 (Africa/Cairo). **PRE-INSTALL CHECKS PASS / NOT INSTALLED / AWAITING OWNER APPROVAL.** Production HOLD. No phone data/settings/app changed. No new EAS build, source compilation, package/version change or public release.

## Source search and artifact distinction

- Fresh EAS read-only filtered inventory for package com.yosseufradwan.os/versionCode34 returned one finished STORE/production build cb8741e6-f369-4436-a684-9c0406b43675, source9aaa8cc6e22be2dc6abc512dfb918099d457c615, AAB only. Existing GitHub Releases expose APK33, not an original EAS APK34. Examined local approved artifact directories contain no original EAS APK34. No older APK was relabelled.
- Original approved AAB SHA256:228079c4e3034b676deb52c925bf1048a56a9c14bd17fedab0ddd865675c5bac, rechecked unchanged. Its original EAS artifact is https://expo.dev/artifacts/eas/VdmY7TJVRx-Tnw0deLJZ3dSy7SZxBtmuIkFVIqqHmsg.aab .
- Retrieved Google Play's Signed, universal APK from accepted artifact4860245861138298471/version34. Its SHA256 is8f3222ed5d64ffd45c1472faacbf65e52c3c5b4e8395ba0a2ec2df1d2f47f22b. Signature/package/SDK verify, but manifest contains com.pairip.application.Application, com.pairip.licensecheck.LicenseActivity and CHECK_LICENSE; DEX files differ from original AAB. Google documents runtime installer checks. This artifact is **not recommended for this no-Play Huawei test**; successful local launch is not established. It was not installed or modified. No check removed, installer identity forged or Play protection disabled.
- Prepared a separate **local test APK derived from the original unchanged EAS AAB**, using official Google bundletool1.18.3 universal mode and the existing unchanged EAS signing key. This is neither an original EAS APK output nor a Play-installed/device-optimized APK. Do not report subsequent sideload tests as Google Play distribution validation.

## Proposed candidate

Local file (outside Git):

`E:\Codex\Backups\BASOUL-OS\play-launch-20261028\build34-adb-candidate\BASOUL-OS-4.0.0-build34-local-test.apk`

| Check | Evidence |
| --- | --- |
| APK SHA256 |619b37c817ad9c3b35f7bd6d3d55999557641b17363e00b93749549a1c9a90a0 |
| Size |69,673,136 bytes |
| Package |com.yosseufradwan.os |
| versionName / versionCode |4.0.0 /34 |
| Signature integrity |apksigner PASS, APK v2/v3, one signer |
| Signer SHA256 |7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac — identical to installed32 and approved34 signing continuity |
| SDK |min24,target36; phone Android10/API29 meets minimum |
| ABIs |arm64-v8a,armeabi-v7a,x86,x86_64; connected phone supports arm64-v8a/armeabi-v7a |
| Debug / Google-injected installer check |Not debuggable; no pairip/CHECK_LICENSE in this original-AAB-derived manifest |
| Payload equality |17/17 entries identical to approved AAB: JavaScript bundle,2DEX files,14ARM64 libraries;0 mismatches |
| Permission delta versus installed32 |0 additional/removed uses-permission entries |
| Session/context code comparison |No differences found between Build32 source18219ccf4fa67d1b6be830b9ffdec99d835431f2 and Build34 source9aaa in Mobile App, Supabase config, mobileAuth and organization-context files examined |
| Current phone state |Still versionCode32 after preparation; no install occurred |

This validates identity/signature/preliminary update compatibility, not a successful update, guaranteed preservation of every behavior or completed runtime testing. Userdata was not read/extracted for this assessment. Android package-manager replace mode preserves app data by design; actual UID/version/session/UI behavior must be checked after authorized update.

## Tool and key integrity

Official bundletool JAR hash matches Google release metadata: a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29. Existing key read/download only through authenticated EAS; sensitive display declined. Downloaded JKS is byte-identical to the already protected existing keystore. Remote key/default/configuration unchanged. Temporary local credential downloads moved immediately outside Git and restricted; no credential/JKS left in repository, temporary password files removed. No private values printed or submitted publicly.

Initial conversion failed DEX-index validation under the host locale; Google source validator uses locale-sensitive String.format. First locale retry had a PowerShell unquoted-Java-flag parsing error. Successful run used quoted `-Duser.language=en` and `-Duser.country=US` for that Java process only. No AAB rewrite, global locale change or validation bypass. No debug key fallback.

## Exact action awaiting owner approval

After explicit approval, recheck candidate SHA256/signature and connected installed version/identity. Use SDK `adb -d install -r` with this exact local-test APK to target the single USB device and replace the existing app while retaining data. No uninstall, clear, downgrade flag, permission auto-grant or fake Play installer. If installation fails, stop and inspect; do not fall back to erasing data. Capture actual result, versionCode34 and unchanged app UID, then verify launch/navigation/stability without customer-data mutations. Owner enters reviewer credentials directly; test isolated organization visibility and capture real screenshots only after verifying installed34. Label evidence **ADB sideload / original-AAB-derived local test**, not Play installation or Alpha enrollment.

Phone currently has app UID10017/version32 recorded privately for comparison. This is not a userdata backup or a promise that a data-preserving downgrade is available. No data-destructive fallback is authorized. Original APK32 and approved AAB remain preserved.

## Independent launch gates unchanged

Manual deletion remains only partially verified (local form/SQL), provider retention/sharing and final privacy wording unresolved; Data Safety remains draft. Existing policy/request-link source is not part of this exact Build34 artifact, so this sideload cannot solve its separate in-app privacy compliance dependency. Alpha remains inactive;17 listed candidates/0 closed opt-ins, no active invitation URL or14-day interval. No invitation sent. Accounting and Production unchanged.

Official references reviewed:
- https://developer.android.com/tools/bundletool — original-AAB local APK generation and same-key signing.
- https://developer.android.com/tools/adb — replace install -r retains existing app data.
- https://support.google.com/googleplay/android-developer/answer/9844279?hl=en — signed universal APK download.
- https://support.google.com/googleplay/android-developer/answer/10183279?hl=en — installer protection and runtime limitations.
