// Generated from features/government-transactions/balady-extension-core.mjs
// Do not edit by hand — the shared extractor lives in balady-assistant-core.mjs.

export const BALADY_ASSISTANT_OS_ORIGIN = "https://os.basoul.net";
export const BALADY_ASSISTANT_HASH_PREFIX = "#balady-assistant=";
export const BALADY_ASSISTANT_MAX_ROWS = 500;

export function isBaladyHostname(hostname) {
  var host = String(hostname == null ? "" : hostname).toLowerCase();
  return host === "balady.gov.sa" || host.endsWith(".balady.gov.sa");
}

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

export function collectBaladyRowsFromPage() {
  var collect = function collectBaladyAssistantRows(doc) {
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
};
  return collect(document);
}

export function baladyAssistantRowsToText(rows) {
  return (rows ?? [])
    .slice(0, BALADY_ASSISTANT_MAX_ROWS)
    .map((row) => `${row.requestNumber}\t${String(row.rawStatus ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, 80)}`)
    .filter((line) => /^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})\t.+/.test(line))
    .join("\n");
}

export function encodeBaladyAssistantHash(rows) {
  return BALADY_ASSISTANT_HASH_PREFIX + encodeURIComponent(baladyAssistantRowsToText(rows));
}
