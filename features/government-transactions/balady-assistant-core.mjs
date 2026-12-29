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
// Honest limits: this has NOT been tried on a real Balady page. The real
// DOM may differ, so extraction is heuristic (table rows / list items /
// cards with a labelled or long request number beside a status-like
// cell) and reads only the rows visible on the current page — paginated
// lists need one click per page. The paste bridge stays as the fallback.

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
    "تحت المعالجة", "قيد المعالجة",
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
    return String(row.innerText || row.textContent || "")
      .split(/\r?\n/)
      .map(clean)
      .filter(Boolean);
  }
  function pickNumber(cells) {
    var best = null;
    cells.forEach(function (cell) {
      if (NOT_A_REQUEST.test(cell) && !NUMBER_LABEL.test(cell)) return;
      var normalized = westernDigits(cell);
      var matches = normalized.match(/(?<!\d)\d{6,15}(?!\d)/g) || [];
      matches.forEach(function (number) {
        var labelled = NUMBER_LABEL.test(cell);
        // Unlabelled short numbers are usually dates/codes, not requests.
        if (!labelled && number.length < 9) return;
        if (/^(19|20)\d{6}$/.test(number)) return; // YYYYMMDD date
        var score = (labelled ? 100 : 0)
          + (number.length === 11 ? 30 : number.length === 10 || number.length === 12 ? 20 : 10)
          + (normalized === number ? 10 : 0);
        if (!best || score > best.score) best = { number: number, cell: cell, score: score };
      });
    });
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

  var rows = [];
  var seen = {};
  var candidates = Array.from(doc.querySelectorAll("tr, li, [role='row'], article"));
  for (var r = 0; r < candidates.length && rows.length < 500; r += 1) {
    var cells = rowCells(candidates[r]);
    if (cells.length < 2) continue;
    var picked = pickNumber(cells);
    if (!picked) continue;
    var status = pickStatus(cells, picked.cell);
    if (!status) continue;
    var key = picked.number + "\t" + status;
    if (seen[key]) continue; // nested row/card duplicates collapse
    seen[key] = true;
    // Same number with a DIFFERENT status is kept twice on purpose:
    // the OS review flags it as a conflict instead of resolving it here.
    rows.push({ requestNumber: picked.number, rawStatus: status });
  }
  return rows;
}

/** Rows -> the tab-separated text the #253 parser already understands. */
export function baladyAssistantRowsToText(rows) {
  return (rows ?? [])
    .slice(0, BALADY_ASSISTANT_MAX_ROWS)
    .map((row) => `${row.requestNumber}\t${String(row.rawStatus ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, 80)}`)
    .filter((line) => /^\d{6,15}\t.+/.test(line))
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
    .filter((line) => /^\d{6,15}\t[^\t]{1,80}$/.test(line))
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
