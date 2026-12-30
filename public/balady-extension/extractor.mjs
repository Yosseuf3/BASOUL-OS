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
    "ملغي", "جديد", "دراسة", "اعتماد", "سداد", "داخل المكتب",
    "تحت المعالجة", "قيد المعالجة", "منتهي", "منتهى", "إرسال", "المكتب الهندسي",
  ];
  var NUMBER_LABEL = /رقم\s*(الطلب|المعاملة|الرخصة)/;
  var NOT_A_REQUEST = /تاريخ|مهلة|انتهاء|جوال|هاتف|هوية|سجل|فاتورة|مبلغ|رسوم/;
  var STATUS_LABEL = /(?:حالة الطلب|حالة المعاملة|الحالة)\s*[:：]\s*(.+)/;
  // «لا يوجد إجراءات» is the actions column, never a status (owner's
  // second real try, 0.2.0). Its close forms are excluded too.
  var NOT_A_STATUS = /^لا\s+(يوجد|توجد)\s+(أي\s+)?(إجراءات|اجراءات|إجراء|اجراء)\.?$|^(الإجراءات|الاجراءات|إجراءات)$/;
  function isNotStatus(cell) {
    var text = clean(cell).replace(/[\u064B-\u0652\u0640]/g, "");
    return NOT_A_STATUS.test(text)
      || /لا\s+(يوجد|توجد)\s+(أي\s+)?(إجراءات|اجراءات|إجراء|اجراء)/.test(text);
  }

  // A service wording («إصدار شهادة…», «تجديد ترخيص…») is the card's
  // service title, never a status — 0.2.1 read it as a second status
  // beside the badge. «تم إصدار…» starts with تم and stays a status.
  var SERVICE_LIKE = /^(إصدار|اصدار|تجديد|ترخيص|شهادة|دمج|تجزئة|إشراف|اشراف|تأهيل|تاهيل|نقل ملكية|طلب خدمة|خدمات)\b/;
  function isServiceLike(cell) {
    var text = clean(cell);
    if (/^إصدار فاتورة/.test(text)) return false;
    return SERVICE_LIKE.test(text);
  }
  // Split a merged card line («<service> طلب خدمة <beneficiary>
  // بلدية <city> <date>») down to the service alone: cut at the first
  // field marker, strip numbers/dates, and reject anything still
  // carrying another field or implausibly long — empty beats polluted.
  function cleanServiceName(value, beneficiary, city) {
    var text = clean(value)
      .replace(/(?:[A-Za-z]{2,4}-\d{4,}|\d{6,15})/g, " ")
      .replace(/\s+/g, " ").trim();
    var cuts = [
      /\sطلب خدمة(\s|$)/, /\s(?:شركة|مؤسسة|مجموعة)\s/,
      /\s(?:بلدية|أمانة|امانة)\s/, /\s[·|]\s/,
      /\s\d{4}[-/]\d{1,2}[-/]\d{1,2}/, /\s\d{1,2}[-/]\d{1,2}[-/]\d{4}/,
    ];
    var cutAt = text.length;
    cuts.forEach(function (re) {
      var m = text.match(re);
      if (m && m.index > 0 && m.index < cutAt) cutAt = m.index;
    });
    [beneficiary, city].forEach(function (known) {
      if (!known) return;
      var at = text.indexOf(clean(known));
      if (at > 0 && at < cutAt) cutAt = at;
    });
    text = clean(text.slice(0, cutAt))
      .replace(/\s+(طلب|خدمة|بلدية|أمانة|امانة|في|من)$/, "")
      .replace(/[·|،,:：-]+$/, "").trim();
    if (text.length < 3 || text.length > 80) return null;
    if (text.split(" ").length > 10) return null;
    if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}/.test(westernDigits(text))) return null;
    if (/(شركة|مؤسسة|مجموعة|بلدية|أمانة|امانة)/.test(text)) return null;
    return text;
  }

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
      if (labelled && clean(labelled[1]) && !isNotStatus(labelled[1]) && !isServiceLike(labelled[1])) {
        return clean(labelled[1]).slice(0, 80);
      }
    }
    var candidates = cells.filter(function (cell) {
      return cell !== numberCell
        && /[\u0600-\u06FF]/.test(cell)
        && cell.length <= 80
        && !NUMBER_LABEL.test(cell)
        && !isNotStatus(cell)
        && !isServiceLike(cell)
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
        && !isNotStatus(cell)
        && !NON_STATUS.test(cell);
    }).sort(function (a, b) { return a.length - b.length; });
    return eligible.length ? eligible[0] : null;
  }

  // Card fields beyond number+status (owner: «اين باقي البيانات»).
  // Structural, label-first: a labelled value wins; unlabelled cells
  // are taken only when their shape is unambiguous (service wording,
  // municipality line, company-like beneficiary, a bare date). What
  // cannot be read confidently stays empty — never guessed.
  function labelledValue(cells, labelRe) {
    for (var i = 0; i < cells.length; i += 1) {
      var m = cells[i].match(labelRe);
      if (m && clean(m[1])) return clean(m[1]).slice(0, 160);
      if (labelRe.test(cells[i].replace(/[:：]$/, "")) && cells[i + 1]) {
        return clean(cells[i + 1]).slice(0, 160);
      }
    }
    return null;
  }
  var DATE_RE = /(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})|(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/;
  function pickDate(cells, labelRe, fallbackAll) {
    var labelled = labelledValue(cells, labelRe);
    if (!labelled && !fallbackAll) return null;
    var source = labelled ? [labelled] : cells;
    for (var i = 0; i < source.length; i += 1) {
      var compact = westernDigits(source[i]).match(/^(20\d{2})(\d{2})(\d{2})$/);
      if (compact) return compact[1] + "-" + compact[2] + "-" + compact[3];
      var m = westernDigits(source[i]).match(DATE_RE);
      if (!m) continue;
      var y = m[1] || m[6]; var mo = m[2] || m[5]; var d = m[3] || m[4];
      if (Number(mo) > 12 && Number(d) <= 12) { var t = mo; mo = d; d = t; }
      return y + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    }
    return null;
  }
  function pickFields(cells, numberCell, status) {
    var beneficiary = labelledValue(cells,
      /^(?:اسم المستفيد|المستفيد|اسم العميل|العميل|اسم المالك|المالك)\s*[:：]\s*(.+)/);
    if (!beneficiary) {
      var companyCells = cells.filter(function (cell) {
        return cell !== numberCell && cell !== status
          && cell.length >= 4 && cell.length <= 120 && !/\d/.test(westernDigits(cell))
          && /(شركة|مؤسسة|مجموعة|للمقاولات|للتطوير|للاستثمار)/.test(cell)
          && !/(استشارات هندسية|للهندسة|الهندسي)/.test(cell)
          && !/(طلب خدمة|بلدية|أمانة|امانة)/.test(cell);
      }).sort(function (a, b) { return a.length - b.length; });
      if (companyCells.length) beneficiary = companyCells[0].slice(0, 160);
    }
    var city = labelledValue(cells, /^(?:المدينة|الأمانة|الامانة|البلدية)\s*[:：]\s*(.+)/);
    if (!city) {
      var cityCell = cells.find(function (cell) {
        return /^(أمانة|امانة|بلدية)\s/.test(cell) && cell.length <= 80;
      });
      if (cityCell) city = clean(cityCell.replace(/^(أمانة|امانة|بلدية)\s+(منطقة\s+|محافظة\s+)?/, "")).slice(0, 80);
    }
    if (city) {
      city = clean(city.replace(/\s*\d{4}[-/]\d{1,2}[-/]\d{1,2}.*$/, "")
        .replace(/\s*\d{1,2}[-/]\d{1,2}[-/]\d{4}.*$/, "")).slice(0, 80) || null;
    }
    var service = labelledValue(cells, /^(?:الخدمة|نوع الخدمة|خدمة الطلب|نوع المعاملة)\s*[:：]\s*(.+)/);
    service = service ? cleanServiceName(service, beneficiary, city) : null;
    if (!service) {
      // Shortest clean service cell wins: leaf cells carry the bare
      // service title, while the merged card line cleans down to the
      // same words — never the longest (polluted) line.
      var cleaned = cells
        .filter(function (cell) {
          return cell !== status && cell.length <= 200
            && /(إصدار|تجديد|ترخيص|رخصة|شهادة|دمج|تجزئة|إشراف|تأهيل|قرار مساحي|نقل ملكية|سكن جماعي|إشغال)/.test(cell)
            && !/^(طلب خدمة|خدمات)/.test(cell);
        })
        .map(function (cell) { return cleanServiceName(cell, beneficiary, city); })
        .filter(Boolean)
        .sort(function (a, b) { return a.length - b.length; });
      if (cleaned.length) service = cleaned[0];
    }
    if (!beneficiary) {
      // Table layout: exactly one leftover Arabic cell that is not the
      // service/status/city/date/title can only be the beneficiary.
      var leftover = cells.filter(function (cell) {
        return cell !== numberCell && cell !== status && cell !== service
          && cell.length >= 3 && cell.length <= 60
          && !/\d/.test(westernDigits(cell))
          && !/^(طلب خدمة|خدمات|طلباتي|الطلبات)/.test(cell)
          && !/(أمانة|امانة|بلدية|استشارات هندسية|للهندسة|الهندسي|تاريخ|حالة|رقم)/.test(cell)
          && !isNotStatus(cell) && !isServiceLike(cell);
      });
      if (leftover.length === 1) beneficiary = leftover[0].slice(0, 160);
    }
    var requestDate = pickDate(cells, /^(?:تاريخ الطلب|تاريخ الإنشاء|تاريخ الانشاء|تاريخ التقديم)\s*[:：]\s*(.+)/);
    if (!requestDate) requestDate = pickDate(cells, /^$^/, true);
    var movementDate = pickDate(cells, /^(?:آخر حركة|اخر حركة|آخر تحديث|اخر تحديث|تاريخ آخر حركة)\s*[:：]\s*(.+)/);
    var movementText = labelledValue(cells, /^(?:آخر حركة|اخر حركة|آخر تحديث|اخر تحديث)\s*[:：]\s*(.+)/);
    if (movementText) {
      // «آخر حركة: منتهى 2026-12-30» keeps the wording, drops the date
      // (the date travels separately); a service wording is not a
      // movement — empty (declared) beats the service title.
      movementText = clean(movementText
        .replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, " ")
        .replace(/\d{1,2}[-/]\d{1,2}[-/]\d{4}/g, " ")) || null;
      if (movementText && (isServiceLike(movementText) || movementText === service)) {
        movementText = null;
      }
    }
    return {
      serviceName: service || null,
      beneficiaryName: beneficiary || null,
      city: city || null,
      requestDate: requestDate || null,
      lastMovementText: movementText || null,
      lastMovementDate: movementDate || null,
    };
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
    // owner decision «تسجل بالحالتين ولا تتجاهل» — OS review shows
    // both and records both, never rejects or silently drops one.
    rows.push(Object.assign({
      index: candidates[r].index,
      requestNumber: picked.number,
      rawStatus: status,
    }, pickFields(cells, picked.cell, status)));
  }
  // Processing order is smallest-first (card before ancestors); the
  // result keeps document order for a stable review list.
  return rows.sort(function (a, b) { return a.index - b.index; })
    .map(function (row) {
      var out = { requestNumber: row.requestNumber, rawStatus: row.rawStatus };
      ["serviceName", "beneficiaryName", "city", "requestDate",
        "lastMovementText", "lastMovementDate"].forEach(function (key) {
        if (row[key]) out[key] = row[key];
      });
      return out;
    });
}

export function collectBaladyRowsFromPage() {
  var collect = function collectBaladyAssistantRows(doc) {
  var STATUS_KEYWORDS = [
    "حالة", "معادة", "مرتجعة", "أعيدت", "بانتظار", "قيد", "لدى", "عند الأمانة",
    "مرسلة", "محالة", "مكتملة", "منجزة", "صادرة", "معتمدة", "معتمد", "مرفوض",
    "ملغي", "جديد", "دراسة", "اعتماد", "سداد", "داخل المكتب",
    "تحت المعالجة", "قيد المعالجة", "منتهي", "منتهى", "إرسال", "المكتب الهندسي",
  ];
  var NUMBER_LABEL = /رقم\s*(الطلب|المعاملة|الرخصة)/;
  var NOT_A_REQUEST = /تاريخ|مهلة|انتهاء|جوال|هاتف|هوية|سجل|فاتورة|مبلغ|رسوم/;
  var STATUS_LABEL = /(?:حالة الطلب|حالة المعاملة|الحالة)\s*[:：]\s*(.+)/;
  // «لا يوجد إجراءات» is the actions column, never a status (owner's
  // second real try, 0.2.0). Its close forms are excluded too.
  var NOT_A_STATUS = /^لا\s+(يوجد|توجد)\s+(أي\s+)?(إجراءات|اجراءات|إجراء|اجراء)\.?$|^(الإجراءات|الاجراءات|إجراءات)$/;
  function isNotStatus(cell) {
    var text = clean(cell).replace(/[\u064B-\u0652\u0640]/g, "");
    return NOT_A_STATUS.test(text)
      || /لا\s+(يوجد|توجد)\s+(أي\s+)?(إجراءات|اجراءات|إجراء|اجراء)/.test(text);
  }

  // A service wording («إصدار شهادة…», «تجديد ترخيص…») is the card's
  // service title, never a status — 0.2.1 read it as a second status
  // beside the badge. «تم إصدار…» starts with تم and stays a status.
  var SERVICE_LIKE = /^(إصدار|اصدار|تجديد|ترخيص|شهادة|دمج|تجزئة|إشراف|اشراف|تأهيل|تاهيل|نقل ملكية|طلب خدمة|خدمات)\b/;
  function isServiceLike(cell) {
    var text = clean(cell);
    if (/^إصدار فاتورة/.test(text)) return false;
    return SERVICE_LIKE.test(text);
  }
  // Split a merged card line («<service> طلب خدمة <beneficiary>
  // بلدية <city> <date>») down to the service alone: cut at the first
  // field marker, strip numbers/dates, and reject anything still
  // carrying another field or implausibly long — empty beats polluted.
  function cleanServiceName(value, beneficiary, city) {
    var text = clean(value)
      .replace(/(?:[A-Za-z]{2,4}-\d{4,}|\d{6,15})/g, " ")
      .replace(/\s+/g, " ").trim();
    var cuts = [
      /\sطلب خدمة(\s|$)/, /\s(?:شركة|مؤسسة|مجموعة)\s/,
      /\s(?:بلدية|أمانة|امانة)\s/, /\s[·|]\s/,
      /\s\d{4}[-/]\d{1,2}[-/]\d{1,2}/, /\s\d{1,2}[-/]\d{1,2}[-/]\d{4}/,
    ];
    var cutAt = text.length;
    cuts.forEach(function (re) {
      var m = text.match(re);
      if (m && m.index > 0 && m.index < cutAt) cutAt = m.index;
    });
    [beneficiary, city].forEach(function (known) {
      if (!known) return;
      var at = text.indexOf(clean(known));
      if (at > 0 && at < cutAt) cutAt = at;
    });
    text = clean(text.slice(0, cutAt))
      .replace(/\s+(طلب|خدمة|بلدية|أمانة|امانة|في|من)$/, "")
      .replace(/[·|،,:：-]+$/, "").trim();
    if (text.length < 3 || text.length > 80) return null;
    if (text.split(" ").length > 10) return null;
    if (/\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{4}/.test(westernDigits(text))) return null;
    if (/(شركة|مؤسسة|مجموعة|بلدية|أمانة|امانة)/.test(text)) return null;
    return text;
  }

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
      if (labelled && clean(labelled[1]) && !isNotStatus(labelled[1]) && !isServiceLike(labelled[1])) {
        return clean(labelled[1]).slice(0, 80);
      }
    }
    var candidates = cells.filter(function (cell) {
      return cell !== numberCell
        && /[\u0600-\u06FF]/.test(cell)
        && cell.length <= 80
        && !NUMBER_LABEL.test(cell)
        && !isNotStatus(cell)
        && !isServiceLike(cell)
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
        && !isNotStatus(cell)
        && !NON_STATUS.test(cell);
    }).sort(function (a, b) { return a.length - b.length; });
    return eligible.length ? eligible[0] : null;
  }

  // Card fields beyond number+status (owner: «اين باقي البيانات»).
  // Structural, label-first: a labelled value wins; unlabelled cells
  // are taken only when their shape is unambiguous (service wording,
  // municipality line, company-like beneficiary, a bare date). What
  // cannot be read confidently stays empty — never guessed.
  function labelledValue(cells, labelRe) {
    for (var i = 0; i < cells.length; i += 1) {
      var m = cells[i].match(labelRe);
      if (m && clean(m[1])) return clean(m[1]).slice(0, 160);
      if (labelRe.test(cells[i].replace(/[:：]$/, "")) && cells[i + 1]) {
        return clean(cells[i + 1]).slice(0, 160);
      }
    }
    return null;
  }
  var DATE_RE = /(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})|(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/;
  function pickDate(cells, labelRe, fallbackAll) {
    var labelled = labelledValue(cells, labelRe);
    if (!labelled && !fallbackAll) return null;
    var source = labelled ? [labelled] : cells;
    for (var i = 0; i < source.length; i += 1) {
      var compact = westernDigits(source[i]).match(/^(20\d{2})(\d{2})(\d{2})$/);
      if (compact) return compact[1] + "-" + compact[2] + "-" + compact[3];
      var m = westernDigits(source[i]).match(DATE_RE);
      if (!m) continue;
      var y = m[1] || m[6]; var mo = m[2] || m[5]; var d = m[3] || m[4];
      if (Number(mo) > 12 && Number(d) <= 12) { var t = mo; mo = d; d = t; }
      return y + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    }
    return null;
  }
  function pickFields(cells, numberCell, status) {
    var beneficiary = labelledValue(cells,
      /^(?:اسم المستفيد|المستفيد|اسم العميل|العميل|اسم المالك|المالك)\s*[:：]\s*(.+)/);
    if (!beneficiary) {
      var companyCells = cells.filter(function (cell) {
        return cell !== numberCell && cell !== status
          && cell.length >= 4 && cell.length <= 120 && !/\d/.test(westernDigits(cell))
          && /(شركة|مؤسسة|مجموعة|للمقاولات|للتطوير|للاستثمار)/.test(cell)
          && !/(استشارات هندسية|للهندسة|الهندسي)/.test(cell)
          && !/(طلب خدمة|بلدية|أمانة|امانة)/.test(cell);
      }).sort(function (a, b) { return a.length - b.length; });
      if (companyCells.length) beneficiary = companyCells[0].slice(0, 160);
    }
    var city = labelledValue(cells, /^(?:المدينة|الأمانة|الامانة|البلدية)\s*[:：]\s*(.+)/);
    if (!city) {
      var cityCell = cells.find(function (cell) {
        return /^(أمانة|امانة|بلدية)\s/.test(cell) && cell.length <= 80;
      });
      if (cityCell) city = clean(cityCell.replace(/^(أمانة|امانة|بلدية)\s+(منطقة\s+|محافظة\s+)?/, "")).slice(0, 80);
    }
    if (city) {
      city = clean(city.replace(/\s*\d{4}[-/]\d{1,2}[-/]\d{1,2}.*$/, "")
        .replace(/\s*\d{1,2}[-/]\d{1,2}[-/]\d{4}.*$/, "")).slice(0, 80) || null;
    }
    var service = labelledValue(cells, /^(?:الخدمة|نوع الخدمة|خدمة الطلب|نوع المعاملة)\s*[:：]\s*(.+)/);
    service = service ? cleanServiceName(service, beneficiary, city) : null;
    if (!service) {
      // Shortest clean service cell wins: leaf cells carry the bare
      // service title, while the merged card line cleans down to the
      // same words — never the longest (polluted) line.
      var cleaned = cells
        .filter(function (cell) {
          return cell !== status && cell.length <= 200
            && /(إصدار|تجديد|ترخيص|رخصة|شهادة|دمج|تجزئة|إشراف|تأهيل|قرار مساحي|نقل ملكية|سكن جماعي|إشغال)/.test(cell)
            && !/^(طلب خدمة|خدمات)/.test(cell);
        })
        .map(function (cell) { return cleanServiceName(cell, beneficiary, city); })
        .filter(Boolean)
        .sort(function (a, b) { return a.length - b.length; });
      if (cleaned.length) service = cleaned[0];
    }
    if (!beneficiary) {
      // Table layout: exactly one leftover Arabic cell that is not the
      // service/status/city/date/title can only be the beneficiary.
      var leftover = cells.filter(function (cell) {
        return cell !== numberCell && cell !== status && cell !== service
          && cell.length >= 3 && cell.length <= 60
          && !/\d/.test(westernDigits(cell))
          && !/^(طلب خدمة|خدمات|طلباتي|الطلبات)/.test(cell)
          && !/(أمانة|امانة|بلدية|استشارات هندسية|للهندسة|الهندسي|تاريخ|حالة|رقم)/.test(cell)
          && !isNotStatus(cell) && !isServiceLike(cell);
      });
      if (leftover.length === 1) beneficiary = leftover[0].slice(0, 160);
    }
    var requestDate = pickDate(cells, /^(?:تاريخ الطلب|تاريخ الإنشاء|تاريخ الانشاء|تاريخ التقديم)\s*[:：]\s*(.+)/);
    if (!requestDate) requestDate = pickDate(cells, /^$^/, true);
    var movementDate = pickDate(cells, /^(?:آخر حركة|اخر حركة|آخر تحديث|اخر تحديث|تاريخ آخر حركة)\s*[:：]\s*(.+)/);
    var movementText = labelledValue(cells, /^(?:آخر حركة|اخر حركة|آخر تحديث|اخر تحديث)\s*[:：]\s*(.+)/);
    if (movementText) {
      // «آخر حركة: منتهى 2026-12-30» keeps the wording, drops the date
      // (the date travels separately); a service wording is not a
      // movement — empty (declared) beats the service title.
      movementText = clean(movementText
        .replace(/\d{4}[-/]\d{1,2}[-/]\d{1,2}/g, " ")
        .replace(/\d{1,2}[-/]\d{1,2}[-/]\d{4}/g, " ")) || null;
      if (movementText && (isServiceLike(movementText) || movementText === service)) {
        movementText = null;
      }
    }
    return {
      serviceName: service || null,
      beneficiaryName: beneficiary || null,
      city: city || null,
      requestDate: requestDate || null,
      lastMovementText: movementText || null,
      lastMovementDate: movementDate || null,
    };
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
    // owner decision «تسجل بالحالتين ولا تتجاهل» — OS review shows
    // both and records both, never rejects or silently drops one.
    rows.push(Object.assign({
      index: candidates[r].index,
      requestNumber: picked.number,
      rawStatus: status,
    }, pickFields(cells, picked.cell, status)));
  }
  // Processing order is smallest-first (card before ancestors); the
  // result keeps document order for a stable review list.
  return rows.sort(function (a, b) { return a.index - b.index; })
    .map(function (row) {
      var out = { requestNumber: row.requestNumber, rawStatus: row.rawStatus };
      ["serviceName", "beneficiaryName", "city", "requestDate",
        "lastMovementText", "lastMovementDate"].forEach(function (key) {
        if (row[key]) out[key] = row[key];
      });
      return out;
    });
};
  return collect(document);
}

export function baladyAssistantRowsToText(rows) {
  const cell = (value, max = 160) =>
    String(value ?? "").replace(/[\t\r\n]+/g, " ").trim().slice(0, max);
  return (rows ?? [])
    .slice(0, BALADY_ASSISTANT_MAX_ROWS)
    .map((row) => [
      cell(row.requestNumber, 64),
      cell(row.rawStatus, 80),
      cell(row.serviceName),
      cell(row.beneficiaryName),
      cell(row.city, 80),
      cell(row.requestDate, 10),
      cell(row.lastMovementText, 160),
      cell(row.lastMovementDate, 10),
    ].join("\t").replace(/\t+$/, ""))
    .filter((line) => /^(?:[A-Z]{2,4}-\d{4,}|\d{6,15})\t.+/.test(line))
    .join("\n");
}

export function encodeBaladyAssistantHash(rows) {
  return BALADY_ASSISTANT_HASH_PREFIX + encodeURIComponent(baladyAssistantRowsToText(rows));
}
