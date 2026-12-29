/**
 * PDF confirmed-elements bridge (clean-room, BASOUL-owned).
 *
 * Converts human-confirmed/corrected PDF plan elements
 * (architectural_plan_elements rows) into the same NormalizedCadDocument
 * contract (`basoul.cad.v1`, metres) that the DWG/DXF path feeds into
 * Floor Graph -> geometry gate -> Pascal materialization. Nothing is
 * invented: detected/rejected elements are excluded, an opening whose
 * door/window kind is not explicit in its confirmed label stops the
 * build, a missing scale calibration stops the build, and geometry
 * that cannot be hosted on a confirmed wall stops the build. The
 * existing CAD gate thresholds are NOT weakened for PDF; small or
 * incomplete plans fail that gate with its reasons surfaced verbatim.
 *
 * Supported confirmed geometry, exactly as produced by the existing
 * PDF extraction (supabase/functions/architectural-analyze-v2):
 * - wall:    geometry.coordinateSystem "pdf_points" with
 *            geometry.centerline {start,end} and geometry.thickness (pt),
 *            or "normalized_0_1000" vision bbox {x,y,width,height}
 *            (centreline = long bbox axis, thickness = short axis).
 * - opening: "pdf_points" {start,end,width} gap segment, or
 *            "normalized_0_1000" bbox. Kind must be explicit in the
 *            confirmed label (باب/door or نافذة/window).
 * - room:    label seed only when its position is in the same
 *            coordinate system as the walls; otherwise it is reported
 *            as not materialized, never placed by guessing.
 * - label/dimension: retained in provenance, not materialized as 3D.
 *
 * Scale is an explicit human calibration (metres per coordinate unit);
 * PDF extraction carries no trustworthy scale, so none is assumed.
 * Plausibility checks (plan extent, median wall thickness, opening
 * widths) stop the build when the calibration looks wrong.
 */

const CONFIRMED = new Set(['confirmed', 'corrected'])
const DOOR_LABEL = /باب|أبواب|ابواب|\bdoor\b/i
const WINDOW_LABEL = /نافذ|نوافذ|\bwindow\b/i
const HOST_TOLERANCE_M = 0.6 // mirrors Floor Graph host tolerance (metres)
const STITCH_TOLERANCE_M = 0.15

const finite = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const point = (value) => {
  if (!value || typeof value !== 'object') return null
  const x = finite(value.x)
  const y = finite(value.y)
  return x == null || y == null ? null : { x, y }
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const median = (values) => {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}
function pointSegmentDistance(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq <= 1e-12) return dist(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy })
}

/** Raw (unscaled) wall centreline + thickness in coordinate units. */
function wallGeometry(element) {
  const g = element.geometry ?? {}
  if (g.coordinateSystem === 'pdf_points') {
    const centerline = g.centerline && typeof g.centerline === 'object' ? g.centerline : g
    const start = point(centerline.start)
    const end = point(centerline.end)
    if (!start || !end) return { error: 'wall-missing-centerline' }
    return { system: 'pdf_points', a: start, b: end, thicknessUnits: finite(g.thickness) }
  }
  if (g.coordinateSystem === 'normalized_0_1000') {
    const x = finite(g.x); const y = finite(g.y); const w = finite(g.width); const h = finite(g.height)
    if (x == null || y == null || w == null || h == null || w <= 0 || h <= 0) return { error: 'wall-missing-bbox' }
    if (Math.max(w, h) < 2 * Math.min(w, h)) return { error: 'wall-bbox-orientation-ambiguous' }
    // Vision bboxes are y-down; plan coordinates are y-up.
    const cy = 1000 - (y + h / 2)
    const cx = x + w / 2
    if (w >= h) return { system: 'normalized_0_1000', a: { x, y: cy }, b: { x: x + w, y: cy }, thicknessUnits: h }
    return { system: 'normalized_0_1000', a: { x: cx, y: 1000 - y }, b: { x: cx, y: 1000 - (y + h) }, thicknessUnits: w }
  }
  return { error: 'wall-unknown-coordinate-system' }
}

/** Raw (unscaled) opening segment in coordinate units. */
function openingGeometry(element) {
  const g = element.geometry ?? {}
  if (g.coordinateSystem === 'pdf_points') {
    const start = point(g.start)
    const end = point(g.end)
    if (!start || !end) return { error: 'opening-missing-segment' }
    return { system: 'pdf_points', a: start, b: end }
  }
  if (g.coordinateSystem === 'normalized_0_1000') {
    const x = finite(g.x); const y = finite(g.y); const w = finite(g.width); const h = finite(g.height)
    if (x == null || y == null || w == null || h == null || w <= 0 || h <= 0) return { error: 'opening-missing-bbox' }
    const cy = 1000 - (y + h / 2)
    const cx = x + w / 2
    if (w >= h) return { system: 'normalized_0_1000', a: { x, y: cy }, b: { x: x + w, y: cy } }
    return { system: 'normalized_0_1000', a: { x: cx, y: 1000 - y }, b: { x: cx, y: 1000 - (y + h) } }
  }
  return { error: 'opening-unknown-coordinate-system' }
}

/** Room label seed in raw units, or null when not placeable. */
function roomSeed(element, system) {
  const g = element.geometry ?? {}
  if (g.coordinateSystem !== system) return null
  if (system === 'pdf_points') {
    const x = finite(g.x); const y = finite(g.y)
    return x == null || y == null ? null : { x, y }
  }
  const x = finite(g.x); const y = finite(g.y); const w = finite(g.width); const h = finite(g.height)
  if (x == null || y == null) return null
  return { x: x + (w ?? 0) / 2, y: 1000 - (y + (h ?? 0) / 2) }
}

export function buildPdfCadDocument(input) {
  const elements = Array.isArray(input?.elements) ? input.elements : []
  const drawingId = input?.drawingId ?? ''
  const page = finite(input?.page) ?? 1
  const pageCount = finite(input?.pageCount)
  const metersPerUnit = finite(input?.metersPerUnit)
  const reasons = []
  const warnings = []
  const provenance = []
  const reason = (code, message, elementId) => reasons.push({ code, message, elementId: elementId ?? null })
  const warn = (code, message, elementId) => warnings.push({ code, message, elementId: elementId ?? null })

  if (!drawingId) reason('drawing-missing', 'اختر مخطط PDF قبل بناء المشهد ثلاثي الأبعاد.')
  if (metersPerUnit == null || metersPerUnit <= 0) {
    reason('scale-calibration-missing', 'معايرة المقياس مطلوبة: أدخل كم مترًا يقابل وحدة إحداثيات PDF؛ لا يُفترض مقياس صامتًا.')
  }

  const confirmed = []
  let excludedUnconfirmed = 0
  let excludedOtherPage = 0
  for (const element of elements) {
    if (!element || element.drawing_id !== drawingId) continue
    if (!CONFIRMED.has(element.status)) { excludedUnconfirmed += 1; continue }
    const elementPage = finite(element.geometry?.page)
    if (elementPage != null && elementPage !== page) { excludedOtherPage += 1; continue }
    if (elementPage == null && pageCount != null && pageCount > 1 && (element.element_type === 'wall' || element.element_type === 'opening')) {
      reason('element-page-unknown-multipage', `العنصر «${element.label}» بلا رقم صفحة والمخطط متعدد الصفحات؛ لا يمكن نسبته لصفحة دون تخمين.`, element.id)
      continue
    }
    confirmed.push(element)
  }
  if (excludedUnconfirmed) warn('unconfirmed-excluded', `استُبعد ${excludedUnconfirmed} عنصر غير مؤكد بشريًا (detected/rejected) من البناء.`)
  if (excludedOtherPage) warn('other-page-excluded', `استُبعد ${excludedOtherPage} عنصر مؤكد من صفحات أخرى؛ البناء لصفحة واحدة (${page}).`)

  const scale = metersPerUnit != null && metersPerUnit > 0 ? metersPerUnit : null
  const toMeters = (p) => ({ x: p.x * scale, y: p.y * scale })

  const walls = []
  const openings = []
  const rooms = []
  const systems = new Set()
  const annotationCounts = { label: 0, dimension: 0 }

  for (const element of confirmed) {
    const entry = {
      elementId: element.id,
      elementType: element.element_type,
      label: element.label,
      status: element.status,
      source: element.source,
      confidenceScore: finite(element.confidence_score),
      geometryKind: typeof element.geometry?.kind === 'string' ? element.geometry.kind : null,
      coordinateSystem: typeof element.geometry?.coordinateSystem === 'string' ? element.geometry.coordinateSystem : null,
      page: finite(element.geometry?.page),
      materialized: null,
    }
    provenance.push(entry)

    if (element.element_type === 'wall') {
      const geo = wallGeometry(element)
      if (geo.error) { reason(geo.error, `الجدار المؤكد «${element.label}» بلا هندسة قابلة للبناء (${geo.error}).`, element.id); continue }
      systems.add(geo.system)
      if (!scale) continue
      const a = toMeters(geo.a); const b = toMeters(geo.b)
      const length = dist(a, b)
      if (length < 0.3) { reason('wall-too-short', `الجدار «${element.label}» طوله ${length.toFixed(2)}م بعد المعايرة؛ تحقق من المقياس أو العنصر.`, element.id); continue }
      walls.push({
        entityId: `pdf:${element.id}`,
        elementIds: [element.id],
        a, b,
        thicknessMeters: geo.thicknessUnits == null ? null : geo.thicknessUnits * scale,
        entry,
      })
      entry.materialized = 'wall'
    } else if (element.element_type === 'opening') {
      const isDoor = DOOR_LABEL.test(element.label ?? '')
      const isWindow = WINDOW_LABEL.test(element.label ?? '')
      if (isDoor === isWindow) {
        reason('opening-kind-unclassified', `الفتحة المؤكدة «${element.label}» غير مصنفة بابًا أو نافذة صراحة؛ صحّح اسمها (باب/نافذة) قبل البناء، لن يُخمَّن نوعها.`, element.id)
        continue
      }
      const geo = openingGeometry(element)
      if (geo.error) { reason(geo.error, `الفتحة المؤكدة «${element.label}» بلا هندسة قابلة للبناء (${geo.error}).`, element.id); continue }
      systems.add(geo.system)
      if (!scale) continue
      const a = toMeters(geo.a); const b = toMeters(geo.b)
      const width = dist(a, b)
      const kind = isDoor ? 'door' : 'window'
      const [minW, maxW] = kind === 'door' ? [0.4, 3] : [0.3, 4]
      if (width < minW || width > maxW) {
        reason('opening-width-implausible', `عرض «${element.label}» ${width.toFixed(2)}م بعد المعايرة خارج النطاق المعقول (${minW}–${maxW}م)؛ تحقق من المقياس.`, element.id)
        continue
      }
      openings.push({ element, kind, a, b, center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, width, entry })
      entry.materialized = kind
    } else if (element.element_type === 'room') {
      rooms.push({ element, entry })
    } else if (element.element_type === 'label' || element.element_type === 'dimension') {
      annotationCounts[element.element_type] += 1
    } else {
      warn('element-type-not-materialized', `العنصر «${element.label}» من نوع غير قابل للتجسيد ثلاثي الأبعاد؛ بقي في سجل المصدر فقط.`, element.id)
    }
  }

  if (systems.size > 1) {
    reason('mixed-coordinate-systems', 'الجدران/الفتحات المؤكدة مختلطة أنظمة الإحداثيات (pdf_points وnormalized_0_1000)؛ لا يمكن دمجها دون أبعاد صفحة موثقة.')
  }
  const system = systems.size === 1 ? [...systems][0] : null

  if (!walls.length && scale) reason('no-confirmed-walls', 'لا جدران مؤكدة بهندسة قابلة للبناء في هذه الصفحة؛ أكّد الجدران أولًا.')

  // Duplicate confirmed centrelines would double-materialize one wall.
  const seenWalls = new Map()
  for (const wall of walls) {
    const key = [wall.a, wall.b].map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).sort().join('|')
    if (seenWalls.has(key)) {
      reason('duplicate-wall', `جداران مؤكدان متطابقان هندسيًا (${seenWalls.get(key)} و${wall.elementIds[0]})؛ استبعد التكرار قبل البناء.`, wall.elementIds[0])
    } else seenWalls.set(key, wall.elementIds[0])
  }

  if (walls.length) {
    const xs = walls.flatMap((w) => [w.a.x, w.b.x])
    const ys = walls.flatMap((w) => [w.a.y, w.b.y])
    const spanX = Math.max(...xs) - Math.min(...xs)
    const spanY = Math.max(...ys) - Math.min(...ys)
    if (spanX < 2 || spanY < 2 || spanX > 250 || spanY > 250) {
      reason('plan-extent-implausible', `امتداد المخطط بعد المعايرة ${spanX.toFixed(1)}×${spanY.toFixed(1)}م غير معقول؛ تحقق من معايرة المقياس.`)
    }
    const thicknesses = walls.map((w) => w.thicknessMeters).filter((v) => v != null)
    const medianThickness = median(thicknesses)
    if (medianThickness != null && (medianThickness < 0.05 || medianThickness > 0.8)) {
      reason('wall-thickness-implausible', `وسيط سماكة الجدران بعد المعايرة ${medianThickness.toFixed(2)}م غير معقول (0.05–0.80م)؛ المقياس غالبًا خاطئ.`)
    }
    if (!thicknesses.length) warn('wall-thickness-unknown', 'سماكة الجدران غير مستخرجة؛ سيستخدم مجسّد Pascal سماكته الاحتياطية المعلنة (0.20م) كما في مسار CAD.')
  }

  // Stitch flanking collinear wall segments across a confirmed opening
  // gap into one host wall, mirroring how a DWG wall runs continuously
  // behind its door/window block. Both flank elements and the opening
  // stay in provenance; no wall is created where none was confirmed.
  const stitchedOpenings = []
  for (const opening of openings) {
    const flank = (gapEnd) => {
      let best = null
      for (const wall of walls) {
        for (const [near, far] of [[wall.a, wall.b], [wall.b, wall.a]]) {
          const d = dist(near, gapEnd)
          if (d <= STITCH_TOLERANCE_M && (!best || d < best.d)) best = { wall, near, far, d }
        }
      }
      return best
    }
    const left = flank(opening.a)
    const right = flank(opening.b)
    if (!left || !right || left.wall === right.wall) continue
    if (pointSegmentDistance(opening.center, left.far, right.far) > 0.1) continue
    const merged = {
      entityId: `pdf:merged:${[...left.wall.elementIds, ...right.wall.elementIds].join('+')}`,
      elementIds: [...left.wall.elementIds, ...right.wall.elementIds],
      a: left.far,
      b: right.far,
      thicknessMeters: median([left.wall.thicknessMeters, right.wall.thicknessMeters].filter((v) => v != null)),
      entry: left.wall.entry,
      stitchedAcrossOpeningId: opening.element.id,
    }
    walls.splice(walls.indexOf(left.wall), 1)
    walls.splice(walls.indexOf(right.wall), 1)
    walls.push(merged)
    stitchedOpenings.push(opening.element.id)
  }
  if (stitchedOpenings.length) {
    warn('walls-stitched-across-openings', `وُصلت جدران مؤكدة متقابلة عبر ${stitchedOpenings.length} فتحة مؤكدة لتكوين جدار مضيف واحد (كما يجري جدار DWG خلف الباب/النافذة)؛ العناصر الأصلية محفوظة في سجل المصدر.`)
  }

  for (const opening of openings) {
    const nearest = walls.length ? Math.min(...walls.map((w) => pointSegmentDistance(opening.center, w.a, w.b))) : Infinity
    if (nearest > HOST_TOLERANCE_M) {
      reason('opening-unhosted', `الفتحة المؤكدة «${opening.element.label}» تبعد ${nearest.toFixed(2)}م عن أقرب جدار مؤكد؛ لن تُبنى عائمة دون جدار مضيف.`, opening.element.id)
    }
  }

  const roomEntities = []
  for (const { element, entry } of rooms) {
    const seedRaw = system && scale ? roomSeed(element, system) : null
    if (!seedRaw) {
      warn('room-label-not-placed', `تسمية الغرفة «${element.label}» بلا موضع في نظام إحداثيات الجدران؛ لم تُوضع في المشهد ولم تُخترع حدودها.`, element.id)
      continue
    }
    roomEntities.push({ element, seed: toMeters(seedRaw) })
    entry.materialized = 'room-label'
  }
  if (annotationCounts.label || annotationCounts.dimension) {
    warn('annotations-not-materialized', `${annotationCounts.label} تسمية و${annotationCounts.dimension} بُعد مؤكد بقيت في سجل المصدر ولم تُجسَّد ثلاثي الأبعاد.`)
  }

  const counts = {
    confirmed: confirmed.length,
    walls: walls.length,
    wallElements: walls.reduce((sum, w) => sum + w.elementIds.length, 0),
    doors: openings.filter((o) => o.kind === 'door').length,
    windows: openings.filter((o) => o.kind === 'window').length,
    roomLabelsPlaced: roomEntities.length,
    excludedUnconfirmed,
    excludedOtherPage,
  }

  if (reasons.length) return { document: null, reasons, warnings, provenance, counts, coordinateSystem: system }

  const metaFor = (element) => ({
    pdfElementId: element.id,
    pdfLabel: element.label,
    pdfStatus: element.status,
    pdfSource: element.source,
    pdfConfidenceScore: finite(element.confidence_score),
    pdfGeometryKind: typeof element.geometry?.kind === 'string' ? element.geometry.kind : null,
    pdfCoordinateSystem: system,
    pdfPage: page,
  })
  const elementById = new Map(confirmed.map((e) => [e.id, e]))

  const entities = []
  for (const wall of walls) {
    const first = elementById.get(wall.elementIds[0])
    entities.push({
      id: wall.entityId,
      type: 'LINE',
      layer: 'wall',
      points: [wall.a, wall.b],
      metadata: {
        ...metaFor(first),
        pdfElementIds: wall.elementIds,
        pdfThicknessMeters: wall.thicknessMeters,
        ...(wall.stitchedAcrossOpeningId ? { pdfStitchedAcrossOpeningId: wall.stitchedAcrossOpeningId } : {}),
      },
    })
  }
  for (const opening of openings) {
    const ux = (opening.b.x - opening.a.x) / opening.width
    const uy = (opening.b.y - opening.a.y) / opening.width
    const corners = []
    for (const along of [-opening.width / 2, opening.width / 2]) {
      for (const across of [-0.1, 0.1]) {
        corners.push({
          x: opening.center.x + ux * along - uy * across,
          y: opening.center.y + uy * along + ux * across,
        })
      }
    }
    entities.push({
      id: `pdf:${opening.element.id}`,
      type: 'INSERT',
      layer: opening.kind,
      blockName: opening.kind,
      insert: opening.center,
      rotation: (Math.atan2(uy, ux) * 180) / Math.PI,
      points: [opening.a, opening.b],
      metadata: {
        ...metaFor(opening.element),
        pdfOpeningWidthMeters: opening.width,
        insertBounds: {
          min: { x: Math.min(...corners.map((c) => c.x)), y: Math.min(...corners.map((c) => c.y)) },
          max: { x: Math.max(...corners.map((c) => c.x)), y: Math.max(...corners.map((c) => c.y)) },
        },
      },
    })
  }
  for (const { element, seed } of roomEntities) {
    entities.push({
      id: `pdf:${element.id}`,
      type: 'TEXT',
      layer: 'room',
      text: element.label,
      insert: seed,
      metadata: metaFor(element),
    })
  }

  const document = {
    schema: 'basoul.cad.v1',
    source: {
      format: 'pdf',
      filename: input?.filename ?? 'confirmed-pdf-plan',
      converter: 'pdf-confirmed-elements-v1',
    },
    units: 'meter',
    layers: [{ name: 'wall' }, { name: 'door' }, { name: 'window' }, { name: 'room' }],
    blocks: [
      { name: 'door', entityCount: counts.doors },
      { name: 'window', entityCount: counts.windows },
    ],
    entities,
  }
  return { document, reasons, warnings, provenance, counts, coordinateSystem: system }
}
