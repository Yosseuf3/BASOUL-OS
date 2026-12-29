// Balady session sync — pure parsing / matching / review logic.
//
// Owner-present session bridge only. The web app cannot read the owner's
// Balady tab directly (Same-Origin Policy), so the owner opens Balady in
// their own browser session, signs in themselves (Nafath/OTP stay there),
// and pastes the requests-list content (text/HTML) or uploads an exported
// file here. Nothing in this module stores or asks for Balady credentials,
// bypasses Nafath/OTP/CAPTCHA, fetches Balady, or runs on a schedule.
// Parsing and matching NEVER save: a human confirms or rejects every
// changed item first, and only confirmed changes reach the saver callback.

import { onlyOwnOrganization, parseCsv } from "./government-transactions-core.mjs";

/** Balady Business (بلدي أعمال) portal; opening it redirects to the unified SSO login in the owner's own session. Never hardcode a one-time SSO authorize URL (nonce/state). */
export const BALADY_PORTAL_URL = "https://business.balady.gov.sa/";

/** Convert Arabic-Indic / Eastern digits and unify Arabic letter forms. */
export function normalizeBaladyText(value) {
  return String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[\u064B-\u0652\u0640]/g, "") // diacritics + tatweel
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

// Balady status wordings mapped to our nine pipeline statuses, ordered
// longest/most-specific first at match time. Calibrated on the owner's
// real Balady Business export (2026-12-30: 48 distinct statuses over
// 2,465 requests; statuses only, no request data in this repo) at his
// decision «اضف كل الحالات الظاهرة بالملفات»: every observed wording
// maps, with Balady's raw text kept in the «ما تغيّر» review. Three
// mappings are declared assumptions for the owner to confirm:
// «المستفيد» -> returned (awaiting beneficiary action) and
// «تحت الاجراء» -> in_office. («في إنتظار الإستلام» -> sent_to_office
// is owner-confirmed: transferred from the beneficiary, awaiting the
// office receiving the transaction.) A NEW wording not in this
// dictionary still surfaces as unknown_status, never guessed.
const BALADY_STATUS_PHRASES = [
  // approved, awaiting payment
  ["معتمدة بانتظار السداد", "approved_awaiting_payment"],
  ["معتمد بانتظار السداد", "approved_awaiting_payment"],
  ["بانتظار سداد الفاتورة", "approved_awaiting_payment"],
  ["بانتظار السداد", "approved_awaiting_payment"],
  ["بانتظار الدفع", "approved_awaiting_payment"],
  ["بانتظار اتمام عملية الدفع", "approved_awaiting_payment"],
  ["تمت الموافقة", "approved_awaiting_payment"],
  ["الموافقة المبدئية سارية", "approved_awaiting_payment"],
  ["بانتظار اصدار الصكوك", "approved_awaiting_payment"],
  ["بانتظار اصدار الهوية العقارية", "approved_awaiting_payment"],
  ["بانتظار اصدار وثيقة التأمين", "approved_awaiting_payment"],
  ["معتمد", "approved_awaiting_payment"],
  ["تم إصدار فاتورة السداد", "approved_awaiting_payment"],
  ["إصدار فاتورة", "approved_awaiting_payment"],
  // returned to the office (needs office action again)
  ["معادة للمكتب", "returned"],
  ["أعيدت للمكتب", "returned"],
  ["تمت الإعادة للمكتب", "returned"],
  ["مرتجعة للمكتب", "returned"],
  ["معاد للمكتب الهندسي", "returned"],
  ["معاد للمكتب", "returned"],
  ["معاد للتعديل", "returned"],
  ["رفض أولي", "returned"], // Salama preliminary rejection: back for correction
  ["مهلة تصحيحية", "returned"],
  ["المستفيد", "returned"], // assumption: awaiting beneficiary action
  ["معادة", "returned"],
  ["مرتجعة", "returned"],
  // at the municipality / authority
  ["عند الأمانة", "at_municipality"],
  ["لدى الأمانة", "at_municipality"],
  ["قيد الدراسة لدى الأمانة", "at_municipality"],
  ["تحت الدراسة في الأمانة", "at_municipality"],
  ["مرسلة للأمانة", "at_municipality"],
  ["أرسلت للأمانة", "at_municipality"],
  ["بانتظار اعتماد الأمانة", "at_municipality"],
  ["لدى الجهة المختصة", "at_municipality"],
  ["الطلب لدى مهندس", "at_municipality"],
  ["الطلب لدى استقبال", "at_municipality"],
  ["بانتظار اعتماد البلدية", "at_municipality"],
  ["موافقة البلدية", "at_municipality"],
  ["في انتظار الاعتماد", "at_municipality"],
  ["بانتظار نتائج التفتيش", "at_municipality"],
  ["انتظار الكشف", "at_municipality"], // Salama inspection, at the authority
  // inside the engineering office
  ["داخل المكتب", "in_office"],
  ["لدى المكتب الهندسي", "in_office"],
  ["قيد الدراسة لدى المكتب", "in_office"],
  ["تحت الدراسة بالمكتب", "in_office"],
  ["بانتظار استكمال المكتب", "in_office"],
  ["قيد المعالجة بالمكتب", "in_office"],
  ["مستلم من المكتب الهندسي", "in_office"],
  ["بانتظار مراجعة المكتب الهندسي", "in_office"],
  ["في انتظار مراجعة المكتب الهندسي", "in_office"],
  ["المكتب الهندسي مرحلة التعاقدات", "in_office"],
  ["مشرف إضافة وتعديل مكونات", "in_office"],
  ["مشرف إدخال بيانات رخصة قديمة", "in_office"],
  ["تحت الاجراء", "in_office"], // assumption, see header
  // sent to the office, not yet taken in
  ["تم إرسال الطلب إلى المكتب الهندسي", "sent_to_office"],
  ["تم إرسال الطلب للمكتب الهندسي", "sent_to_office"],
  ["أرسل الطلب إلى المكتب الهندسي", "sent_to_office"],
  ["تم الإرسال إلى المكتب الهندسي", "sent_to_office"],
  ["مرسلة إلى المكتب الهندسي", "sent_to_office"],
  ["محالة إلى المكتب الهندسي", "sent_to_office"],
  ["مرسلة للمكتب", "sent_to_office"],
  ["تم الإرسال للمكتب", "sent_to_office"],
  ["بانتظار قبول المكتب", "sent_to_office"],
  ["محالة للمكتب", "sent_to_office"],
  ["اعادة اختيار المكتب الهندسي", "sent_to_office"],
  // Owner-confirmed: transferred from the beneficiary, awaiting the
  // office receiving the transaction.
  ["في انتظار الاستلام", "sent_to_office"],
  // completed / issued — «منتهي/منتهية» in Balady Business means a
  // finished, closed request (owner-confirmed 2026-12-30, not assumed)
  ["منتهي", "completed"],
  ["منتهية", "completed"],
  ["مكتمل", "completed"],
  ["تم الاستلام", "completed"],
  ["تم إنجاز الطلب", "completed"],
  ["اكتمل الطلب", "completed"],
  ["تم إصدار الرخصة", "completed"],
  ["تم الإصدار", "completed"],
  ["تم الإنجاز", "completed"],
  ["منجزة", "completed"],
  ["مكتملة", "completed"],
  ["صادرة", "completed"],
  ["معتمدة نهائياً", "completed"],
  // rejected (no office action can revive it as-is)
  ["تم رفض الطلب", "rejected"],
  ["تعذر انجاز الطلب", "rejected"],
  ["تم الرفض", "rejected"],
  ["مرفوض", "rejected"],
  // cancelled / withdrawn
  ["مسحوب", "cancelled"],
  ["ملغي", "cancelled"], // covers «ملغى» and «ملغي من الدفاع المدني»
  // draft, not yet sent
  ["مسودة", "draft"],
];

const NORMALIZED_PHRASES = BALADY_STATUS_PHRASES
  .map(([phrase, status]) => ({ phrase: normalizeBaladyText(phrase), status, raw: phrase }))
  .sort((a, b) => b.phrase.length - a.phrase.length);

/**
 * Map one Balady status text to our status, or null when unknown/ambiguous.
 * Returns { status, matchedPhrase } or null — never guesses.
 */
export function mapBaladyStatusText(text) {
  const normalized = normalizeBaladyText(text);
  if (!normalized) return null;
  for (const entry of NORMALIZED_PHRASES) {
    if (normalized.includes(entry.phrase)) {
      return { status: entry.status, matchedPhrase: entry.raw };
    }
  }
  return null;
}

const HTML_ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodeEntities(text) {
  // Single pass: decoded output is never re-decoded.
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, body) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      return String.fromCodePoint(parseInt(body.slice(2), 16));
    }
    if (body.startsWith("#")) return String.fromCodePoint(Number(body.slice(1)));
    return HTML_ENTITIES[body.toLowerCase()] ?? whole;
  });
}

const BLOCK_TAGS = new Set(["tr", "li", "div", "p", "section", "article", "h1", "h2", "h3", "h4", "h5", "h6"]);
const CELL_TAGS = new Set(["td", "th"]);

/**
 * Flatten pasted HTML to tab/newline text with a linear tag tokenizer
 * (no regex sanitization); plain text passes through. Script/style
 * bodies are dropped. The result is only ever parsed as data — it is
 * never inserted into the DOM.
 */
export function baladyPasteToText(input) {
  const source = String(input ?? "");
  let text = source;
  if (/<[a-z]/i.test(source)) {
    let out = "";
    let i = 0;
    let skipUntil = null; // closing tag name while inside script/style
    while (i < source.length) {
      const lt = source.indexOf("<", i);
      if (lt === -1) {
        if (!skipUntil) out += source.slice(i);
        break;
      }
      if (!skipUntil) out += source.slice(i, lt);
      const gt = source.indexOf(">", lt);
      if (gt === -1) break; // unterminated tag: drop the rest
      const tagBody = source.slice(lt + 1, gt).trim();
      const closing = tagBody.startsWith("/");
      const name = tagBody.replace(/^\//, "").split(/[\s/>]/)[0].toLowerCase();
      if (skipUntil) {
        if (closing && name === skipUntil) skipUntil = null;
      } else if (!closing && (name === "script" || name === "style")) {
        skipUntil = name;
      } else if (name === "br" || (closing && BLOCK_TAGS.has(name))) {
        out += "\n";
      } else if (closing && CELL_TAGS.has(name)) {
        out += "\t";
      } else {
        out += " ";
      }
      i = gt + 1;
    }
    text = decodeEntities(out);
  }
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \u00a0]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

const REQUEST_NUMBER_RE = /(?:[A-Z]{2,4}-\d{4,}|\d{6,15})/gi;
const STATUS_LABEL_RE = /(?:حالة الطلب|حالة المعاملة|الحالة)\s*[:：]?\s*([^|\t,;،]+)/;

function rawStatusFromLine(line, mapped) {
  const labelled = line.match(STATUS_LABEL_RE);
  if (labelled) return labelled[1].trim().slice(0, 80);
  // Balady's ORIGINAL wording stays in the review, not the dictionary
  // phrase it matched: prefer the actual Arabic cell (tab/pipe/comma
  // rows) when it is status-sized; fall back to the matched phrase
  // only for long free-text lines.
  const cells = line.split(/[\t|,;،]/).map((c) => c.trim()).filter(Boolean);
  if (cells.length >= 2) {
    const arabic = cells.filter((c) => /[\u0600-\u06FF]/.test(c) && !/^\d+$/.test(c));
    if (arabic.length && arabic[arabic.length - 1].length <= 80) {
      return arabic[arabic.length - 1];
    }
  }
  if (mapped) return mapped.matchedPhrase;
  return null;
}

function entriesFromDelimitedTable(text) {
  // Exported CSV/TSV with a header naming the request-number and status
  // columns: parse by column, not by guessing positions.
  const table = parseCsv(text.replace(/\t/g, ","));
  if (table.length < 2) return null;
  const header = table[0].map((h) => normalizeBaladyText(h));
  const numberCol = header.findIndex((h) => /رقم (الطلب|المعامله|الرخصه)/.test(h) || h === "request_number");
  const statusCol = header.findIndex((h) => /حال/.test(h) || h === "status");
  if (numberCol < 0 || statusCol < 0) return null;
  const entries = [];
  for (const row of table.slice(1)) {
    const number = normalizeBaladyText(row[numberCol] ?? "")
      .replace(/[^0-9a-z-]/g, "")
      .toUpperCase();
    if (!/^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})$/.test(number)) continue;
    const rawStatus = String(row[statusCol] ?? "").trim() || null;
    entries.push({
      requestNumber: number,
      rawStatus,
      mappedStatus: rawStatus ? (mapBaladyStatusText(rawStatus)?.status ?? null) : null,
    });
  }
  return entries.length ? entries : null;
}

/**
 * Parse pasted/uploaded Balady requests-list content.
 * Returns { entries, conflicts } — entries are { requestNumber, rawStatus,
 * mappedStatus|null }; a number seen with two different statuses is a
 * conflict (kept once, flagged), never silently resolved.
 */
export function parseBaladySessionPaste(input) {
  const text = baladyPasteToText(input);
  if (!text) return { entries: [], conflicts: [] };

  let found = entriesFromDelimitedTable(text);
  if (!found) {
    found = [];
    for (const line of text.split("\n")) {
      const normalizedLine = normalizeBaladyText(line);
      const numbers = normalizedLine.match(REQUEST_NUMBER_RE) ?? [];
      if (!numbers.length) continue;
      const mapped = mapBaladyStatusText(line);
      const rawStatus = rawStatusFromLine(line, mapped);
      // A bare number with no status context (dates, invoices, page
      // chrome) is not a request row: skip it rather than invent a status.
      if (!mapped && !rawStatus) continue;
      if (/رقم الطلب|حالة الطلب/.test(line) && !mapped) continue; // header row
      for (const requestNumber of numbers) {
        found.push({
          requestNumber: requestNumber.toUpperCase(),
          rawStatus,
          mappedStatus: mapped?.status ?? null,
        });
      }
    }
  }

  const byNumber = new Map();
  const conflicts = [];
  for (const entry of found) {
    const existing = byNumber.get(entry.requestNumber);
    if (!existing) {
      byNumber.set(entry.requestNumber, entry);
    } else if (
      existing.mappedStatus !== entry.mappedStatus
      || normalizeBaladyText(existing.rawStatus) !== normalizeBaladyText(entry.rawStatus)
    ) {
      if (!conflicts.some((c) => c.requestNumber === entry.requestNumber)) {
        conflicts.push({
          requestNumber: entry.requestNumber,
          statuses: [existing.rawStatus, entry.rawStatus],
        });
      }
    }
  }
  return { entries: [...byNumber.values()], conflicts };
}

/**
 * Match parsed Balady entries against the acting organization's own
 * transactions (Balady authority only) by request number. Pure: mutates
 * nothing, saves nothing. Kinds: changed | unchanged | unknown_status |
 * unmatched | conflict. Unknown statuses are surfaced, never guessed.
 */
export function buildBaladySyncReview(parsed, transactions, organizationId) {
  const own = onlyOwnOrganization(transactions ?? [], organizationId)
    .filter((t) => t.authority === "balady");
  const byNumber = new Map();
  for (const transaction of own) {
    const key = normalizeBaladyText(transaction.request_number).replace(/[^0-9a-z-]/g, "");
    const list = byNumber.get(key) ?? [];
    list.push(transaction);
    byNumber.set(key, list);
  }
  const conflictNumbers = new Set((parsed?.conflicts ?? []).map((c) => c.requestNumber));

  return (parsed?.entries ?? []).map((entry) => {
    const matches = byNumber.get(
      normalizeBaladyText(entry.requestNumber).replace(/[^0-9a-z-]/g, ""),
    ) ?? [];
    const base = {
      id: entry.requestNumber,
      requestNumber: entry.requestNumber,
      rawStatus: entry.rawStatus ?? null,
      mappedStatus: entry.mappedStatus ?? null,
      transactionId: matches.length === 1 ? matches[0].id : null,
      currentStatus: matches.length === 1 ? matches[0].status : null,
      ownerName: matches.length === 1 ? (matches[0].owner_name ?? null) : null,
    };
    if (conflictNumbers.has(entry.requestNumber) || matches.length > 1) {
      return { ...base, kind: "conflict" };
    }
    if (matches.length === 0) return { ...base, kind: "unmatched" };
    if (!entry.mappedStatus) return { ...base, kind: "unknown_status" };
    if (entry.mappedStatus === matches[0].status) return { ...base, kind: "unchanged" };
    return { ...base, kind: "changed" };
  });
}

/**
 * Apply ONLY human-confirmed changes. `decisions` maps review item id to
 * "confirm" | "reject"; undecided/rejected/non-changed items never reach
 * the saver. This is the single gate between review and persistence.
 */
export async function applyConfirmedBaladyChanges(review, decisions, saveChange) {
  const saved = [];
  const skipped = [];
  const failures = [];
  for (const item of review ?? []) {
    if (item.kind !== "changed" || decisions?.[item.id] !== "confirm") {
      skipped.push(item.id);
      continue;
    }
    try {
      await saveChange(item);
      saved.push(item.id);
    } catch (error) {
      failures.push({
        id: item.id,
        requestNumber: item.requestNumber,
        message: error instanceof Error ? error.message : "تعذر الحفظ",
      });
    }
  }
  return { saved, skipped, failures };
}
