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

export function collectBaladyRowsFromPage() {
  var collect = function collectBaladyAssistantRows(doc) {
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
};
  return collect(document);
}

export function baladyAssistantRowsToText(rows) {
  return (rows ?? [])
    .slice(0, BALADY_ASSISTANT_MAX_ROWS)
    .map((row) => `${row.requestNumber}\t${String(row.rawStatus ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, 80)}`)
    .filter((line) => /^\d{6,15}\t.+/.test(line))
    .join("\n");
}

export function encodeBaladyAssistantHash(rows) {
  return BALADY_ASSISTANT_HASH_PREFIX + encodeURIComponent(baladyAssistantRowsToText(rows));
}
