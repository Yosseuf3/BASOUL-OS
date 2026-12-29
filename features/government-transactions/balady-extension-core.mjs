// Balady Chrome extension — popup experience, owner-present only.
//
// The owner presses «تحديث من بلدي» in OS, Balady opens in a new tab,
// the owner signs in themselves (Nafath/OTP/CAPTCHA stay in Balady and
// are never read, asked for, stored, or bypassed), opens the requests
// list, and clicks the extension icon. Only then — the popup is the
// only surface; there is no background worker, no content script, no
// schedule — the popup injects the SAME extractor the bookmarklet uses
// into the active Balady tab (activeTab + scripting, granted by that
// click) and opens OS with the visible rows in the URL fragment. OS
// feeds them to the same parser, matcher and human «ما تغيّر» review as
// the paste bridge. Nothing is saved before the human confirms, and
// unknown statuses are surfaced, never guessed.
//
// Honest limits: first real try (2026-12-30, Balady Business unified
// inbox) read zero — requests are div cards with a status badge, not
// table rows. The extractor is now card-aware and structural (raw
// status travels whatever its wording; unknown wordings surface in
// review), awaiting the owner's re-try on the real page. Until the
// extension is published in the Chrome Web Store it installs manually
// in developer mode (load unpacked). It reads only the rows visible on
// the current page — paginated lists need one click per page.

import {
  BALADY_ASSISTANT_HASH_PREFIX,
  BALADY_ASSISTANT_MAX_ROWS,
  BALADY_ASSISTANT_OS_ORIGIN,
  baladyAssistantRowsToText,
  collectBaladyAssistantRows,
  encodeBaladyAssistantHash,
} from "./balady-assistant-core.mjs";

/** Least privilege: the click grants activeTab; scripting injects once. */
export const BALADY_EXTENSION_PERMISSIONS = ["activeTab", "scripting"];

/** Extension package files, served same-origin from the OS tab itself. */
export const BALADY_EXTENSION_BASE_PATH = "/balady-extension";
export const BALADY_EXTENSION_FILES = [
  "manifest.json",
  "popup.html",
  "popup.css",
  "popup.js",
  "extractor.mjs",
  "README.md",
];
export const BALADY_EXTENSION_DOWNLOAD_NAME = "basoul-balady-extension.zip";
export const BALADY_EXTENSION_FOLDER_NAME = "basoul-balady-extension";

/** True only for balady.gov.sa and its subdomains. Self-contained. */
export function isBaladyHostname(hostname) {
  var host = String(hostname == null ? "" : hostname).toLowerCase();
  return host === "balady.gov.sa" || host.endsWith(".balady.gov.sa");
}

/**
 * Source of public/balady-extension/extractor.mjs, generated from the
 * shared assistant core so the extension can never drift from the
 * bookmarklet extractor. A test pins the committed file to this output.
 * collectBaladyRowsFromPage is self-contained on purpose: the popup
 * passes it to chrome.scripting.executeScript, which serializes the
 * function into the Balady tab — it must not close over anything.
 */
export function buildBaladyExtensionExtractorSource() {
  return [
    "// Generated from features/government-transactions/balady-extension-core.mjs",
    "// Do not edit by hand — the shared extractor lives in balady-assistant-core.mjs.",
    "",
    `export const BALADY_ASSISTANT_OS_ORIGIN = ${JSON.stringify(BALADY_ASSISTANT_OS_ORIGIN)};`,
    `export const BALADY_ASSISTANT_HASH_PREFIX = ${JSON.stringify(BALADY_ASSISTANT_HASH_PREFIX)};`,
    `export const BALADY_ASSISTANT_MAX_ROWS = ${BALADY_ASSISTANT_MAX_ROWS};`,
    "",
    `export ${isBaladyHostname.toString()}`,
    "",
    `export ${collectBaladyAssistantRows.toString()}`,
    "",
    "export function collectBaladyRowsFromPage() {",
    `  var collect = ${collectBaladyAssistantRows.toString()};`,
    "  return collect(document);",
    "}",
    "",
    `export ${baladyAssistantRowsToText.toString()}`,
    "",
    `export ${encodeBaladyAssistantHash.toString()}`,
    "",
  ].join("\n");
}

// --- Store-only ZIP writer (no compression, no dependency) -----------
// The OS tab bundles the extension files above into a downloadable
// .zip in the browser. Store-only keeps this tiny and auditable; the
// package is a few tens of KB of text.

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

export function crc32(bytes) {
  let crc = -1;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

/**
 * Build a deterministic store-only ZIP from [{ name, data }] where data
 * is a string or Uint8Array. Names must be plain relative paths.
 */
export function buildStoreZip(entries) {
  const encoder = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;
  // Fixed DOS date/time (2026-01-01 00:00) for reproducible packages.
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries ?? []) {
    const name = String(entry?.name ?? "");
    if (!/^[A-Za-z0-9._/-]+$/.test(name) || name.includes("..") || name.startsWith("/")) {
      throw new Error(`اسم ملف غير صالح في الحزمة: ${name}`);
    }
    const nameBytes = encoder.encode(name);
    const data = typeof entry.data === "string" ? encoder.encode(entry.data) : entry.data;
    if (!(data instanceof Uint8Array)) throw new Error(`بيانات غير صالحة في الحزمة: ${name}`);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(8, 0, true); // store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true);
    chunks.push(new Uint8Array(local.buffer), nameBytes, data);

    const header = new DataView(new ArrayBuffer(46));
    header.setUint32(0, 0x02014b50, true);
    header.setUint16(4, 20, true); // version made by
    header.setUint16(6, 20, true); // version needed
    header.setUint16(8, 0x0800, true);
    header.setUint16(10, 0, true);
    header.setUint16(12, dosTime, true);
    header.setUint16(14, dosDate, true);
    header.setUint32(16, crc, true);
    header.setUint32(20, data.length, true);
    header.setUint32(24, data.length, true);
    header.setUint16(28, nameBytes.length, true);
    header.setUint32(42, offset, true);
    central.push(new Uint8Array(header.buffer), nameBytes);

    offset += 30 + nameBytes.length + data.length;
  }

  const centralSize = central.reduce((sum, chunk) => sum + chunk.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, (entries ?? []).length, true);
  end.setUint16(10, (entries ?? []).length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const zip = new Uint8Array(all.reduce((sum, chunk) => sum + chunk.length, 0));
  let position = 0;
  for (const chunk of all) {
    zip.set(chunk, position);
    position += chunk.length;
  }
  return zip;
}
