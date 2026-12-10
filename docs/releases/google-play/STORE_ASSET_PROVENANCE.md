# BASOUL OS store asset provenance — owner review

Status: **ChatGPT — Owner Confirmed** for original logo design, November 1, 2026. Commercial exclusivity, trademark clearance and rights in any third-party input remain unverified. No original brand asset was altered. Earlier UNKNOWN statements below describe the repository-only investigation before this owner confirmation and are superseded only for original AI provenance.

## Owner confirmation and current classification — November 1, 2026

The project owner explicitly confirmed in this execution session that the original BASOUL logo design was created using ChatGPT. This is owner testimony, not recovered generation metadata or independently inspected prompts. The exact generation date, model, account plan, input/reference rights and human contribution are not established by that statement.

| Asset | Current classification | Evidence type |
| --- | --- | --- |
| Original BASOUL logo design | ChatGPT — Owner Confirmed; AI-created original | Explicit owner statement; Git only establishes later supplied PNG import |
| 1024 app icon / Mobile icon | Derivative of approved original visual identity | Supplied family manifest and identical source/Mobile bytes; no new generation inferred |
| 512 Play icon | Derivative containing AI-origin identity | Exact reproducible Sharp resize; downstream resize did not use generative AI |
| Feature graphic | Derivative containing AI-origin identity | Exact reproducible Sharp/SVG composition; downstream layout/resize did not use generative AI |

Non-AI resizing/composition does not erase the AI origin of incorporated artwork. Genuine phone screenshots are a separate class: do not label all future captures by inference or present marketing artwork as a screenshot. Assess each submitted asset on its actual content and Google's UI wording.

### Official terms review and limits

Reviewed [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) (displayed effective January 1, 2026), Content and Using our Services sections. As between user and OpenAI, output rights are assigned to the user to the extent permitted by law. Commercial reuse is consistent with these provisions subject to applicable terms, policies, input rights and law; there is no general noncommercial restriction on these image outputs in the reviewed terms. This is not a trademark license, exclusivity certificate or guarantee of copyright protection/non-infringement. Similar outputs may be supplied to others, third-party outputs are excluded from the assignment, and the user must have rights to inputs and avoid infringing others' rights. Do not represent AI output as human-generated.

The applicable contract still depends on the account/service, residence and creation date: the page distinguishes individual services, EEA/UK/Swiss terms and business services. Those historical facts have not been verified. This review does not accept new terms for the owner or establish that this exact contract governed generation. Retain any original conversation/export and third-party input licenses if available. Legal trademark/rights clearance remains separate; no exclusive registration or clearance is asserted.

### Google Play declaration applicability

[Google Play official declaration guidance](https://support.google.com/googleplay/android-developer/answer/17262077) requires self-declaration for submitted visual assets and asset-specific assessment through creation flows or Asset library details. The icon and feature graphic incorporate the owner-confirmed AI-created identity: the supported factual choice is **Label assets as created or edited using AI**, scoped to these assets. Do not select Don't label assets on the theory that the last resize was non-AI. This asset label is distinct from declarations about AI functionality inside the application, and does not prove legal ownership. Console saved-state evidence, if performed, is recorded in the launch report; this documented decision alone is not a claim of successful submission.

## Historical repository-only audit (before owner confirmation)

Audit completed/reviewed November1,2026 (Africa/Cairo). This report preserves the distinction between documented derivative operations and the unknown creation history of the supplied root reference.

## Actual files for visual confirmation

Primary logo:

![Actual supplied BASOUL primary logo](../../../brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png)

Current Play icon (derived from the byte-identical Mobile icon):

![Actual Play icon](assets/app-icon-512.png)

Current Play feature graphic (marketing artwork, not a screenshot):

![Actual Play feature graphic](assets/feature-graphic-1024x500.png)

## Asset-by-asset findings

| Asset / exact path | Known origin and classification | Evidence | Unknowns and recommendation |
| --- | --- | --- | --- |
| Primary logo: brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png | Existing713×222 raster master, described as derived from supplied user-approved visual reference | First added in d273ed0408a14222e52780af6396e97ba8b08d47, August9; foundation/SUPPLIED_README.md, README.md, specs/manifest.json and SHA256_MANIFEST.csv | No original design project, artist/source license or AI-creation record found in examined brand package/history. Preserve unchanged; owner must confirm original reference provenance and rights before a definitive store declaration |
| Original app icon: brand/basoul/assets/app-icons/BASOUL_App_Icon_1024.png; deployed app source mobile/assets/icon.png | Existing1024×1024 brand export; Mobile file is an exact byte-for-byte copy, not a newly drawn symbol | Source added in d273ed0; mobile branding commit a8f6b073c54e5a4b330b5bae3f29100e70a27954; PHASE_5_EXECUTION_REPORT.md; independent SHA equality | Copying proves integrity, not original authorship/AI status. Reuse is technically consistent with approved branding; commercial rights and original AI status still need confirmation |
| Play icon: docs/releases/google-play/assets/app-icon-512.png | Newly derived512×512 resize of mobile/assets/icon.png during Play preparation, committed in9aaa8cc6e22be2dc6abc512dfb918099d457c615 | Local assets.cjs uses Sharp.resize(512,512).png(); independent in-memory reconstruction reproduces exact SHA | No AI generation used for this resize; inherits unresolved original icon provenance. Preserve source. Review channel/format requirements before final submission |
| Feature graphic: docs/releases/google-play/assets/feature-graphic-1024x500.png | Newly composed1024×500 marketing artwork: SVG background/text plus a260px resized existing icon | Same9aaa8cc commit; assets.cjs uses Sharp/librsvg composition; independent reconstruction reproduces exact SHA | New composition is deterministic, not generative AI and not a screenshot. Inherits original icon rights/AI uncertainty. Composer requests Arial; no font file or third-party photo was added, and actual font fallback/licensing is not documented. Normalize required output format only after source/right questions resolved |

## Byte identity and dimensions

| File | SHA-256 |
| --- | --- |
| Primary logo | 3643eb9645d50164eeac39e463b887119f4bc1a5ffc77f54d90f5cf9a10de486 |
| Original1024 icon and mobile/assets/icon.png | 8e02fee509d0aebc42d5f0f6f27802fbb9f491c076631bc87bc694639dbfd50d |
| Play512 icon | 8d2fdba81e984e80061bbf6fbcc7e8c53b343fe8e0a6edfe1e793d762c2e75f9 |
| Feature graphic | 3d99f843fe9c5199400918f586399dcf26735109ddf00d0fc3bf1c6d82b4a1a2 |

Technical format observation: Sharp reports no alpha channel on Play512 icon and an alpha channel on the feature graphic. Google's official guidance specifies32-bit PNG with alpha for icons and24-bit PNG without alpha or JPEG for feature graphics, although Console accepted the uploaded image files. This audit does not claim format compliance merely from successful upload. Before final asset submission, perform a lossless channel/format normalization and verify pixel identity; do not redraw or regenerate the logo. No conversion/upload was performed during this provenance-only review.

## External elements and evidence boundary

Visual review of actual files shows the stylized B symbol and BASOUL/BASOUL OS text; no other recognizable brand name, external watermark or third-party photography is visible. The composition uses a plain background and text. This is not trademark clearance or a legal guarantee of uniqueness. No asset-specific rights assignment, original vector/design source or AI-generation prompt/model record was found in the examined package. Absence of AI metadata is not proof of non-AI origin. The supplied manifest explicitly says PNGs were pixel-derived from the approved reference and forbids future generative reinterpretation; that restriction does not establish how the reference itself was originally made.

## Required owner evidence/decision

### Extended recovery search authorized by owner — November1

Read-only scope: complete, non-truncated current main trees of BASOUL-OS, BASOUL-Accounting, BASOUL-Design-System, BASOUL-AI, YOSSEUF-Platform and YOSSEUF-OS-V1; OS local all-ref object/addition history; Accounting local icon and native-design history; separate blob-filtered bare history copies of Design-System and AI; chronological owner commit search; PR43 body/comments. Private repository tree inventories remain outside Git. Accounting working files/branches/settings were not changed and tracked worktree status stayed clean.

- Earliest preceding naming record found:9e87156f624895b2365ba6ece746dc1560de4aaa, August8, Brand Genesis research. It is a deterministic name-generation/decision record, explicitly not artwork creation or trademark clearance. It cannot establish a logo generator/designer.
- Earliest supplied visual family/master package found in examined refs: d273ed0408a14222e52780af6396e97ba8b08d47, August9 Cairo / August8 UTC, [PR43](https://github.com/Yosseuf3/BASOUL-OS/pull/43). PR says24 supplied PNGs/README/manifest were preserved byte-for-byte against an extracted source. It documents import, not original design. Its visible comment is deployment metadata, not a creator/license statement.
- Reference board `brand/basoul/reference/BASOUL_Product_Family_Approved_Reference.png` entered with that package. No earlier matching main logo object was found in examined OS all-ref history. The committer's identity is not evidence that the committer designed the artwork.
- Accounting main28820e1703613783f918b64dc4ce9015637ab7e8 contains `mobile/assets/BASOUL_App_Icon_1024.png` with the exact same Git blob149dd48f93a0989be8e9a2041c4984fa330fcd9b as OS's source icon. Accounting local history first adds it in06cf677607e2087b2eefc41f1a7e70c055dba0d1, September4 Cairo. It is a later shared derivative, not an earlier original. Accounting feature graphics are separate assets and were not reused for OS.
- No SVG/PSD/AI/FIG/Sketch/XCF BASOUL master was recovered from the examined current trees/history. Design-System's inspected all-ref image/native-design addition history is empty. AI's history has July31 generic/legacy favicon/file/globe/window SVGs; visual/path inspection shows different geometry, not the approved B symbol. Platform SVGs include diagrams and shared generic icons. OS retains legacy YOSSEUF SVG icons, not native BASOUL masters. None is substituted for the approved artwork.
- Original designer, creation tool, original-reference AI involvement and asset-specific rights remain **UNKNOWN**. The known downstream Sharp resize/composition remains verified. No evidence justifies selecting AI or non-AI by inference; the existing identity is retained.

This is the earliest recoverable evidence within the stated scope, not proof that no earlier source exists in unreachable/deleted history, a designer's files, attachments or external storage. The remaining useful intervention is the original supplied package/reference and creator/license/AI-origin confirmation, not redesigning the identity.

Confirm the source/creator of the supplied brand reference, whether AI was used in its creation or editing, and the commercial rights/license or ownership covering the symbol, wordmark and icon. One documented root-reference confirmation can cover derivatives only when its scope explicitly includes them. If uncertain, retain UNCONFIRMED and obtain creator/license evidence; do not choose either AI declaration by guesswork or replace approved identity with invented artwork.

Actual assets for visual review are linked by the paths above; the store composition is marketing artwork, never presented as an application screenshot. Genuine Build34+ phone screenshots remain separately required.

Sources:
- https://github.com/Yosseuf3/BASOUL-OS/commit/d273ed0408a14222e52780af6396e97ba8b08d47
- https://github.com/Yosseuf3/BASOUL-OS/commit/a8f6b073c54e5a4b330b5bae3f29100e70a27954
- https://github.com/Yosseuf3/BASOUL-OS/commit/9aaa8cc6e22be2dc6abc512dfb918099d457c615
- https://support.google.com/googleplay/android-developer/answer/17262077
- https://support.google.com/googleplay/android-developer/answer/9866151
