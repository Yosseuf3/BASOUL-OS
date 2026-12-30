// Balady export XLSX reader — no dependency, owner-present only.
//
// The owner can export «كل الطلبات» from Balady Business (columns:
// رقم الطلب، الخدمة، المدينة، اسم المستفيد، حالة الطلب، تاريخ الطلب)
// and drop the file here; it feeds the SAME parser/matcher/human
// «ما تغيّر» review as the extension. This module only unzips the
// workbook in the browser (DecompressionStream) and flattens the
// first sheet to CSV text — nothing is uploaded anywhere, nothing is
// saved before the human confirms each item in review.

function readZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory: scan back for the signature.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("الملف ليس XLSX صالحاً.");
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const entries = new Map();
  const decoder = new TextDecoder();
  for (let n = 0; n < count; n += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    entries.set(name, {
      method,
      data: bytes.subarray(dataStart, dataStart + compressedSize),
    });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function inflate(entry) {
  if (entry.method === 0) return entry.data;
  if (entry.method !== 8) throw new Error("طريقة ضغط غير مدعومة في ملف XLSX.");
  const stream = new Blob([entry.data]).stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function decodeXml(text) {
  return String(text)
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, "&");
}

function sharedStrings(xml) {
  if (!xml) return [];
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((si) =>
    [...si[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)]
      .map((t) => decodeXml(t[1])).join(""));
}

function columnIndex(ref) {
  const letters = String(ref).match(/^[A-Z]+/)?.[0] ?? "";
  let index = 0;
  for (const ch of letters) index = index * 26 + (ch.charCodeAt(0) - 64);
  return index - 1;
}

/** Flatten the first worksheet of an XLSX ArrayBuffer to CSV text. */
export async function baladyXlsxToCsv(buffer) {
  const bytes = new Uint8Array(buffer);
  const entries = readZipEntries(bytes);
  const decoder = new TextDecoder();
  const readText = async (name) => {
    const entry = entries.get(name);
    return entry ? decoder.decode(await inflate(entry)) : null;
  };
  const strings = sharedStrings(await readText("xl/sharedStrings.xml"));
  const sheetName = [...entries.keys()]
    .filter((name) => /^xl\/worksheets\/sheet\d+\.xml$/.test(name))
    .sort()[0];
  if (!sheetName) throw new Error("لا ورقة بيانات في ملف XLSX.");
  const sheet = await readText(sheetName);
  const rows = [];
  for (const rowMatch of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = [];
    for (const cellMatch of rowMatch[1].matchAll(/<c\s+([^>]*)>([\s\S]*?)<\/c>|<c\s+([^>]*)\/>/g)) {
      const attrs = cellMatch[1] ?? cellMatch[3] ?? "";
      const body = cellMatch[2] ?? "";
      const ref = attrs.match(/r="([A-Z]+\d+)"/)?.[1] ?? "";
      const type = attrs.match(/t="([^"]+)"/)?.[1] ?? "";
      let value = "";
      const inline = body.match(/<is>([\s\S]*?)<\/is>/);
      const raw = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      if (inline) {
        value = [...inline[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)]
          .map((t) => decodeXml(t[1])).join("");
      } else if (raw !== undefined) {
        value = type === "s" ? (strings[Number(raw)] ?? "") : decodeXml(raw);
      }
      const index = ref ? columnIndex(ref) : cells.length;
      while (cells.length < index) cells.push("");
      cells[index] = value;
    }
    if (cells.some((c) => String(c).trim() !== "")) rows.push(cells);
  }
  const escape = (value) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(escape).join(",")).join("\n");
}
