# Connected phone Build34 update preflight — November 2, 2026

Decision: **BLOCKED for Google Play Internal Testing update on the inspected phone environment.** No uninstall, data clear, app update, alternative APK installation, signing change or new build performed. Production HOLD.

## Read-only verification

| Item | Result / evidence |
| --- | --- |
| USB authorization | PASS: adb -d get-state=device; targeted read-only package/property calls succeeded |
| Phone | HUAWEI JEF-NX9, previously identified as Nova7, Android10/API29; no serial retained in report |
| Installed app | com.yosseufradwan.os, versionName4.0.0, versionCode32, min24,target36 |
| Recorded installer | com.android.packageinstaller, not Google Play |
| Installed APK SHA256 | b7988e469fa7cab82f3c3f2d496041c258fd9f29c08285940c115a8fb5c806a7 — exact match to approved published Build32 baseline |
| Installed signature integrity | PASS: Android SDK apksigner verify |
| Installed signer SHA256 |7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac |
| Approved Build34 signer | Same digest, compared with retained Build34 AAB verification/continuity receipt; no claim of a new live Play Console certificate read in this preflight |
| Google Play Store package | com.android.vending not returned by package inspection |
| Google Play Services package | com.google.android.gms not returned by package inspection |

Copied only the installed base.apk to a private backup directory for verification; no app userdata, password, session or private signing key extracted. apksigner initially could not run because shell JAVA_HOME/java was absent; reran successfully using installed Android Studio JBR via process-scoped JAVA_HOME. No system Java/PATH change. Receipt and APK remain outside Git under connected-phone-build32.

## Interpretation

Package identity, higher target versionCode, minimum SDK and certificate continuity provide preliminary compatibility for a same-signer in-place update; they do not prove a completed update or preservation of all app data. The current obstacle is the absence of a native Google Play distribution path in the inspected environment, not an observed signing mismatch. Do not infer an available Store in another profile/container or install unofficial Google services. Owner's earlier Play34 test may have used another device; it cannot be transferred to this currently installed32.

## Exact owner handoff

Use the Google Play-capable authorized test phone on which Build34 was installed, or identify an existing officially supported Play profile/device. On that device, with the authorized tester Google account, open https://play.google.com/apps/internaltest/4701093848060632570 and update BASOUL OS from Play without uninstalling. Connect it with USB debugging authorized and keep password entry under owner control. The next agent check must confirm versionCode34 and recorded installer before login/screenshots.

If the owner instead wants this phone updated by a non-Play artifact, explicit alternative-install authorization and artifact/source/signature verification are required first. No such installation is authorized or performed here, and it must never be reported as Play-distributed validation. Do not start a new EAS build to work around the current device's missing Store.

## Tests not executed

Build34 update, post-update launch/navigation/stability, exact reviewer yos­seufai@gmail.com login, sole test-organization visibility and genuine Build34 store screenshots: **NOT VERIFIED** on this phone. No customer records modified and no old screenshot relabelled. Current Alpha remains a separate inactive draft with its previously documented privacy/Data Safety/listing gates; no release or invitation send performed.
