import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  BALADY_ASSISTANT_HASH_PREFIX,
  buildBaladyAssistantBookmarklet,
  collectBaladyAssistantRows,
  detectBaladyAssistantInstallSurface,
  decodeBaladyAssistantHash,
  encodeBaladyAssistantHash,
} from "../features/government-transactions/balady-assistant-core.mjs";
import {
  buildBaladySyncReview,
  parseBaladySessionPaste,
} from "../features/government-transactions/balady-sync-core.mjs";

// Synthetic data only — no real request numbers, owners or credentials.
// The HTML below IMAGINES a Balady requests list (table + card layouts);
// the real Balady DOM has not been observed and may differ.

// --- Minimal DOM stand-in: just the surface the extractor uses. ---
class FakeElement {
  constructor(tag, attrs = {}) {
    this.tagName = tag.toUpperCase();
    this.attrs = attrs;
    this.children = []; // FakeElement | string
  }
  get textContent() {
    return this.children
      .map((child) => (typeof child === "string" ? child : child.textContent))
      .join(" ");
  }
  get innerText() {
    const block = new Set(["TR", "LI", "ARTICLE", "DIV", "P", "SECTION"]);
    return this.children
      .map((child) => {
        if (typeof child === "string") return child;
        return block.has(child.tagName) ? `\n${child.innerText}\n` : child.innerText;
      })
      .join(" ");
  }
  querySelectorAll(selector) {
    const wanted = selector.split(",").map((part) => part.trim());
    const matches = (el) => wanted.some((part) => {
      if (part === "[role='row']") return el.attrs.role === "row";
      return el.tagName === part.toUpperCase();
    });
    const found = [];
    const walk = (el) => {
      for (const child of el.children) {
        if (typeof child === "string") continue;
        if (matches(child)) found.push(child);
        walk(child);
      }
    };
    walk(this);
    return found;
  }
}

function parseHtml(html) {
  const root = new FakeElement("body");
  const stack = [root];
  const tokenRe = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/g;
  let match;
  while ((match = tokenRe.exec(html)) !== null) {
    const [, closing, tag, attrText, text] = match;
    if (text !== undefined) {
      if (text.trim()) stack[stack.length - 1].children.push(text.trim());
      continue;
    }
    if (closing) {
      if (stack.length > 1) stack.pop();
      continue;
    }
    const attrs = {};
    for (const attr of attrText.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[attr[1]] = attr[2];
    const el = new FakeElement(tag, attrs);
    stack[stack.length - 1].children.push(el);
    stack.push(el);
  }
  return root;
}

const SYNTHETIC_TABLE = `
  <h1>طلباتي</h1>
  <table>
    <tr><th>رقم الطلب</th><th>نوع الطلب</th><th>المالك</th><th>حالة الطلب</th><th>تاريخ التقديم</th></tr>
    <tr><td>900000101</td><td>رخصة بناء</td><td>مالك تجريبي</td><td>معادة للمكتب</td><td>20261220</td></tr>
    <tr><td>٩٠٠٠٠٠١٠٢</td><td>رخصة بناء</td><td>مالك آخر</td><td>عند الأمانة</td><td>20261221</td></tr>
    <tr><td>900000103</td><td>تعديل رخصة</td><td>مالك ثالث</td><td>قيد الدراسة</td><td>20261222</td></tr>
    <tr><td>900000101</td><td>رخصة بناء</td><td>مالك تجريبي</td><td>معادة للمكتب</td><td>20261220</td></tr>
    <tr><td colspan="5">صفحة 1 من 3</td></tr>
  </table>`;

const SYNTHETIC_CARDS = `
  <ul>
    <li>
      <div>رقم الطلب: 900000104</div>
      <div>رخصة بناء سكني</div>
      <div>حالة الطلب: معتمدة بانتظار السداد</div>
      <div>جوال المالك: 0500000000</div>
    </li>
    <li>
      <div>900000105</div>
      <div>منجزة</div>
    </li>
    <li>
      <div>900000106</div>
      <div>داخل المكتب</div>
    </li>
    <li>
      <div>900000106</div>
      <div>مرسلة للمكتب</div>
    </li>
  </ul>`;

test("extractor reads a synthetic Balady table: numbers + raw statuses only", () => {
  const rows = collectBaladyAssistantRows(parseHtml(SYNTHETIC_TABLE));
  assert.deepEqual(rows, [
    { requestNumber: "900000101", rawStatus: "معادة للمكتب" },
    { requestNumber: "900000102", rawStatus: "عند الأمانة" }, // Arabic-Indic digits
    { requestNumber: "900000103", rawStatus: "قيد الدراسة" }, // unknown later, not guessed here
  ]);
  // No owner names, dates or page chrome ride along.
  const serialized = JSON.stringify(rows);
  assert.doesNotMatch(serialized, /مالك|20261220|صفحة/);
});

test("extractor reads synthetic cards, ignores phone cells, keeps conflicts", () => {
  const rows = collectBaladyAssistantRows(parseHtml(SYNTHETIC_CARDS));
  assert.deepEqual(rows, [
    { requestNumber: "900000104", rawStatus: "معتمدة بانتظار السداد" },
    { requestNumber: "900000105", rawStatus: "منجزة" },
    { requestNumber: "900000106", rawStatus: "داخل المكتب" },
    { requestNumber: "900000106", rawStatus: "مرسلة للمكتب" }, // conflict kept for review
  ]);
});

test("extracted rows flow through the #253 parser, matcher and review unchanged", () => {
  const rows = [
    ...collectBaladyAssistantRows(parseHtml(SYNTHETIC_TABLE)),
    ...collectBaladyAssistantRows(parseHtml(SYNTHETIC_CARDS)),
  ];
  const text = decodeBaladyAssistantHash(encodeBaladyAssistantHash(rows));
  assert.ok(text);
  const parsed = parseBaladySessionPaste(text);
  assert.equal(parsed.conflicts.length, 1);
  assert.equal(parsed.conflicts[0].requestNumber, "900000106");

  const tx = (overrides = {}) => ({
    id: "tx-1", organization_id: "org-a", authority: "balady",
    status: "in_office", request_number: "900000101", owner_name: "مالك تجريبي",
    ...overrides,
  });
  const review = buildBaladySyncReview(parsed, [
    tx(),
    tx({ id: "tx-2", request_number: "900000102", status: "at_municipality" }),
    tx({ id: "tx-3", request_number: "900000103" }),
    tx({ id: "tx-4", organization_id: "org-b", request_number: "900000104" }),
  ], "org-a");
  const kindByNumber = Object.fromEntries(review.map((i) => [i.requestNumber, i.kind]));
  assert.deepEqual(kindByNumber, {
    "900000101": "changed", // in_office -> returned, awaits human confirm
    "900000102": "unchanged",
    "900000103": "unknown_status", // «قيد الدراسة» never guessed
    "900000104": "unmatched", // other organization: never shown/matched
    "900000105": "unmatched",
    "900000106": "conflict",
  });
});

test("fragment codec round-trips and rejects crafted or oversized payloads", () => {
  const hash = encodeBaladyAssistantHash([{ requestNumber: "900000101", rawStatus: "معادة للمكتب" }]);
  assert.ok(hash.startsWith(BALADY_ASSISTANT_HASH_PREFIX));
  assert.equal(decodeBaladyAssistantHash(hash), "900000101\tمعادة للمكتب");

  assert.equal(decodeBaladyAssistantHash("#other=900000101"), null);
  assert.equal(decodeBaladyAssistantHash(""), null);
  assert.equal(decodeBaladyAssistantHash(BALADY_ASSISTANT_HASH_PREFIX + "%E0%A4%A"), null);
  // Crafted lines that are not number+status are dropped, valid ones kept.
  const crafted = BALADY_ASSISTANT_HASH_PREFIX + encodeURIComponent(
    "900000101\tمعادة للمكتب\n<script>alert(1)</script>\n123\tقصير\n900000102\tمنجزة\tزائد",
  );
  assert.equal(decodeBaladyAssistantHash(crafted), "900000101\tمعادة للمكتب");
  const oversized = BALADY_ASSISTANT_HASH_PREFIX
    + encodeURIComponent(Array.from({ length: 600 }, (_, i) => `900000${100 + i}\tمنجزة`).join("\n"));
  assert.equal(decodeBaladyAssistantHash(oversized).split("\n").length, 500);
});

function runBookmarklet({ hostname, doc }) {
  const bookmarklet = buildBaladyAssistantBookmarklet("https://os.basoul.net");
  assert.equal(bookmarklet.slice(0, bookmarklet.indexOf(":")), "javascript");
  const code = decodeURIComponent(bookmarklet.slice("javascript:".length));
  const opened = [];
  const alerts = [];
  const fakeWindow = { open: (url, target) => opened.push([url, target]) };
  // eslint-disable-next-line no-new-func
  new Function("location", "document", "window", "alert", code)(
    { hostname }, doc, fakeWindow, (message) => alerts.push(message),
  );
  return { code, opened, alerts };
}

test("bookmarklet sends visible rows only to OS, only from Balady, only on click", () => {
  const { code, opened, alerts } = runBookmarklet({
    hostname: "balady.gov.sa",
    doc: parseHtml(SYNTHETIC_TABLE),
  });
  assert.deepEqual(alerts, []);
  assert.equal(opened.length, 1);
  const [url, target] = opened[0];
  assert.equal(target, "_blank");
  assert.ok(url.startsWith("https://os.basoul.net/#balady-assistant="), url);
  assert.equal(
    decodeBaladyAssistantHash(new URL(url).hash),
    "900000101\tمعادة للمكتب\n900000102\tعند الأمانة\n900000103\tقيد الدراسة",
  );
  // Hard boundaries inside the shipped code itself.
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|setInterval|setTimeout|password|cookie/i);

  // Subdomain of Balady is fine; any other site is refused, nothing opens.
  assert.equal(runBookmarklet({ hostname: "apps.balady.gov.sa", doc: parseHtml(SYNTHETIC_CARDS) }).opened.length, 1);
  const refused = runBookmarklet({ hostname: "example.com", doc: parseHtml(SYNTHETIC_TABLE) });
  assert.equal(refused.opened.length, 0);
  assert.match(refused.alerts[0], /فقط داخل صفحة بلدي/);
  const lookalike = runBookmarklet({ hostname: "balady.gov.sa.evil.example", doc: parseHtml(SYNTHETIC_TABLE) });
  assert.equal(lookalike.opened.length, 0);

  // Empty page: honest alert, no empty OS tab.
  const empty = runBookmarklet({ hostname: "balady.gov.sa", doc: parseHtml("<p>لا طلبات</p>") });
  assert.equal(empty.opened.length, 0);
  assert.match(empty.alerts[0], /لم أجد طلبات/);
});

test("bookmarklet origin is pinned to https OS (or localhost for development)", () => {
  for (const origin of ["https://evil.example", "http://evil.example", "https://os.basoul.net.evil.example"]) {
    const code = decodeURIComponent(buildBaladyAssistantBookmarklet(origin).slice(11));
    assert.match(code, /os\.basoul\.net/);
    assert.doesNotMatch(code, /evil\.example/);
  }
  assert.match(
    decodeURIComponent(buildBaladyAssistantBookmarklet("not a url").slice(11)),
    /os\.basoul\.net/,
  );
});

test("government tab carries Arabic install steps and clears the fragment", async () => {
  const view = await readFile(
    new URL("../features/government-transactions/government-transactions-view.tsx", import.meta.url),
    "utf8",
  );
  assert.match(view, /مساعد بلدي التلقائي/);
  // Install is copy-first on desktop; drag is only a secondary shortcut.
  assert.match(view, /انسخ كود المساعد بنقرة/);
  assert.match(view, /Ctrl\+D/);
  assert.match(view, /Ctrl\+Shift\+B/);
  assert.match(view, /اسحب هذا الزر إلى شريط المفضلة/);
  assert.match(view, /سجّل دخولك بنفسك/);
  assert.match(view, /لا يُحفظ أي شيء قبل تأكيدك/);
  assert.match(view, /decodeBaladyAssistantHash/);
  assert.match(view, /replaceState/); // fragment wiped from the address bar
  assert.doesNotMatch(view, /type="password"/);

  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /BALADY_ASSISTANT_HASH_PREFIX/);
  assert.match(page, /setView\("government"\)/);
});

test("install surface: phones/tablets get guidance, never a drag button", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/124.0 Mobile/15E148 Safari/604.1";
  const android = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36";
  const ipadDesktopUa = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";
  const windowsChrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36";
  assert.equal(detectBaladyAssistantInstallSurface({ userAgent: iphone, maxTouchPoints: 5, coarsePointer: true, viewportWidth: 393 }), "mobile");
  assert.equal(detectBaladyAssistantInstallSurface({ userAgent: android, maxTouchPoints: 5, coarsePointer: true, viewportWidth: 412 }), "mobile");
  // iPadOS masquerading as a Mac is still touch-only: no bookmarks bar drag.
  assert.equal(detectBaladyAssistantInstallSurface({ userAgent: ipadDesktopUa, maxTouchPoints: 5, coarsePointer: true, viewportWidth: 1024 }), "mobile");
  // A real Mac (no touch) and a touch laptop (fine primary pointer) are desktop.
  assert.equal(detectBaladyAssistantInstallSurface({ userAgent: ipadDesktopUa, maxTouchPoints: 0, coarsePointer: false, viewportWidth: 1440 }), "desktop");
  assert.equal(detectBaladyAssistantInstallSurface({ userAgent: windowsChrome, maxTouchPoints: 10, coarsePointer: false, viewportWidth: 1440 }), "desktop");
  assert.equal(detectBaladyAssistantInstallSurface(), "desktop");
});

test("bookmarklet stays pasteable: javascript: prefix and bounded length", () => {
  const bookmarklet = buildBaladyAssistantBookmarklet("https://os.basoul.net");
  assert.equal(new URL(bookmarklet).protocol, "javascript:");
  // Whitespace-collapsed so pasting into Chrome's bookmark URL field is
  // reliable; execution behaviour is covered by the tests above.
  assert.ok(bookmarklet.length < 9000, `bookmarklet too long: ${bookmarklet.length}`);
});

test("government tab warns computer-only and branches install UI by surface", async () => {
  const view = await readFile(
    new URL("../features/government-transactions/government-transactions-view.tsx", import.meta.url),
    "utf8",
  );
  assert.match(view, /التثبيت من متصفح كمبيوتر \(Chrome\) فقط/);
  assert.match(view, /لا يوجد شريط مفضلة للسحب/);
  assert.match(view, /detectBaladyAssistantInstallSurface/);
  assert.match(view, /installSurface === "mobile"/);
  // Mobile path offers the paste bridge instead of install dead-ends.
  assert.match(view, /من جوالك الآن/);
  assert.match(view, /الصقها في خانة اللصق بالأسفل/);
  // Copy failure must be honest: reveal selectable code, never fake success.
  assert.match(view, /تعذّر النسخ التلقائي/);
  assert.match(view, /assistantCodeBox/);
  // Manual bookmark edit steps name the exact fields to replace.
  assert.match(view, /بالزر الأيمن واختر «تعديل»/);
  assert.match(view, /امسح خانة/);
});
