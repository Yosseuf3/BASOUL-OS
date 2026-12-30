// Balady mobile assistant — in-app WebView bridge (phone counterpart of
// the desktop bookmarklet #254, which cannot be installed on iPhone).
//
// Flow: from the mobile government-transactions screen the owner taps
// «تحديث من بلدي», Balady opens in an in-app WebView, the owner signs in
// themselves (Nafath/OTP/CAPTCHA stay inside Balady; the app never asks
// for, reads, or stores Balady credentials and never bypasses them),
// navigates to their requests list, and taps an explicit «قراءة الطلبات»
// button. Only that tap injects the SAME extractor the bookmarklet uses
// (collectBaladyAssistantRows, embedded by source) into the current page.
// The page posts back request numbers + raw status text ONLY. Those rows
// feed the SAME parser/matcher/human review as the paste bridge (#253):
// nothing is saved before the human confirms each changed item, and
// unknown statuses are surfaced, never guessed or saved.
//
// Hard limits: extraction only on the explicit tap, only while the
// WebView is on balady.gov.sa (checked in the app AND again inside the
// injected script), no background/scheduled reading, no fetch of Balady
// from the app, no form-field/credential/storage access in the page.
//
// Honest limits: this has NOT been tried on a real Balady page. The real
// DOM may differ, so extraction stays the heuristic from #254 and reads
// only the rows visible on the current page — paginated lists need one
// tap per page. The web paste bridge stays as the fallback.

import {
  BALADY_ASSISTANT_MAX_ROWS,
  baladyAssistantRowsToText,
  collectBaladyAssistantRows,
} from "./balady-assistant-core.mjs";
import {
  buildBaladySyncReview,
  parseBaladySessionPaste,
} from "./balady-sync-core.mjs";

/** Message type the injected script posts back to the app. */
export const BALADY_MOBILE_MESSAGE_TYPE = "basoul-balady-mobile-rows";

/** True only for https URLs on balady.gov.sa or a subdomain of it. */
export function isBaladyUrl(url) {
  try {
    const parsed = new URL(String(url ?? ""));
    return parsed.protocol === "https:"
      && (parsed.hostname === "balady.gov.sa" || parsed.hostname.endsWith(".balady.gov.sa"));
  } catch {
    return false;
  }
}

/**
 * Navigation policy for the in-app WebView. Sign-in may legitimately
 * redirect through Nafath/SSO domains, so https navigation is allowed
 * (the app always shows the current host), but non-https schemes
 * (http, file, intent, javascript, data, …) are blocked. Extraction is
 * a separate, stricter gate: isBaladyUrl on the current page.
 */
export function isAllowedBaladyWebViewNavigation(url) {
  const value = String(url ?? "");
  if (value === "about:blank") return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Hostname for display in the WebView chrome, or "" when unparsable. */
export function baladyWebViewHost(url) {
  try {
    return new URL(String(url ?? "")).hostname;
  } catch {
    return "";
  }
}

/**
 * The script injected on the owner's explicit «قراءة الطلبات» tap only.
 * It re-checks the hostname inside the page (defence in depth: even if
 * the app state were stale, nothing is read outside balady.gov.sa),
 * runs the shared #254 extractor, and posts back numbers + raw status
 * text only — no other page content crosses into the app.
 */
export function buildBaladyMobileExtractScript() {
  return [
    "(()=>{",
    "var send=function(payload){",
    "if(window.ReactNativeWebView&&window.ReactNativeWebView.postMessage){",
    `window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({type:${JSON.stringify(BALADY_MOBILE_MESSAGE_TYPE)}},payload)));}};`,
    "var h=location.hostname;",
    "if(!(h==='balady.gov.sa'||h.endsWith('.balady.gov.sa'))){",
    "send({error:'not_balady'});return;}",
    `var collect=${collectBaladyAssistantRows.toString()};`,
    "var rows=[];",
    "try{rows=collect(document);}catch(e){send({error:'extract_failed'});return;}",
    "send({rows:rows});",
    "})();",
    "true;",
  ].join("");
}

/**
 * Strictly validate a WebView message. Returns { rows } with ONLY
 * { requestNumber, rawStatus } per row (any extra fields a page might
 * attach are dropped), { error } for the script's own error reports, or
 * null for anything that is not our message / carries nothing valid.
 * A crafted message can at worst propose rows for human review — the
 * same trust level as pasting (#253) or the bookmarklet (#254).
 */
export function parseBaladyMobileMessage(data) {
  if (typeof data !== "string" || data.length > 100000) return null;
  let payload;
  try {
    payload = JSON.parse(data);
  } catch {
    return null;
  }
  if (!payload || payload.type !== BALADY_MOBILE_MESSAGE_TYPE) return null;
  if (typeof payload.error === "string" && payload.error) {
    return { error: payload.error.slice(0, 40) };
  }
  if (!Array.isArray(payload.rows)) return null;
  const rows = [];
  for (const row of payload.rows.slice(0, BALADY_ASSISTANT_MAX_ROWS)) {
    const requestNumber = String(row?.requestNumber ?? "");
    const clean = (value, max = 160) =>
      String(value ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, max) || null;
    const rawStatus = clean(row?.rawStatus, 80);
    if (!/^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})$/.test(requestNumber) || !rawStatus) continue;
    const out = { requestNumber, rawStatus };
    for (const [key, max] of [["serviceName", 160], ["beneficiaryName", 160],
      ["city", 80], ["requestDate", 10], ["lastMovementText", 160],
      ["lastMovementDate", 10]]) {
      const value = clean(row?.[key], max);
      if (value) out[key] = value;
    }
    rows.push(out);
  }
  return rows.length ? { rows } : { rows: [] };
}

/**
 * Rows -> human review, through the exact #253 parser and matcher.
 * Pure: mutates nothing, saves nothing.
 */
export function buildBaladyMobileReview(rows, transactions, organizationId) {
  const parsed = parseBaladySessionPaste(baladyAssistantRowsToText(rows ?? []));
  return buildBaladySyncReview(parsed, transactions, organizationId);
}
