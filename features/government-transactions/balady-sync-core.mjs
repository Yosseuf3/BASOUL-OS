// Balady session sync — pure parsing / matching / review logic.
//
// Owner-present session bridge only. The web app cannot read the owner's
// Balady tab directly (Same-Origin Policy), so the owner opens Balady in
// their own browser session, signs in themselves (Nafath/OTP stay there),
// and pastes the requests-list content (text/HTML) or uploads an exported
// file here. Nothing in this module stores or asks for Balady credentials,
// bypasses Nafath/OTP/CAPTCHA, fetches Balady, or runs on a schedule.
// Parsing and matching NEVER save: a human confirms or rejects every
// item first, and only confirmed items reach the saver callback.
// Owner decisions 2026-12-30: «تسجل بالحالتين ولا تتجاهل» (two Balady
// statuses for one number are shown and recorded both, never rejected
// as a conflict) and full card fields (service, beneficiary, city,
// request date, last movement) travel into the review; a confirmed
// item not yet in our transactions is CREATED (reversing the earlier
// «غير الموجودة لا تُنشأ»), an existing one is updated field by field.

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

/** «لا يوجد إجراءات» is Balady's actions column, never a status. */
export function isBaladyNonStatusText(text) {
  const normalized = normalizeBaladyText(text);
  return /^لا (يوجد|توجد) (اي )?(اجراءات|اجراء)$/.test(normalized)
    || /^(الاجراءات|اجراءات)$/.test(normalized);
}

/** Derive our transaction type from Balady's raw service wording. */
export function deriveTransactionTypeFromService(serviceName) {
  const text = normalizeBaladyText(serviceName);
  if (!text) return "other";
  if (/اشراف/.test(text)) return "supervision";
  if (/تجزئه|دمج/.test(text)) return "subdivision";
  if (/تاهيل|تصنيف/.test(text)) return "qualification";
  if (/قرار مساحي|مساحي/.test(text)) return "survey_decision";
  if (/انشائي|هيكل/.test(text)) return "structural_license";
  if (/رخصه بناء|ترخيص بناء|اصدار ترخيص|تجديد ترخيص|سكن جماعي|شهاده اشغال|رخصه/.test(text)) {
    return "building_license";
  }
  return "other";
}

/** Parse Balady dates (ISO, d/m/Y, export «29/12/2026 2:37:18 م»). */
export function parseBaladyDate(value) {
  const text = normalizeBaladyText(value).replace(/[‎‏]/g, "");
  let m = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) {
    let [, d, mo, y] = m;
    if (Number(mo) > 12 && Number(d) <= 12) [d, mo] = [mo, d];
    return `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}`;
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
  const serviceCol = header.findIndex((h) => /خدم/.test(h) || h === "service");
  const cityCol = header.findIndex((h) => /مدين|امانه/.test(h) || h === "city");
  const beneficiaryCol = header.findIndex((h) => /مستفيد|عميل|مالك/.test(h) || h === "beneficiary");
  const dateCol = header.findIndex((h) => /تاريخ/.test(h) || h === "date");
  if (numberCol < 0 || statusCol < 0) return null;
  const entries = [];
  for (const row of table.slice(1)) {
    const number = normalizeBaladyText(row[numberCol] ?? "")
      .replace(/[^0-9a-z-]/g, "")
      .toUpperCase();
    if (!/^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})$/.test(number)) continue;
    const rawStatus = String(row[statusCol] ?? "").trim() || null;
    if (rawStatus && isBaladyNonStatusText(rawStatus)) continue;
    const cell = (col) => (col >= 0 ? String(row[col] ?? "").trim() || null : null);
    entries.push({
      requestNumber: number,
      rawStatus,
      mappedStatus: rawStatus ? (mapBaladyStatusText(rawStatus)?.status ?? null) : null,
      serviceName: cell(serviceCol),
      beneficiaryName: cell(beneficiaryCol),
      city: cell(cityCol),
      requestDate: parseBaladyDate(cell(dateCol)),
      lastMovementText: rawStatus,
      lastMovementDate: null,
    });
  }
  return entries.length ? entries : null;
}

/**
 * Parse pasted/uploaded Balady requests-list content.
 * Returns { entries, conflicts } — entries carry the card fields and
 * `statuses` (every distinct Balady status read for the number, in
 * order); `conflicts` lists dual-status numbers for compatibility.
 */
export function parseBaladySessionPaste(input) {
  const text = baladyPasteToText(input);
  if (!text) return { entries: [], conflicts: [] };

  let found = entriesFromDelimitedTable(text);
  if (!found) {
    found = [];
    for (const line of text.split("\n")) {
      const tsv = line.split("\t").map((c) => c.trim());
      if (tsv.length >= 2 && /^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})$/i.test(tsv[0])) {
        const rawStatus = tsv[1] || null;
        if (!rawStatus || isBaladyNonStatusText(rawStatus)) continue;
        found.push({
          requestNumber: tsv[0].toUpperCase(),
          rawStatus,
          mappedStatus: mapBaladyStatusText(rawStatus)?.status ?? null,
          serviceName: tsv[2] || null,
          beneficiaryName: tsv[3] || null,
          city: tsv[4] || null,
          requestDate: parseBaladyDate(tsv[5]),
          lastMovementText: tsv[6] || rawStatus,
          lastMovementDate: parseBaladyDate(tsv[7]),
        });
        continue;
      }
      const normalizedLine = normalizeBaladyText(line);
      const numbers = normalizedLine.match(REQUEST_NUMBER_RE) ?? [];
      if (!numbers.length) continue;
      const mapped = mapBaladyStatusText(line);
      const rawStatus = rawStatusFromLine(line, mapped);
      // A bare number with no status context (dates, invoices, page
      // chrome) is not a request row: skip it rather than invent a status.
      if (!mapped && !rawStatus) continue;
      if (rawStatus && isBaladyNonStatusText(rawStatus)) continue;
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

  // Merge duplicate rows for one number (successive page reads, card +
  // sub-element, export repeats): non-status rows never reach here;
  // identical statuses collapse; DIFFERENT statuses are kept together
  // in `statuses` in read order — «تسجل بالحالتين ولا تتجاهل». The
  // last known mapped status is the current one; field values take
  // the last non-empty read.
  const byNumber = new Map();
  for (const entry of found) {
    if (entry.rawStatus && isBaladyNonStatusText(entry.rawStatus)) continue;
    const existing = byNumber.get(entry.requestNumber);
    if (!existing) {
      byNumber.set(entry.requestNumber, {
        ...entry,
        statuses: entry.rawStatus
          ? [{ rawStatus: entry.rawStatus, mappedStatus: entry.mappedStatus ?? null }]
          : [],
      });
      continue;
    }
    for (const field of ["serviceName", "beneficiaryName", "city",
      "requestDate", "lastMovementText", "lastMovementDate"]) {
      if (entry[field]) existing[field] = entry[field];
    }
    if (entry.rawStatus
      && !existing.statuses.some(
        (st) => normalizeBaladyText(st.rawStatus) === normalizeBaladyText(entry.rawStatus),
      )) {
      existing.statuses.push({
        rawStatus: entry.rawStatus,
        mappedStatus: entry.mappedStatus ?? null,
      });
    }
  }
  const entries = [...byNumber.values()].map((entry) => {
    const lastKnown = [...entry.statuses].reverse().find((st) => st.mappedStatus);
    return {
      ...entry,
      rawStatus: entry.statuses.length
        ? entry.statuses[entry.statuses.length - 1].rawStatus
        : entry.rawStatus ?? null,
      mappedStatus: lastKnown?.mappedStatus ?? null,
    };
  });
  // `conflicts` kept for shape compatibility: it now lists dual-status
  // numbers (recorded both), not rejections.
  const conflicts = entries
    .filter((entry) => entry.statuses.length > 1)
    .map((entry) => ({
      requestNumber: entry.requestNumber,
      statuses: entry.statuses.map((st) => st.rawStatus),
    }));
  return { entries, conflicts };
}

/**
 * Match parsed Balady entries against the acting organization's own
 * transactions (Balady authority only) by request number. Pure: mutates
 * nothing, saves nothing. Kinds: changed | unchanged | dual_status |
 * new_transaction | unknown_status | duplicate_ours. Two Balady
 * statuses for one number are shown and recorded BOTH (owner:
 * «تسجل بالحالتين ولا تتجاهل»); a number duplicated in OUR data is a
 * distinct kind needing the owner's resolution, never conflated.
 * Unknown statuses are surfaced, never guessed. Every captured card
 * field rides along, with fieldChanges marking new vs modified.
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

  return (parsed?.entries ?? []).map((entry) => {
    const matches = byNumber.get(
      normalizeBaladyText(entry.requestNumber).replace(/[^0-9a-z-]/g, ""),
    ) ?? [];
    const match = matches.length === 1 ? matches[0] : null;
    const statuses = entry.statuses?.length
      ? entry.statuses
      : entry.rawStatus
        ? [{ rawStatus: entry.rawStatus, mappedStatus: entry.mappedStatus ?? null }]
        : [];
    const derivedType = deriveTransactionTypeFromService(entry.serviceName);
    const fields = {
      serviceName: entry.serviceName ?? null,
      beneficiaryName: entry.beneficiaryName ?? null,
      city: entry.city ?? null,
      requestDate: entry.requestDate ?? null,
      lastMovementText: entry.lastMovementText ?? entry.rawStatus ?? null,
      lastMovementDate: entry.lastMovementDate ?? null,
      derivedType,
    };
    const fieldChanges = [];
    const compare = (field, label, before, after) => {
      if (!after) return;
      if ((before ?? null) === after) return;
      fieldChanges.push({ field, label, before: before ?? null, after, isNew: !before });
    };
    compare("serviceName", "نوع/خدمة المعاملة", match?.service_name, fields.serviceName);
    compare("beneficiaryName", "اسم العميل/المستفيد", match?.owner_name, fields.beneficiaryName);
    compare("city", "المدينة/الأمانة", match?.city, fields.city);
    compare("requestDate", "تاريخ إنشاء الطلب", match?.received_date, fields.requestDate);
    compare("lastMovementText", "آخر حركة", match?.last_movement_text, fields.lastMovementText);
    compare("lastMovementDate", "تاريخ آخر حركة",
      match?.last_movement_at ? String(match.last_movement_at).slice(0, 10) : null,
      fields.lastMovementDate);
    if (derivedType !== "other" && match && match.type !== derivedType) {
      fieldChanges.push({
        field: "derivedType", label: "النوع عندنا",
        before: match.type, after: derivedType, isNew: false,
      });
    }
    const base = {
      id: entry.requestNumber,
      requestNumber: entry.requestNumber,
      rawStatus: entry.rawStatus ?? null,
      mappedStatus: entry.mappedStatus ?? null,
      statuses,
      ...fields,
      fieldChanges,
      transactionId: match?.id ?? null,
      currentStatus: match?.status ?? null,
      ownerName: match?.owner_name ?? fields.beneficiaryName ?? null,
      duplicateCount: matches.length > 1 ? matches.length : 0,
      isNew: matches.length === 0,
    };
    if (matches.length > 1) return { ...base, kind: "duplicate_ours" };
    if (!entry.mappedStatus) return { ...base, kind: "unknown_status" };
    if (statuses.length > 1) return { ...base, kind: "dual_status" };
    if (matches.length === 0) return { ...base, kind: "new_transaction" };
    if (entry.mappedStatus === match.status && fieldChanges.length === 0) {
      return { ...base, kind: "unchanged" };
    }
    return { ...base, kind: "changed" };
  });
}

/** Event-log payload recording BOTH Balady statuses + last movement. */
export function baladySyncEventPayload(item) {
  const statuses = item?.statuses ?? [];
  const parts = statuses.map((st) => `«${st.rawStatus}»`);
  const summary = statuses.length > 1
    ? `حالتا بلدي لنفس الرقم: ${parts.join(" ثم ")} — الأخيرة هي الحالة الحالية`
    : `آخر حركة من بلدي: ${parts[0] ?? `«${item?.rawStatus ?? ""}»`}`
      + (item?.lastMovementDate ? ` بتاريخ ${item.lastMovementDate}` : "");
  return {
    summary: summary.slice(0, 500),
    metadata: {
      source: "balady_sync",
      balady_statuses: statuses.map((st) => ({
        raw_status: st.rawStatus,
        mapped_status: st.mappedStatus ?? null,
      })),
      service_name: item?.serviceName ?? null,
      beneficiary_name: item?.beneficiaryName ?? null,
      city: item?.city ?? null,
      request_date: item?.requestDate ?? null,
      last_movement_text: item?.lastMovementText ?? null,
      last_movement_date: item?.lastMovementDate ?? null,
    },
  };
}

/**
 * Apply ONLY human-confirmed items. `decisions` maps review item id to
 * "confirm" | "reject"; undecided/rejected/unknown/duplicate items
 * never reach the saver. Changed, dual-status and new items save.
 */
export async function applyConfirmedBaladyChanges(review, decisions, saveChange) {
  const saved = [];
  const skipped = [];
  const failures = [];
  for (const item of review ?? []) {
    const confirmable = ["changed", "dual_status", "new_transaction"].includes(item.kind);
    if (!confirmable || decisions?.[item.id] !== "confirm") {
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
