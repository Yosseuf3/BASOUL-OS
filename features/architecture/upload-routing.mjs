// Single source of truth for which architecture upload entry owns a file.
//
// The /architecture page exposes two entries side by side:
//   - "cad":       DWG/DXF (plus a normalized basoul.cad.v1 JSON document)
//   - "pdf-image": PDF plans and plan images, reviewed by a human before
//                  confirmed elements may build a 3D scene
// A file dropped into the wrong entry must be refused locally with a
// friendly direction to the right entry, never sent to the other
// pipeline to fail there with a raw error code.

const KIND_BY_EXTENSION = new Map([
  ['dwg', 'cad'],
  ['dxf', 'cad'],
  ['json', 'cad-json'],
  ['pdf', 'pdf'],
  ['png', 'image'],
  ['jpg', 'image'],
  ['jpeg', 'image'],
  ['webp', 'image'],
])

const KIND_BY_MIME = new Map([
  ['application/pdf', 'pdf'],
  ['image/png', 'image'],
  ['image/jpeg', 'image'],
  ['image/webp', 'image'],
  ['application/json', 'cad-json'],
  ['image/vnd.dwg', 'cad'],
  ['application/acad', 'cad'],
  ['application/x-acad', 'cad'],
  ['image/x-dwg', 'cad'],
  ['application/dxf', 'cad'],
  ['image/vnd.dxf', 'cad'],
])

export function classifyArchitectureUpload(file) {
  const name = typeof file?.name === 'string' ? file.name.trim() : ''
  const type = typeof file?.type === 'string' ? file.type.trim().toLowerCase() : ''
  const dot = name.lastIndexOf('.')
  const extension = dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
  // A known extension wins: browsers report empty or generic MIME types
  // for DWG/DXF and sometimes for PDF, so MIME alone misroutes real files.
  const kind = KIND_BY_EXTENSION.get(extension) ?? KIND_BY_MIME.get(type) ?? 'unsupported'
  return { kind, extension }
}

const ENTRY_KINDS = {
  cad: new Set(['cad', 'cad-json']),
  'pdf-image': new Set(['pdf', 'image']),
}

function rejection(code, messageAr, messageEn) {
  return { ok: false, code, messageAr, messageEn }
}

export function validateArchitectureUpload(file, entry) {
  const { kind } = classifyArchitectureUpload(file)
  if (ENTRY_KINDS[entry]?.has(kind)) return { ok: true, kind }

  if (entry === 'cad' && (kind === 'pdf' || kind === 'image')) {
    return rejection(
      'architecture.upload.pdf_in_cad_entry',
      'هذا الملف PDF أو صورة، ومدخل CAD مخصص لملفات DWG/DXF فقط. لم يُرسل الملف إلى أي معالجة؛ ارفعه من قسم «رفع PDF ومراجعته» في هذه الصفحة نفسها، حيث تراجع عناصره وتؤكدها قبل بناء 3D.',
      'This is a PDF or image, and the CAD entry only accepts DWG/DXF. Nothing was sent for processing; upload it from the “PDF upload & review” section on this same page, where its elements are reviewed and confirmed before 3D.',
    )
  }
  if (entry === 'pdf-image' && (kind === 'cad' || kind === 'cad-json')) {
    return rejection(
      'architecture.upload.cad_in_pdf_entry',
      'هذا ملف DWG/DXF، وقسم PDF مخصص لملفات PDF وصور المخططات فقط. لم يُرسل الملف إلى أي معالجة؛ ارفعه من مدخل «رفع DWG أو DXF» في هذه الصفحة نفسها.',
      'This is a DWG/DXF file, and the PDF section only accepts PDF plans and plan images. Nothing was sent for processing; upload it from the “Upload DWG or DXF” entry on this same page.',
    )
  }
  if (entry === 'cad') {
    return rejection(
      'architecture.upload.unsupported_in_cad_entry',
      'صيغة الملف غير مدعومة في مدخل CAD. الصيغ المقبولة هنا: DWG وDXF. أما PDF وصور المخططات فلها قسم «رفع PDF ومراجعته» في هذه الصفحة نفسها.',
      'This file type is not supported in the CAD entry. Accepted here: DWG and DXF. PDF plans and plan images belong in the “PDF upload & review” section on this same page.',
    )
  }
  return rejection(
    'architecture.upload.unsupported_in_pdf_entry',
    'صيغة الملف غير مدعومة في قسم PDF. الصيغ المقبولة هنا: PDF وPNG وJPG وWebP. أما DWG وDXF فلها مدخل «رفع DWG أو DXF» في هذه الصفحة نفسها.',
    'This file type is not supported in the PDF section. Accepted here: PDF, PNG, JPG and WebP. DWG and DXF belong in the “Upload DWG or DXF” entry on this same page.',
  )
}
