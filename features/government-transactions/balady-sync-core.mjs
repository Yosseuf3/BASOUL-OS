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

/** A service wording («إصدار شهادة…») is a title, never a status.
 * «تم إصدار…» starts with تم and stays a status (0.2.1 real try: the
 * service title was read as a second status beside «منتهى»). */
export function isBaladyServiceLikeText(text) {
  const normalized = normalizeBaladyText(text);
  if (/^اصدار فاتوره/.test(normalized)) return false;
  return /^(اصدار|تجديد|ترخيص|شهاده|دمج|تجزئه|اشراف|تاهيل|نقل ملكيه|طلب خدمه|خدمات)\b/.test(normalized);
}

/**
 * Split a merged card line («<service> طلب خدمة <beneficiary> بلدية
 * <city> <date>») down to the service alone. Cuts at the first field
 * marker (طلب خدمة / company / municipality / date / known
 * beneficiary or city), and rejects anything still carrying another
 * field or implausibly long — empty (declared) beats polluted.
 */
export function cleanBaladyServiceName(value, beneficiary, city) {
  let text = String(value ?? "").replace(/\s+/g, " ").trim()
    .replace(/(?:[A-Za-z]{2,4}-\d{4,}|\d{6,15})/g, " ")
    .replace(/\s+/g, " ").trim();
  if (!text) return null;
  const cuts = [
    /\sطلب خدمة(\s|$)/, /\s(?:شركة|مؤسسة|مجموعة)\s/,
    /\s(?:بلدية|أمانة|امانة)\s/, /\s[·|]\s/,
    /\s\d{4}[-/]\d{1,2}[-/]\d{1,2}/, /\s\d{1,2}[-/]\d{1,2}[-/]\d{4}/,
  ];
  let cutAt = text.length;
  for (const re of cuts) {
    const m = text.match(re);
    if (m && m.index > 0 && m.index < cutAt) cutAt = m.index;
  }
  for (const known of [beneficiary, city]) {
    if (!known) continue;
    const at = text.indexOf(String(known).trim());
    if (at > 0 && at < cutAt) cutAt = at;
  }
  text = text.slice(0, cutAt).trim()
    .replace(/\s+(طلب|خدمة|بلدية|أمانة|امانة|في|من)$/, "")
    .replace(/[·|،,:：-]+$/, "").trim();
  if (text.length < 3 || text.length > 80) return null;
  if (text.split(" ").length > 10) return null;
  if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}/.test(text)) return null;
  if (/(شركة|مؤسسة|مجموعة|بلدية|أمانة|امانة)/.test(text)) return null;
  return text;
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
      serviceName: cleanBaladyServiceName(cell(serviceCol), cell(beneficiaryCol), cell(cityCol)),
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
          serviceName: cleanBaladyServiceName(tsv[2], tsv[3], tsv[4]),
          beneficiaryName: tsv[3] || null,
          city: tsv[4] || null,
          requestDate: parseBaladyDate(tsv[5]),
          // Last movement is the raw status wording; a service title
          // in that column is pollution, not a movement.
          lastMovementText: tsv[6] && !isBaladyServiceLikeText(tsv[6])
            && tsv[6] !== tsv[2] ? tsv[6] : null,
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
    // A service wording arriving as a "status" (0.2.1) is not one:
    // keep the row's fields, drop only the fake status.
    if (entry.rawStatus && isBaladyServiceLikeText(entry.rawStatus)) {
      entry.rawStatus = null;
      entry.mappedStatus = null;
    }
    entry.serviceName = cleanBaladyServiceName(
      entry.serviceName, entry.beneficiaryName, entry.city,
    );
    if (entry.lastMovementText
      && (isBaladyServiceLikeText(entry.lastMovementText)
        || entry.lastMovementText === entry.serviceName)) {
      entry.lastMovementText = null;
    }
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
    // Statuses mapping to the SAME pipeline value are one status, not
    // a dual («منتهى» + «تم الإنجاز»): keep the last wording per
    // value. Unknown wordings stay listed for the record, but only
    // two DIFFERENT mapped values make a true dual_status.
    const byValue = new Map();
    const unknown = [];
    for (const st of entry.statuses) {
      if (st.mappedStatus) byValue.set(st.mappedStatus, st);
      else unknown.push(st);
    }
    const statuses = [...byValue.values(), ...(byValue.size ? [] : unknown)];
    const lastKnown = [...statuses].reverse().find((st) => st.mappedStatus);
    return {
      ...entry,
      statuses,
      rawStatus: lastKnown?.rawStatus
        ?? (statuses.length ? statuses[statuses.length - 1].rawStatus : entry.rawStatus ?? null),
      mappedStatus: lastKnown?.mappedStatus ?? null,
      // Last movement: raw status wording; its date only when read —
      // never filled from the service or the request date.
      lastMovementText: entry.lastMovementText
        ?? lastKnown?.rawStatus ?? entry.rawStatus ?? null,
    };
  });
  // `conflicts` kept for shape compatibility: it now lists dual-status
  // numbers (recorded both), not rejections.
  const conflicts = entries
    .filter((entry) => new Set(
      entry.statuses.map((st) => st.mappedStatus).filter(Boolean),
    ).size > 1)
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
    const cleanService = cleanBaladyServiceName(
      entry.serviceName, entry.beneficiaryName, entry.city,
    );
    const derivedType = deriveTransactionTypeFromService(cleanService);
    const fields = {
      serviceName: cleanService,
      beneficiaryName: entry.beneficiaryName ?? null,
      city: entry.city ?? null,
      requestDate: entry.requestDate ?? null,
      lastMovementText: entry.lastMovementText
        && !isBaladyServiceLikeText(entry.lastMovementText)
        && entry.lastMovementText !== cleanService
        ? entry.lastMovementText
        : entry.rawStatus ?? null,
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
    if (new Set(statuses.map((st) => st.mappedStatus).filter(Boolean)).size > 1) {
      return { ...base, kind: "dual_status" };
    }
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
  const summary = new Set(statuses.map((st) => st.mapped_status ?? st.mappedStatus).filter(Boolean)).size > 1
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

/**
 * Auto-sync classification (owner decision 2026-12-30: «ولا يجب ان
 * يتحقق العمل و يأكد كل عملية يدويا ما الفائدة اذا من اتممة العملية»).
 * A clean changed/new item saves automatically; ONLY exceptions wait
 * for a human decision: unknown status, two truly different mapped
 * statuses, a number duplicated in OUR data, or an essentially
 * polluted/missing field. Nothing is ever auto-deleted, and matching
 * is already organization-scoped in buildBaladySyncReview.
 */
export function classifyBaladySyncItem(item) {
  if (!item) return { action: "exception", reason: "بند غير صالح" };
  if (item.kind === "unchanged") return { action: "unchanged", reason: null };
  if (item.kind === "unknown_status" || !item.mappedStatus) {
    return { action: "exception", reason: "حالة غير معروفة — لا تُخمَّن" };
  }
  if (item.kind === "duplicate_ours") {
    return { action: "exception", reason: "رقم مكرر عندنا — يحتاج حسماً" };
  }
  if (item.kind === "dual_status") {
    return { action: "exception", reason: "حالتان مختلفتان حقيقيتان — تُسجلان بقرارك" };
  }
  const polluted = (value, markers) => Boolean(value)
    && (String(value).length > 120 || markers.test(String(value)));
  if (polluted(item.serviceName, /\d{4}[-/]\d{1,2}[-/]\d{1,2}|شركة|مؤسسة|بلدية|أمانة/)
    || polluted(item.beneficiaryName, /\d{4}[-/]\d{1,2}[-/]\d{1,2}|طلب خدمة|بلدية|أمانة/)
    || polluted(item.city, /\d{4}[-/]\d{1,2}[-/]\d{1,2}/)) {
    return { action: "exception", reason: "حقل ملوث يحتاج مراجعة" };
  }
  if (item.kind === "new_transaction" && !item.beneficiaryName && !item.serviceName) {
    return { action: "exception", reason: "بيانات ناقصة جوهرياً: لا عميل ولا خدمة" };
  }
  if (item.kind === "changed" || item.kind === "new_transaction") {
    return { action: "auto", reason: null };
  }
  return { action: "exception", reason: "يحتاج قراراً" };
}

/** Split a review into auto-save, unchanged and exception items. */
export function planBaladyAutoSync(review) {
  const auto = [];
  const unchanged = [];
  const exceptions = [];
  for (const item of review ?? []) {
    const { action, reason } = classifyBaladySyncItem(item);
    if (action === "auto") auto.push(item);
    else if (action === "unchanged") unchanged.push(item);
    else exceptions.push({ ...item, exceptionReason: reason });
  }
  return {
    auto,
    unchanged,
    exceptions,
    summary: {
      created: auto.filter((i) => i.kind === "new_transaction").length,
      updated: auto.filter((i) => i.kind === "changed").length,
      unchanged: unchanged.length,
      exceptions: exceptions.length,
    },
  };
}

/**
 * Run auto-sync: save every clean item through `saveChange` (which
 * returns an undo record { transactionId, created, before } or
 * undefined), never touch exceptions/unchanged, never delete.
 * Returns the result summary the UI shows after saving.
 */
export async function applyBaladyAutoSync(review, saveChange) {
  const plan = planBaladyAutoSync(review);
  const saved = [];
  const failures = [];
  for (const item of plan.auto) {
    try {
      const record = await saveChange(item);
      saved.push({
        id: item.id,
        requestNumber: item.requestNumber,
        kind: item.kind,
        transactionId: record?.transactionId ?? item.transactionId ?? null,
        created: record?.created ?? item.kind === "new_transaction",
        before: record?.before ?? null,
      });
    } catch (error) {
      failures.push({
        id: item.id,
        requestNumber: item.requestNumber,
        message: error instanceof Error ? error.message : "تعذر الحفظ",
      });
    }
  }
  return {
    saved,
    failures,
    exceptions: plan.exceptions,
    summary: {
      created: saved.filter((s) => s.created).length,
      updated: saved.filter((s) => !s.created).length,
      unchanged: plan.unchanged.length,
      exceptions: plan.exceptions.length + failures.length,
    },
  };
}

/**
 * Undo plan for the last auto-sync batch, newest first: created items
 * are deleted (only those this batch created), updated items restore
 * their before-snapshot. Items without a snapshot cannot be undone
 * and are reported, never guessed.
 */
export function planBaladySyncUndo(saved) {
  const actions = [];
  const unrecoverable = [];
  for (const record of [...(saved ?? [])].reverse()) {
    if (!record?.transactionId) {
      unrecoverable.push(record?.requestNumber ?? record?.id ?? null);
    } else if (record.created) {
      actions.push({ type: "delete_created", ...record });
    } else if (record.before) {
      actions.push({ type: "restore", ...record });
    } else {
      unrecoverable.push(record.requestNumber ?? record.id);
    }
  }
  return { actions, unrecoverable };
}
