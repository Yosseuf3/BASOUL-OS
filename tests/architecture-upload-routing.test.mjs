import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  classifyArchitectureUpload,
  validateArchitectureUpload,
} from '../features/architecture/upload-routing.mjs'

test('CAD entry accepts DWG/DXF even with empty or generic MIME types', () => {
  for (const file of [
    { name: 'plan.dwg', type: '' },
    { name: 'PLAN.DXF', type: 'application/octet-stream' },
    { name: 'normalized.json', type: 'application/json' },
  ]) {
    assert.equal(validateArchitectureUpload(file, 'cad').ok, true, file.name)
  }
})

test('PDF entry accepts PDF and plan images even with empty MIME type', () => {
  for (const file of [
    { name: 'plan.pdf', type: '' },
    { name: 'PLAN.PDF', type: 'application/pdf' },
    { name: 'plan.png', type: 'image/png' },
    { name: 'plan.jpg', type: '' },
    { name: 'plan.webp', type: 'image/webp' },
  ]) {
    assert.equal(validateArchitectureUpload(file, 'pdf-image').ok, true, file.name)
  }
})

test('PDF in the CAD entry is refused locally and directed to the PDF section', () => {
  const result = validateArchitectureUpload({ name: 'plan.pdf', type: 'application/pdf' }, 'cad')
  assert.equal(result.ok, false)
  assert.match(result.messageAr, /رفع PDF ومراجعته/)
  assert.match(result.messageAr, /DWG\/DXF فقط/)
  assert.match(result.messageAr, /لم يُرسل الملف/)
  assert.doesNotMatch(result.messageAr, /architecture\.cad|JSON|\{/)
})

test('DWG/DXF in the PDF entry is refused locally and directed to the CAD entry', () => {
  for (const name of ['plan.dwg', 'plan.dxf']) {
    const result = validateArchitectureUpload({ name, type: '' }, 'pdf-image')
    assert.equal(result.ok, false, name)
    assert.match(result.messageAr, /رفع DWG أو DXF/)
    assert.match(result.messageAr, /لم يُرسل الملف/)
  }
})

test('unsupported files get a friendly list of accepted formats per entry', () => {
  const cad = validateArchitectureUpload({ name: 'notes.txt', type: 'text/plain' }, 'cad')
  assert.equal(cad.ok, false)
  assert.match(cad.messageAr, /DWG وDXF/)
  assert.match(cad.messageAr, /رفع PDF ومراجعته/)
  const pdf = validateArchitectureUpload({ name: 'archive.zip', type: 'application/zip' }, 'pdf-image')
  assert.equal(pdf.ok, false)
  assert.match(pdf.messageAr, /PDF وPNG وJPG وWebP/)
  assert.match(pdf.messageAr, /رفع DWG أو DXF/)
})

test('classification falls back to MIME only when the extension is unknown', () => {
  assert.equal(classifyArchitectureUpload({ name: 'plan', type: 'application/pdf' }).kind, 'pdf')
  assert.equal(classifyArchitectureUpload({ name: 'plan.pdf', type: 'image/png' }).kind, 'pdf')
  assert.equal(classifyArchitectureUpload({ name: 'plan.dwg', type: 'application/pdf' }).kind, 'cad')
  assert.equal(classifyArchitectureUpload({ name: '', type: '' }).kind, 'unsupported')
})

test('the /architecture page wires both entries side by side', async () => {
  const page = await readFile(new URL('../app/architecture/page.tsx', import.meta.url), 'utf8')
  assert.match(page, /CadReviewPanel/)
  assert.match(page, /PdfImageReviewView/)
  assert.match(page, /id="architecture-cad-upload"/)
  assert.match(page, /id="architecture-pdf-upload"/)
  assert.match(page, /رفع PDF ومراجعته/)
  assert.match(page, /رفع DWG أو DXF/)
})

test('both panels validate through the shared routing before any processing', async () => {
  const cad = await readFile(new URL('../features/architecture/cad-review-panel.tsx', import.meta.url), 'utf8')
  const pdf = await readFile(new URL('../features/architecture/pdf-image-review-view-source.tsx', import.meta.url), 'utf8')
  assert.match(cad, /validateArchitectureUpload\(file, 'cad'\)/)
  assert.ok(cad.indexOf("validateArchitectureUpload(file, 'cad')") < cad.indexOf('/api/architecture/cad/ingest'))
  assert.match(pdf, /validateArchitectureUpload\(selected, "pdf-image"\)/)
  assert.ok(pdf.indexOf('validateArchitectureUpload(selected, "pdf-image")') < pdf.indexOf('inspectDrawing(selected'))
})
