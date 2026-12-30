import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  BALADY_EXTENSION_FILES,
  BALADY_EXTENSION_PERMISSIONS,
  buildBaladyExtensionExtractorSource,
  buildStoreZip,
  crc32,
  isBaladyHostname,
} from "../features/government-transactions/balady-extension-core.mjs";
import { decodeBaladyAssistantHash } from "../features/government-transactions/balady-assistant-core.mjs";
import {
  buildBaladySyncReview,
  parseBaladySessionPaste,
} from "../features/government-transactions/balady-sync-core.mjs";
import {
  collectBaladyRowsFromPage,
  encodeBaladyAssistantHash,
} from "../public/balady-extension/extractor.mjs";

// Synthetic data only — no real request numbers, owners or credentials.
// The HTML below IMAGINES a Balady requests list; the real Balady DOM
// has not been observed and may differ.

const EXT_DIR = new URL("../public/balady-extension/", import.meta.url);
const readExt = (name) => readFile(new URL(name, EXT_DIR), "utf8");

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
    <tr><th>رقم الطلب</th><th>نوع الطلب</th><th>المالك</th><th>حالة الطلب</th></tr>
    <tr><td>900000201</td><td>رخصة بناء</td><td>مالك تجريبي</td><td>معادة للمكتب</td></tr>
    <tr><td>٩٠٠٠٠٠٢٠٢</td><td>رخصة بناء</td><td>مالك آخر</td><td>عند الأمانة</td></tr>
    <tr><td>900000203</td><td>تعديل رخصة</td><td>مالك ثالث</td><td>قيد الدراسة</td></tr>
  </table>
  <ul>
    <li>
      <div>رقم الطلب: 900000204</div>
      <div>حالة الطلب: معتمدة بانتظار السداد</div>
      <div>جوال المالك: 0500000000</div>
    </li>
  </ul>`;

test("manifest is MV3 with least-privilege permissions only", async () => {
  const manifest = JSON.parse(await readExt("manifest.json"));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, BALADY_EXTENSION_PERMISSIONS);
  assert.deepEqual(manifest.permissions, ["activeTab", "scripting"]);
  // No standing host access, no background, no injected-on-load code,
  // no storage/cookies/tabs/history surface at all.
  for (const forbidden of [
    "host_permissions",
    "optional_host_permissions",
    "optional_permissions",
    "content_scripts",
    "background",
    "externally_connectable",
    "web_accessible_resources",
    "sandbox",
    "oauth2",
  ]) {
    assert.equal(manifest[forbidden], undefined, forbidden);
  }
  assert.equal(manifest.action.default_popup, "popup.html");
  // Card-aware extractor release: the owner can see he updated.
  assert.equal(manifest.version, "0.2.2");
  assert.deepEqual(
    Object.keys(manifest).sort(),
    ["action", "description", "manifest_version", "name", "permissions", "version"],
  );
});

test("every packaged extension file exists and is listed for download", async () => {
  for (const name of BALADY_EXTENSION_FILES) {
    const content = await readExt(name);
    assert.ok(content.length > 0, name);
  }
});

test("committed extractor is exactly the generated shared-core source", async () => {
  assert.equal(await readExt("extractor.mjs"), buildBaladyExtensionExtractorSource());
});

test("popup reads only on explicit press, only Balady -> OS, nothing stored", async () => {
  const popup = await readExt("popup.js");
  assert.match(popup, /chrome\.scripting\.executeScript/);
  assert.match(popup, /func: collectBaladyRowsFromPage/);
  assert.match(popup, /isBaladyHostname/);
  assert.match(popup, /encodeBaladyAssistantHash\(rows\)/);
  // No network, storage, credential, scheduling or background surface.
  assert.doesNotMatch(
    popup,
    /fetch\(|XMLHttpRequest|chrome\.storage|chrome\.cookies|chrome\.alarms|setInterval|password|localStorage/,
  );
  // The paste bridge was deleted from the OS UI; popup errors must
  // not promise it as a fallback.
  assert.doesNotMatch(popup, /اللصق اليدوي/);
  const urls = popup.match(/https:\/\/[^\s"'`]+/g) ?? [];
  assert.deepEqual(urls, ["https://business.balady.gov.sa/"]);
});

test("hostname gate accepts Balady only", () => {
  assert.equal(isBaladyHostname("balady.gov.sa"), true);
  assert.equal(isBaladyHostname("apps.balady.gov.sa"), true);
  assert.equal(isBaladyHostname("BALADY.GOV.SA"), true);
  assert.equal(isBaladyHostname("evilbalady.gov.sa"), false);
  assert.equal(isBaladyHostname("balady.gov.sa.evil.example"), false);
  assert.equal(isBaladyHostname("os.basoul.net"), false);
  assert.equal(isBaladyHostname(""), false);
});

test("serialized page function extracts synthetic list rows only", () => {
  // chrome.scripting serializes the function into the tab: prove it is
  // self-contained by reviving it from source with only `document`.
  const revived = new Function(
    "document",
    `return (${collectBaladyRowsFromPage.toString()})();`,
  );
  const rows = revived(parseHtml(SYNTHETIC_LIST));
  assert.deepEqual(rows, [
    { requestNumber: "900000201", rawStatus: "معادة للمكتب", serviceName: "رخصة بناء", beneficiaryName: "مالك تجريبي" },
    { requestNumber: "900000202", rawStatus: "عند الأمانة", serviceName: "رخصة بناء", beneficiaryName: "مالك آخر" },
    { requestNumber: "900000203", rawStatus: "قيد الدراسة", serviceName: "تعديل رخصة", beneficiaryName: "مالك ثالث" },
    { requestNumber: "900000204", rawStatus: "معتمدة بانتظار السداد" },
  ]);
  assert.doesNotMatch(JSON.stringify(rows), /0500000000/);
});

test("extension rows flow through the same parser, matcher and review", () => {
  globalThis.document = parseHtml(SYNTHETIC_LIST);
  let rows;
  try {
    rows = collectBaladyRowsFromPage();
  } finally {
    delete globalThis.document;
  }
  const text = decodeBaladyAssistantHash(encodeBaladyAssistantHash(rows));
  const parsed = parseBaladySessionPaste(text);
  const review = buildBaladySyncReview(parsed, [
    { id: "t1", organization_id: "org1", authority: "balady", request_number: "900000201", status: "at_municipality", owner_name: "تجريبي" },
    { id: "t3", organization_id: "org1", authority: "balady", request_number: "900000203", status: "in_office", owner_name: "تجريبي" },
  ], "org1");
  const byNumber = Object.fromEntries(review.map((item) => [item.requestNumber, item.kind]));
  assert.equal(byNumber["900000201"], "changed");
  assert.equal(byNumber["900000203"], "unknown_status"); // never guessed
  assert.equal(byNumber["900000202"], "new_transaction");
});

test("store zip bundles the package deterministically and safely", () => {
  const entries = [
    { name: "basoul-balady-extension/manifest.json", data: "{\"a\":1}" },
    { name: "basoul-balady-extension/popup.html", data: new TextEncoder().encode("<p>مرحبا</p>") },
  ];
  const zip = buildStoreZip(entries);
  assert.deepEqual(buildStoreZip(entries), zip); // deterministic
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50); // local header
  // End-of-central-directory record is the last 22 bytes.
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2);
  const text = new TextDecoder().decode(zip);
  assert.match(text, /basoul-balady-extension\/manifest\.json/);
  assert.match(text, /مرحبا/);
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  assert.throws(() => buildStoreZip([{ name: "../evil.txt", data: "x" }]));
  assert.throws(() => buildStoreZip([{ name: "/abs.txt", data: "x" }]));
});

test("OS tab offers the download, illustrated install and honest limits", async () => {
  const view = await readFile(
    new URL("../features/government-transactions/government-transactions-view.tsx", import.meta.url),
    "utf8",
  );
  assert.match(view, /تنزيل حزمة الإضافة/);
  assert.match(view, /chrome:\/\/extensions/);
  assert.match(view, /وضع المطور/);
  assert.match(view, /تحميل غير مضغوط/);
  assert.match(view, /downloadExtensionPackage/);
  assert.match(view, /window\.open\(BALADY_PORTAL_URL/);
  assert.match(view, /اسم العميل\/المستفيد/);
  assert.match(view, /دفعة\s+مزامنة مستقلة/);
  assert.match(view, /استورد ملف تصدير بلدي/);
});
