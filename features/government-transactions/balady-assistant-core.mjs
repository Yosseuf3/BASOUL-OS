// Balady browser assistant — one-click, owner-present extraction.
//
// The owner installs the bookmarklet ONCE from a DESKTOP browser —
// phones have no bookmarks bar to drag to (the owner's iPhone attempt
// proved drag-only install is a dead end there), so the UI detects
// mobile/touch and shows computer-install guidance + the paste bridge
// instead of a drag button that cannot work. Desktop install is
// copy-the-code + manual bookmark edit (Ctrl+D, edit URL, paste),
// with drag as a secondary shortcut.
// signs in to Balady themselves (Nafath/OTP/CAPTCHA stay in Balady and
// are never read, asked for, or bypassed), opens the requests list, and
// clicks the bookmark. Only then — never in the background, never on a
// schedule — the extractor reads the visible list rows (request number +
// raw status text only) and opens BASOUL OS with that payload in the URL
// fragment. The fragment is not sent to any server; OS clears it from the
// address bar immediately and feeds the rows to the SAME parser, matcher
// and human "what changed" review as the paste bridge (#253). Nothing is
// saved before the human confirms each changed item, and unknown
// statuses are surfaced, never guessed.
//
// Honest limits: the owner's first real try (2026-12-30, Balady
// Business unified inbox) showed request CARDS (div) with a status
// badge, which the old row-only extractor read as zero. Extraction is
// therefore structural, not dictionary-bound: a confident card (one
// request number + a short badge/status line) is extracted with its
// RAW status whatever its wording; OS maps known wordings and shows
// unknown ones in review, never guessed. This card logic itself is
// not yet re-tried on the real page. Only visible rows are read —
// paginated lists need one click per page.

/** Where the bookmarklet sends rows when installed from production OS. */
export const BALADY_ASSISTANT_OS_ORIGIN = "https://os.basoul.net";

/** URL-fragment prefix carrying the extracted rows into OS. */
export const BALADY_ASSISTANT_HASH_PREFIX = "#balady-assistant=";

export const BALADY_ASSISTANT_MAX_ROWS = 500;

/**
 * Extract { requestNumber, rawStatus } rows from a Balady requests-list
 * document. SELF-CONTAINED on purpose: the bookmarklet embeds this exact
 * function source, so it must not reference anything outside itself.
 * Reads only row text — no form fields, no credentials, no storage.
 */
export function collectBaladyAssistantRows(doc) {
  var STATUS_KEYWORDS = [
    "حالة", "معادة", "مرتجعة", "أعيدت", "بانتظار", "قيد", "لدى", "عند الأمانة",
    "مرسلة", "محالة", "مكتملة", "منجزة", "صادرة", "معتمدة", "معتمد", "مرفوض",
    "ملغي", "جديد", "دراسة", "اعتماد", "سداد", "إصدار", "داخل المكتب",
    "تحت المعالجة", "قيد المعالجة", "منتهي", "إرسال", "المكتب الهندسي", "إجراء",
  ];
  var NUMBER_LABEL = /رقم\s*(الطلب|المعاملة|الرخصة)/;
  var NOT_A_REQUEST = /تاريخ|مهلة|انتهاء|جوال|هاتف|هوية|سجل|فاتورة|مبلغ|رسوم/;
  var STATUS_LABEL = /(?:حالة الطلب|حالة المعاملة|الحالة)\s*[:：]\s*(.+)/;

  function clean(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }
  function westernDigits(value) {
    return clean(value)
      .replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)); });
  }
  function rowCells(row) {
    var cells = Array.from(row.querySelectorAll("td, th"))
      .map(function (cell) { return clean(cell.innerText || cell.textContent); })
      .filter(Boolean);
    if (cells.length >= 2) return cells;
    // Card layout: innerText lines plus leaf-element texts, so a status
    // badge span beside the service title is its own short cell even
    // when innerText merges the title row into one line.
    var lines = String(row.innerText || row.textContent || "")
      .split(/[\r\n\t]+/)
      .map(clean)
      .filter(Boolean);
    var leaves = Array.from(row.querySelectorAll(
      "div, span, p, h1, h2, h3, h4, h5, h6, a, button, label, strong, em, small",
    )).filter(function (el) {
      var kids = el.children ? Array.from(el.children) : [];
      return kids.every(function (kid) { return typeof kid === "string"; });
    }).map(function (el) { return clean(el.innerText || el.textContent); })
      .filter(Boolean)
      .slice(0, 40);
    var seenCell = {};
    return lines.concat(leaves).filter(function (cell) {
      if (seenCell[cell]) return false;
      seenCell[cell] = true;
      return true;
    });
  }
  function pickNumber(cells) {
    var best = null;
    var distinct = {};
    cells.forEach(function (cell) {
      if (NOT_A_REQUEST.test(cell) && !NUMBER_LABEL.test(cell)) return;
      var normalized = westernDigits(cell);
      var matches = normalized.match(/(?<![0-9A-Za-z-])(?:[A-Za-z]{2,4}-\d{4,}|\d{6,15})(?![0-9A-Za-z-])/g) || [];
      matches.forEach(function (rawNumber) {
        var number = rawNumber.toUpperCase();
        var labelled = NUMBER_LABEL.test(cell);
        // Unlabelled short numbers are usually dates/codes, not requests.
        if (!labelled && number.length < 9) return;
        if (/^(19|20)\d{6}$/.test(number)) return; // YYYYMMDD date
        if (!labelled && /^05\d{8}$/.test(number)) return; // mobile, not a request
        var score = (labelled ? 100 : 0)
          + (number.indexOf("-") !== -1 || number.length === 11 ? 30
            : number.length === 10 || number.length === 12 ? 20 : 10)
          + (normalized.toUpperCase() === number ? 10 : 0);
        distinct[number] = true;
        if (!best || score > best.score) best = { number: number, cell: cell, score: score };
      });
    });
    if (best) best.distinct = Object.keys(distinct).length;
    return best;
  }
  function pickStatus(cells, numberCell) {
    for (var i = 0; i < cells.length; i += 1) {
      var labelled = cells[i].match(STATUS_LABEL);
      if (labelled && clean(labelled[1])) return clean(labelled[1]).slice(0, 80);
    }
    var candidates = cells.filter(function (cell) {
      return cell !== numberCell
        && /[\u0600-\u06FF]/.test(cell)
        && cell.length <= 80
        && !NUMBER_LABEL.test(cell)
        && !/^(رقم الطلب|حالة الطلب|الطلبات|طلباتي)$/.test(cell);
    });
    var keyworded = candidates
      .map(function (cell) {
        return {
          cell: cell,
          hits: STATUS_KEYWORDS.filter(function (word) { return cell.indexOf(word) !== -1; }).length,
        };
      })
      .filter(function (entry) { return entry.hits > 0; })
      .sort(function (a, b) { return b.hits - a.hits || a.cell.length - b.cell.length; });
    if (keyworded.length) return keyworded[0].cell;
    // A bare two-cell row (number + one Arabic cell) can only be a status;
    // anything richer without a status-like cell is left alone, not guessed.
    if (cells.length === 2 && candidates.length === 1) return candidates[0];
    return null;
  }
  var NON_STATUS = /خدمات|إصدار|ترخيص|رخصة|طلب خدمة|أمانة|شركة|مؤسسة|استشارات|تاريخ|بحث|ترتيب|تصدير|الرئيسية|الطلبات|الموظفون|الدعم|صفحة/;
  // Structural badge fallback: Balady has MANY statuses, so a confident
  // card must not depend on knowing the wording. The badge is the
  // shortest short Arabic line with no digits that is not a known
  // non-status line (service title, company, municipality, date...).
  // Its raw text travels to OS, where unknown wordings are shown in
  // review as unknown_status — extracted, never dropped or guessed.
  function pickBadgeStatus(cells, numberCell) {
    var eligible = cells.filter(function (cell) {
      return cell !== numberCell
        && /[\u0600-\u06FF]/.test(cell)
        && !/\d/.test(westernDigits(cell))
        && cell.length >= 2 && cell.length <= 45
        && cell.split(" ").length <= 7
        && !NUMBER_LABEL.test(cell)
        && !NON_STATUS.test(cell);
    }).sort(function (a, b) { return a.length - b.length; });
    return eligible.length ? eligible[0] : null;
  }

  var rows = [];
  var seen = {};
  var firstLengthByNumber = {};
  // Rows AND cards: Balady Business lists requests as div cards.
  // Smallest text first so the card itself wins over its ancestors;
  // an ancestor holding several request numbers, or far more text
  // than the card already read for that number, is never a card.
  var candidates = Array.from(
    doc.querySelectorAll("tr, li, [role='row'], article, div, section"),
  ).map(function (el, index) {
    return { el: el, index: index, text: clean(el.innerText || el.textContent) };
  }).filter(function (entry) {
    return entry.text.length >= 10 && entry.text.length <= 800 && /[\d\u0660-\u0669\u06F0-\u06F9]/.test(entry.text);
  }).sort(function (a, b) { return a.text.length - b.text.length; });
  for (var r = 0; r < candidates.length && rows.length < 500; r += 1) {
    var cells = rowCells(candidates[r].el);
    if (cells.length < 2) continue;
    var picked = pickNumber(cells);
    // Exactly one distinct request number: a wrapper holding several
    // cards (or the whole page) is never itself a card.
    if (!picked || picked.distinct !== 1) continue;
    var firstLength = firstLengthByNumber[picked.number];
    if (firstLength && candidates[r].text.length > firstLength * 2 + 40) continue;
    var status = pickStatus(cells, picked.cell);
    if (!status && candidates[r].el.tagName !== "TR") {
      status = pickBadgeStatus(cells, picked.cell);
    }
    if (!status) continue;
    var key = picked.number + "\t" + status;
    if (seen[key]) continue; // nested row/card duplicates collapse
    seen[key] = true;
    if (!firstLength) firstLengthByNumber[picked.number] = candidates[r].text.length;
    // Same number with a DIFFERENT status is kept twice on purpose:
    // the OS review flags it as a conflict instead of resolving it here.
    rows.push({
      index: candidates[r].index,
      requestNumber: picked.number,
      rawStatus: status,
    });
  }
  // Processing order is smallest-first (card before ancestors); the
  // result keeps document order for a stable review list.
  return rows.sort(function (a, b) { return a.index - b.index; })
    .map(function (row) {
      return { requestNumber: row.requestNumber, rawStatus: row.rawStatus };
    });
}

/** Rows -> the tab-separated text the #253 parser already understands. */
export function baladyAssistantRowsToText(rows) {
  return (rows ?? [])
    .slice(0, BALADY_ASSISTANT_MAX_ROWS)
    .map((row) => `${row.requestNumber}\t${String(row.rawStatus ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, 80)}`)
    .filter((line) => /^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})\t.+/.test(line))
    .join("\n");
}

/** Encode extracted rows as an OS URL fragment (never sent to a server). */
export function encodeBaladyAssistantHash(rows) {
  return BALADY_ASSISTANT_HASH_PREFIX + encodeURIComponent(baladyAssistantRowsToText(rows));
}

/**
 * Decode and strictly validate an assistant fragment. Returns the
 * tab-separated rows text for parseBaladySessionPaste, or null when the
 * fragment is not ours / carries nothing valid. Crafted fragments can at
 * worst propose rows for human review — the same trust level as pasting.
 */
export function decodeBaladyAssistantHash(hash) {
  const value = String(hash ?? "");
  if (!value.startsWith(BALADY_ASSISTANT_HASH_PREFIX)) return null;
  let text;
  try {
    text = decodeURIComponent(value.slice(BALADY_ASSISTANT_HASH_PREFIX.length));
  } catch {
    return null;
  }
  if (text.length > 20000) return null;
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})\t[^\t]{1,80}$/.test(line))
    .slice(0, BALADY_ASSISTANT_MAX_ROWS);
  return lines.length ? lines.join("\n") : null;
}

function safeOsOrigin(origin) {
  try {
    const url = new URL(String(origin ?? ""));
    if (url.origin === BALADY_ASSISTANT_OS_ORIGIN || url.hostname === "localhost") return url.origin;
  } catch {
    // fall through to production
  }
  return BALADY_ASSISTANT_OS_ORIGIN;
}

/**
 * Build the installable bookmarklet. It refuses to run outside
 * balady.gov.sa, reads only the visible list on the owner's explicit
 * click, and opens OS (and nowhere else) with the rows in the fragment.
 * No fetch, no storage, no timers, no credential access.
 */
export function buildBaladyAssistantBookmarklet(origin) {
  const osOrigin = safeOsOrigin(origin);
  const code = [
    "(()=>{",
    "var h=location.hostname;",
    "if(!(h==='balady.gov.sa'||h.endsWith('.balady.gov.sa'))){",
    "alert('مساعد بلدي يعمل فقط داخل صفحة بلدي بعد تسجيل دخولك بنفسك.');return;}",
    `var collect=${collectBaladyAssistantRows.toString()};`,
    "var rows=collect(document);",
    "if(!rows.length){",
    "alert('لم أجد طلبات بحالات في هذه الصفحة. تأكد أنك في قائمة «طلباتي» وأن الطلبات ظاهرة، ثم اضغط المساعد مرة أخرى.');return;}",
    "var text=rows.map(function(r){return r.requestNumber+'\\t'+r.rawStatus;}).join('\\n');",
    `window.open(${JSON.stringify(osOrigin)}+'/'+${JSON.stringify(BALADY_ASSISTANT_HASH_PREFIX)}+encodeURIComponent(text),'_blank');`,
    "})();",
  ].join("");
  // Collapse whitespace runs: the embedded extractor source is heavily
  // indented, and a shorter bookmarklet (~7.7k vs ~9.6k chars) pastes
  // into Chrome's bookmark URL field more reliably. String literals in
  // the extractor contain only single spaces, so this is lossless for
  // behaviour (covered by the bookmarklet execution tests).
  // Line comments must go first: collapsing newlines would let a
  // "// ..." comment swallow the rest of the bookmarklet. The pattern
  // requires whitespace/start before "//" so "https://os.basoul.net"
  // inside the code is untouched.
  const compact = code.replace(/(^|\s)\/\/[^\n]*/gm, "$1").replace(/\s+/g, " ");
  return "javascript:" + encodeURIComponent(compact);
}

/**
 * Which install guidance to show. "mobile" = phone/tablet where there
 * is no bookmarks bar and drag-to-install is impossible (iPhone
 * Safari/Chrome, Android Chrome); the UI must not offer a drag button
 * there. Pure and injectable so it is unit-testable without a browser.
 * A touch laptop (fine primary pointer, desktop UA) stays "desktop":
 * it has a bookmarks bar and Ctrl+D.
 */
export function detectBaladyAssistantInstallSurface({ userAgent, maxTouchPoints, coarsePointer, viewportWidth } = {}) {
  const ua = String(userAgent ?? "");
  if (/iPhone|iPod|Android.*Mobile|Mobile.*Android|Windows Phone/i.test(ua)) return "mobile";
  if (/iPad|Android/i.test(ua)) return "mobile";
  // iPadOS Safari reports a Macintosh UA; touch points give it away.
  if (/Macintosh/i.test(ua) && Number(maxTouchPoints ?? 0) > 1) return "mobile";
  if (coarsePointer && Number(viewportWidth ?? 9999) <= 820) return "mobile";
  return "desktop";
}
