# Owner-approved Build34 ADB update — execution record

Date: November 2, 2026 (Africa/Cairo). Installation method: **Local ADB Installation**, original-AAB-derived APK, not Google Play installation. Production HOLD. **Current result: replacement installation, scoped native smoke checks and fresh reviewer sign-in PASS.** The initial pending observations below are historical and superseded by the completion updates. No claim that all release gates pass.

## Authorization and prechecks

Owner explicitly approved the exact local-test APK in BUILD34_ADB_INSTALL_APPROVAL.md and SHA256619b37c817ad9c3b35f7bd6d3d55999557641b17363e00b93749549a1c9a90a0. Rechecked hash, packagecom.yosseufradwan.os, version4.0.0/code34, signature integrity and signer7540b24f6840365933b712c6e61ff0cbd6f6963208d64c62b2b305a118fb1aac immediately before invoking install; all PASS. USB state device.

Pre-install receipt outside Git records installed32, appUID10017, dataDir/data/user/0/com.yosseufradwan.os, installation/update timestamps and process not running. No app session database, password, customer record or private app file read. Existing session state was not independently observed, so later login state cannot alone prove retention of a previously verified session. No full userdata backup claim.

## Exact operation — initial observation, superseded below

Invoked SDK adb -d install -r with the owner-approved file. No uninstall, pm clear, downgrade, auto-grant, installer spoofing or fallback command. At the latest observation, the command remained pending with no final result; package metadata still reported32. Install result will be written privately only when the command returns; never mark success from command initiation. If it returns failure, stop and retain exact error without destructive retry.

## Initial manual handoff — historical

Phone display mirror was prepared with official Genymobile scrcpy5.0.1, SHA256b12a2c4ee8be317422451fc7dcf8ee20a71b5ea7ef9ad73ddd825a25316227a5 verified against official release metadata. Portable tool outside Git, existing SDK ADB explicitly selected, audio and clipboard synchronization disabled, no recording enabled. Its temporary server is pushed to the device by the official tool; no APK installed by this helper. No phone userdata reset or signing change.

After showing/maximizing the designated mirror window, its phone region was black. Read-only power diagnostics say Awake/displayON; this is not evidence that the phone is powered off or that an installer prompt was definitely observed. An initial non-visible-window capture was unsuitable and was not saved or used as device/store evidence. Do not circumvent a secure/blocked display or inspect unrelated background content.

Requested owner to unlock/check the phone directly and approve only the BASOUL OS update prompt if it appears, or report the actual error/no prompt. Password/lockcode entry remains with the owner; no input automation while waiting. One install command remains pending; do not start a duplicate.

## Initial check snapshot — superseded by completion update

| Gate | Current result |
| --- | --- |
| Exact artifact / signature / USB |PASS |
| Replacement-install final result |PENDING; no final exit/message |
| Installed4.0.0(34) |NOT VERIFIED; latest metadata32 |
| Unchanged appUID/data-directory identity |NOT VERIFIED after update |
| User-visible/session preservation |NOT VERIFIED; no pre-update session-content baseline |
| Launch/dashboard/projects/account/notifications/stability |NOT TESTED on local34 |
| Reviewer-specific login and only isolated organization |NOT VERIFIED; owner credentials required |
| Genuine store screenshots |NOT CAPTURED |

No Build32/33 screenshot relabelled. Accounting, production data/RLS/Auth, EAS identities, signing keys and release settings unchanged. No new EAS build, public deployment, Alpha activation or invitation sending.

## Installation and native smoke completion update

Owner confirmed unlocking and approving the BASOUL OS update on the phone. Original install command returned **Performing Streamed Install / Success**, exit0; no second install/fallback. Post-install metadata confirms **4.0.0(34)**, sameUID10017, same data directory and first-install timestamp; last-update timestamp changed. These establish replacement installation without clearing/removing the app, not a byte-level audit of all userdata. Session contents were never read.

Actual observed on the updated physical Huawei through a portable, verified scrcpy mirror (audio/clipboard sync off, no recording):

| Gate | Executed result |
| --- | --- |
| Updated app foreground/launch |PASS: actual native UI, version34 verified by SDK |
| Dashboard |PASS: rendered workspace/summary with synthetic test data |
| Projects |PASS: one BASOUL Android E2E Project displayed; no project edited |
| Notifications |PASS: empty state/0 unread; no mark-read or notification mutation |
| Account |PASS: displayed approved reviewer email; no account image saved for store |
| Organization refresh |PASS: refreshed and returned only BASOUL OS — Google Play E2E Test, member; no alternative organization selector visible |
| Current reviewer identity |PASS before explicit sign-out: yos­seufai@gmail.com shown in Account; no credentials entered by agent |
| Session persistence after app restart |PASS: stopped/reopened only the app, no clear/uninstall; dashboard/test-org returned without credential entry after owner unlocked phone |
| Session before update |UNVERIFIED baseline: no pre-install session-content/UI comparison. A working authenticated reviewer session was observed after update; do not invent a stronger pre/post data comparison |
| Short-session crash observation |PASS within scope: successful crash-buffer reads for3 observed app PIDs,0 fatal markers. UID-filter query was unsupported and is not counted as passing evidence; no long-term/ANR claim |
| Fresh sign-in after explicit normal logout |PENDING OWNER INPUT: actual login UI observed after normal sign-out, then owner asked to enter credentials directly |

Cold-launch SDK response returned Status:ok. Its first wait~100s included confirmed phone Asleep/displayOFF and manual unlocking; not an app-start performance measurement. A subsequent SDK cold launch after sign-out returned Status:ok, TotalTime339ms/WaitTime342ms; those are activity-manager timings, not a full-network readiness benchmark. Mirror disconnected/restarted during USB interruptions; this alone is not an app crash. Available per-PID crash evidence0 is limited to the observed session.

## Actual screenshots prepared

Three original1080x2400 device PNGs captured through SDK screencap only while exact installed34 and BASOUL OS foreground were checked: dashboard, projects, notifications. Originals and SHA receipts retained privately. Created proportional0.8-size copies with108px side padding (1080x1920), no AI, fabricated UI or cropped screen content. Reviewed these actual files visually: only synthetic test org/project/task data, no account email, password or customer content. The synthetic org identifier is visible; it is not an authentication credential. Account/login screens were not saved as store assets.

Local reviewed assets, **not uploaded/submitted**:
- docs/releases/google-play/assets/phone-build34-local-adb-dashboard.png
- docs/releases/google-play/assets/phone-build34-local-adb-projects.png
- docs/releases/google-play/assets/phone-build34-local-adb-notifications.png

These are **Local ADB Installation screenshots**, not evidence of a Google Play installation, active Alpha or closed-test opt-in. Existing Build34 privacy/deletion-link compliance and all external policy/rollout gates remain separate. Do not overwrite originals or reuse these results for a future binary.

## Fresh reviewer login verified — November 2, 2026

Owner confirmed completing sign-in directly on the phone after the previously observed normal logout/login page. Agent then observed the authenticated native dashboard, opened Account and verified the exact reviewer email `yosseufai@gmail.com`. Organization displayed **BASOUL OS — Google Play E2E Test**, role **member**, ID `7ae6f981-bff9-4d92-9436-eea24436e2e0`. Organization refresh completed with the same context and no alternative organization selector; returning to the dashboard rendered the synthetic workspace without a visible error. SDK metadata independently reconfirmed versionName4.0.0/versionCode34/targetSdk36.

**Fresh reviewer sign-in: PASS. Sole test-organization visibility: PASS within observed UI scope**, consistent with the prior read-only sole-membership evidence. This is not an exhaustive negative cross-tenant/RLS test or a Google Play installation result. Password entry/submission remained entirely with the owner; no credentials extracted or saved. Account screen was observed for identity only, not retained as a store screenshot. No business records modified, no new build, no Alpha activation and no production release. Earlier fresh-login PENDING statements are superseded by this section.
