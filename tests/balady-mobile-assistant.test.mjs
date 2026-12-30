import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  buildBaladyMobileExtractScript,
  buildBaladyMobileReview,
  isAllowedBaladyWebViewNavigation,
  isBaladyUrl,
  parseBaladyMobileMessage,
} from "../features/government-transactions/balady-mobile-core.mjs";
import { applyConfirmedBaladyChanges } from "../features/government-transactions/balady-sync-core.mjs";

// Synthetic data only — no real request numbers, owners or credentials.
// The HTML below IMAGINES a Balady requests list (table + card layouts);
// the real Balady DOM has not been observed and may differ. This suite
// proves the mobile bridge logic, NOT that extraction works on the real
// Balady page — that needs the owner's device and session.

// --- Minimal DOM stand-in: just the surface the extractor uses. ---
class FakeElement {
  constructor(tag, attrs = {}) {
    this.tagName = tag.toUpperCase();
    this.attrs = attrs;
    this.children = [];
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

const SYNTHETIC_LIST = `
  <h1>طلباتي</h1>
  <table>
    <tr><th>رقم الطلب</th><th>نوع الطلب</th><th>المالك</th><th>حالة الطلب</th><th>تاريخ التقديم</th></tr>
    <tr><td>900000101</td><td>رخصة بناء</td><td>مالك تجريبي</td><td>معادة للمكتب</td><td>20261220</td></tr>
    <tr><td>٩٠٠٠٠٠١٠٢</td><td>رخصة بناء</td><td>مالك آخر</td><td>عند الأمانة</td><td>20261221</td></tr>
    <tr><td>900000103</td><td>تعديل رخصة</td><td>مالك ثالث</td><td>قيد الدراسة</td><td>20261222</td></tr>
  </table>
  <ul>
    <li>
      <div>رقم الطلب: 900000104</div>
      <div>رخصة بناء سكني</div>
      <div>حالة الطلب: معتمدة بانتظار السداد</div>
      <div>جوال المالك: 0500000000</div>
    </li>
  </ul>`;

/** Run the exact injected script against a fake page; capture postMessage. */
function runExtractScript({ hostname, html }) {
  const messages = [];
  const window = {
    ReactNativeWebView: { postMessage: (data) => messages.push(data) },
  };
  const document = parseHtml(html);
  const location = { hostname };
  // eslint-disable-next-line no-new-func
  new Function("window", "document", "location", buildBaladyMobileExtractScript())(
    window,
    document,
    location,
  );
  return messages;
}

const ORG = "org-1";
function transaction(overrides) {
  return {
    id: `tx-${overrides.request_number}`,
    organization_id: ORG,
    authority: "balady",
    status: "in_office",
    owner_name: "مالك تجريبي",
    ...overrides,
  };
}

test("injected script extracts number, status and card fields from a synthetic Balady list", () => {
  const messages = runExtractScript({ hostname: "balady.gov.sa", html: SYNTHETIC_LIST });
  assert.equal(messages.length, 1);
  const parsed = parseBaladyMobileMessage(messages[0]);
  assert.deepEqual(parsed.rows, [
    { requestNumber: "900000101", rawStatus: "معادة للمكتب", serviceName: "رخصة بناء", beneficiaryName: "مالك تجريبي", requestDate: "2026-12-20" },
    { requestNumber: "900000102", rawStatus: "عند الأمانة", serviceName: "رخصة بناء", beneficiaryName: "مالك آخر", requestDate: "2026-12-21" },
    { requestNumber: "900000103", rawStatus: "قيد الدراسة", serviceName: "تعديل رخصة", beneficiaryName: "مالك ثالث", requestDate: "2026-12-22" },
    { requestNumber: "900000104", rawStatus: "معتمدة بانتظار السداد", serviceName: "رخصة بناء سكني" },
  ]);
  // Phone numbers never cross into the app.
  assert.ok(!messages[0].includes("0500000000"));
});

test("injected script refuses to read outside balady.gov.sa", () => {
  for (const hostname of ["example.com", "balady.gov.sa.evil.example", "nafath.gov.sa"]) {
    const messages = runExtractScript({ hostname, html: SYNTHETIC_LIST });
    assert.deepEqual(parseBaladyMobileMessage(messages[0]), { error: "not_balady" });
    assert.ok(!messages[0].includes("900000101"));
  }
  const subdomain = runExtractScript({ hostname: "apps.balady.gov.sa", html: SYNTHETIC_LIST });
  assert.equal(parseBaladyMobileMessage(subdomain[0]).rows.length, 4);
});

test("message validation strips extra fields and rejects foreign payloads", () => {
  const parsed = parseBaladyMobileMessage(JSON.stringify({
    type: "basoul-balady-mobile-rows",
    rows: [
      { requestNumber: "900000101", rawStatus: "معادة للمكتب", ownerName: "سرّي", cookie: "x" },
      { requestNumber: "123", rawStatus: "معادة" },
      { requestNumber: "900000102", rawStatus: "" },
    ],
  }));
  assert.deepEqual(parsed.rows, [{ requestNumber: "900000101", rawStatus: "معادة للمكتب" }]);
  assert.equal(parseBaladyMobileMessage("not json"), null);
  assert.equal(parseBaladyMobileMessage(JSON.stringify({ type: "other", rows: [] })), null);
  assert.equal(parseBaladyMobileMessage(null), null);
});

test("navigation policy: https only; extraction gate is balady.gov.sa only", () => {
  assert.equal(isAllowedBaladyWebViewNavigation("https://balady.gov.sa/"), true);
  // Sign-in redirects (Nafath/SSO) stay possible; extraction does not.
  assert.equal(isAllowedBaladyWebViewNavigation("https://nafath.gov.sa/login"), true);
  assert.equal(isBaladyUrl("https://nafath.gov.sa/login"), false);
  assert.equal(isBaladyUrl("https://balady.gov.sa/requests"), true);
  assert.equal(isBaladyUrl("https://apps.balady.gov.sa/requests"), true);
  assert.equal(isBaladyUrl("http://balady.gov.sa/requests"), false);
  assert.equal(isBaladyUrl("https://balady.gov.sa.evil.example/"), false);
  for (const blocked of [
    "http://balady.gov.sa/",
    "file:///etc/passwd",
    "intent://scan#Intent;scheme=zxing;end",
    "javascript:alert(1)",
    "data:text/html,<h1>x</h1>",
    "not a url",
  ]) {
    assert.equal(isAllowedBaladyWebViewNavigation(blocked), false, blocked);
  }
});

test("review matches through the shared #253 logic; unknown statuses are never guessed", () => {
  const transactions = [
    transaction({ request_number: "900000101", status: "in_office" }),
    transaction({ request_number: "900000102", status: "at_municipality", last_movement_text: "عند الأمانة", service_name: "رخصة بناء", received_date: "2026-12-21", owner_name: "مالك آخر", type: "building_license" }),
    transaction({ request_number: "900000103", status: "in_office" }),
    // Another organization's row must never match (tenant isolation).
    transaction({ request_number: "900000104", status: "in_office", organization_id: "org-2" }),
  ];
  const rows = parseBaladyMobileMessage(
    runExtractScript({ hostname: "balady.gov.sa", html: SYNTHETIC_LIST })[0],
  ).rows;
  const review = buildBaladyMobileReview(rows, transactions, ORG);
  const byNumber = new Map(review.map((item) => [item.requestNumber, item]));
  assert.equal(byNumber.get("900000101").kind, "changed");
  assert.equal(byNumber.get("900000101").currentStatus, "in_office");
  assert.equal(byNumber.get("900000101").mappedStatus, "returned");
  assert.equal(byNumber.get("900000102").kind, "unchanged");
  // Bare «قيد الدراسة» is ambiguous (office or municipality?) — surfaced.
  assert.equal(byNumber.get("900000103").kind, "unknown_status");
  assert.equal(byNumber.get("900000103").mappedStatus, null);
  assert.equal(byNumber.get("900000104").kind, "new_transaction");
});

test("nothing is saved before explicit confirmation; only confirmed changes save", async () => {
  const transactions = [
    transaction({ request_number: "900000101", status: "in_office" }),
    transaction({ request_number: "900000102", status: "in_office" }),
    transaction({ request_number: "900000103", status: "in_office" }),
  ];
  const review = buildBaladyMobileReview(
    [
      { requestNumber: "900000101", rawStatus: "معادة للمكتب" },
      { requestNumber: "900000102", rawStatus: "عند الأمانة" },
      { requestNumber: "900000103", rawStatus: "قيد الدراسة" },
    ],
    transactions,
    ORG,
  );
  const saved = [];
  const save = async (item) => { saved.push(item.requestNumber); };

  // Review built, no decisions yet: the saver is never called.
  let result = await applyConfirmedBaladyChanges(review, {}, save);
  assert.deepEqual(saved, []);
  assert.deepEqual(result.saved, []);

  // Confirm one, reject one; the unknown-status item cannot save at all.
  result = await applyConfirmedBaladyChanges(
    review,
    { "900000101": "confirm", "900000102": "reject", "900000103": "confirm" },
    save,
  );
  assert.deepEqual(saved, ["900000101"]);
  assert.deepEqual(result.saved, ["900000101"]);
});

test("mobile screens: explicit-tap extraction only, review before save, no credentials", async () => {
  const webView = await readFile(
    new URL("../mobile/src/features/government-transactions/BaladyWebViewScreen.tsx", import.meta.url),
    "utf8",
  );
  const screen = await readFile(
    new URL("../mobile/src/features/government-transactions/GovernmentTransactionsScreen.tsx", import.meta.url),
    "utf8",
  );
  const service = await readFile(
    new URL("../mobile/src/services/governmentTransactions.ts", import.meta.url),
    "utf8",
  );

  // Extraction is injected from the button handler only — no auto-inject
  // prop, no timers, no background/scheduled reading.
  assert.ok(webView.includes("injectJavaScript(buildBaladyMobileExtractScript())"));
  assert.ok(!webView.includes("injectedJavaScript"));
  assert.ok(!/setInterval|setTimeout/.test(webView));
  assert.ok(webView.includes("قراءة الطلبات"));
  assert.ok(webView.includes("disabled={!onBalady}"));

  // Entry point + human review gate in the transactions screen.
  assert.ok(screen.includes("تحديث من بلدي"));
  assert.ok(screen.includes("ما تغيّر — راجع قبل الحفظ"));
  assert.ok(screen.includes("حفظ المؤكد"));
  assert.ok(screen.includes("إلغاء دون حفظ"));

  // No Balady credential handling anywhere in the mobile bridge: no
  // password field, no secure text entry, nothing persisted locally.
  for (const source of [webView, screen, service]) {
    assert.ok(!/password|secureTextEntry/i.test(source));
  }
  assert.ok(!webView.includes("AsyncStorage"));
  assert.ok(!service.includes("AsyncStorage"));

  // Saving goes through the single shared confirmation gate.
  assert.ok(service.includes("applyConfirmedBaladyChanges"));
  assert.ok(service.includes('.eq("organization_id", context.organizationId)'));
});
