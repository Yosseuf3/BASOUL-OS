import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { buildPdfCadDocument } from '../features/architecture/pdf-scene-bridge.mjs'

// Synthetic confirmed plan in pdf_points: 100pt = 1m, wall thickness 20pt.
// 12x9m shell, partitions at x=4 and x=8, cross walls, a 0.9m door gap in
// the bottom wall and a 1.5m window gap in the top wall.
const pt = (x, y) => ({ x: x * 100, y: y * 100 })
let seq = 0
const wall = (a, b, overrides = {}) => ({
  id: `w${++seq}`,
  drawing_id: 'drawing-1',
  element_type: 'wall',
  label: `جدار متجهي ${seq}`,
  geometry: { kind: 'paired_lines_v2', coordinateSystem: 'pdf_points', orientation: a[1] === b[1] ? 'horizontal' : 'vertical', thickness: 20, centerline: { start: pt(...a), end: pt(...b) } },
  confidence_score: 80,
  source: 'automatic',
  status: 'confirmed',
  ...overrides,
})
const opening = (label, a, b, overrides = {}) => ({
  id: `o${++seq}`,
  drawing_id: 'drawing-1',
  element_type: 'opening',
  label,
  geometry: { kind: 'wall_gap_v2', coordinateSystem: 'pdf_points', start: pt(...a), end: pt(...b), width: Math.abs(b[0] - a[0]) * 100 },
  confidence_score: 62,
  source: 'automatic',
  status: 'corrected',
  ...overrides,
})
function confirmedPlan() {
  seq = 0
  return [
    wall([0, 0], [5.5, 0]), wall([6.4, 0], [12, 0]), // bottom, door gap 5.5-6.4
    wall([0, 9], [2, 9]), wall([3.5, 9], [12, 9]), // top, window gap 2-3.5
    wall([0, 0], [0, 9]), wall([12, 0], [12, 9]),
    wall([4, 0], [4, 9]), wall([8, 0], [8, 9]),
    wall([4, 4.5], [8, 4.5]), wall([0, 6], [4, 6]), wall([8, 3], [12, 3]),
    opening('باب المدخل', [5.5, 0], [6.4, 0]),
    opening('نافذة المجلس', [2, 9], [3.5, 9]),
    {
      id: 'room-1', drawing_id: 'drawing-1', element_type: 'room', label: 'مجلس',
      geometry: { kind: 'pdf_text_v2', coordinateSystem: 'pdf_points', x: 200, y: 750 },
      confidence_score: 70, source: 'automatic', status: 'confirmed',
    },
    {
      id: 'dim-1', drawing_id: 'drawing-1', element_type: 'dimension', label: '12.00 m',
      geometry: { kind: 'pdf_text_v2' }, confidence_score: 74, source: 'automatic', status: 'confirmed',
    },
  ]
}
const build = (elements, overrides = {}) => buildPdfCadDocument({
  elements, drawingId: 'drawing-1', filename: 'plan.pdf', page: 1, pageCount: 1, metersPerUnit: 0.01, ...overrides,
})

test('confirmed PDF elements become a basoul.cad.v1 metre document for Floor Graph/Pascal', () => {
  const result = build(confirmedPlan())
  assert.deepEqual(result.reasons, [])
  assert.equal(result.document.schema, 'basoul.cad.v1')
  assert.equal(result.document.source.format, 'pdf')
  assert.equal(result.document.units, 'meter')
  const walls = result.document.entities.filter((e) => e.layer === 'wall')
  const doors = result.document.entities.filter((e) => e.layer === 'door')
  const windows = result.document.entities.filter((e) => e.layer === 'window')
  const rooms = result.document.entities.filter((e) => e.layer === 'room')
  assert.equal(doors.length, 1)
  assert.equal(windows.length, 1)
  assert.equal(rooms.length, 1)
  assert.equal(rooms[0].text, 'مجلس')
  // Flanking segments stitch across each confirmed opening into one host
  // wall: 11 wall elements -> 9 host walls, originals kept in provenance.
  assert.equal(result.counts.wallElements, 11)
  assert.equal(walls.length, 9)
  const stitched = walls.filter((e) => e.metadata.pdfStitchedAcrossOpeningId)
  assert.equal(stitched.length, 2)
  assert.ok(stitched.every((e) => e.metadata.pdfElementIds.length === 2))
  // Door insert sits in the gap, width carried via insertBounds.
  assert.ok(Math.abs(doors[0].insert.x - 5.95) < 1e-9)
  assert.ok(Math.abs(doors[0].metadata.pdfOpeningWidthMeters - 0.9) < 1e-9)
  const bounds = doors[0].metadata.insertBounds
  assert.ok(Math.abs((bounds.max.x - bounds.min.x) - 0.9) < 1e-9)
  // Every materialized element carries confidence + source + status.
  for (const entity of result.document.entities) {
    assert.equal(typeof entity.metadata.pdfConfidenceScore, 'number')
    assert.ok(entity.metadata.pdfSource)
    assert.ok(['confirmed', 'corrected'].includes(entity.metadata.pdfStatus))
  }
  const doorProvenance = result.provenance.find((p) => p.materialized === 'door')
  assert.equal(doorProvenance.confidenceScore, 62)
  assert.equal(doorProvenance.status, 'corrected')
  // Dimension is retained in provenance, never materialized as geometry.
  assert.equal(result.provenance.find((p) => p.elementId === 'dim-1').materialized, null)
})

test('gate stops without explicit scale calibration', () => {
  const result = build(confirmedPlan(), { metersPerUnit: null })
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'scale-calibration-missing'))
})

test('gate stops on implausible scale (thickness/extent sanity)', () => {
  const result = build(confirmedPlan(), { metersPerUnit: 1 })
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'wall-thickness-implausible' || r.code === 'plan-extent-implausible'))
})

test('unclassified confirmed opening stops the build instead of guessing door/window', () => {
  const elements = confirmedPlan()
  elements.find((e) => e.element_type === 'opening').label = 'فتحة متجهية 1'
  const result = build(elements)
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'opening-kind-unclassified'))
})

test('detected/rejected elements are excluded, never materialized', () => {
  const elements = confirmedPlan()
  elements.push(wall([0, 1], [12, 1], { status: 'detected' }))
  elements.push(opening('باب مرفوض', [9, 0], [9.9, 0], { status: 'rejected' }))
  const result = build(elements)
  assert.deepEqual(result.reasons, [])
  assert.equal(result.counts.excludedUnconfirmed, 2)
  assert.equal(result.counts.doors, 1)
  assert.ok(!result.document.entities.some((e) => e.metadata.pdfStatus === 'detected'))
})

test('confirmed opening with no host wall stops the build', () => {
  const elements = confirmedPlan()
  elements.push(opening('باب عائم', [5.5, 7.5], [6.4, 7.5]))
  const result = build(elements)
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'opening-unhosted'))
})

test('multi-page drawing: page-less vector geometry stops instead of guessing the page', () => {
  const result = build(confirmedPlan(), { pageCount: 3 })
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'element-page-unknown-multipage'))
})

test('no confirmed walls stops the build', () => {
  const result = build(confirmedPlan().filter((e) => e.element_type !== 'wall'))
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'no-confirmed-walls' || r.code === 'opening-unhosted'))
})

test('normalized vision bboxes build in their own coordinate system with y flipped', () => {
  seq = 0
  const bboxWall = (x, y, width, height) => ({
    id: `bw${++seq}`, drawing_id: 'drawing-1', element_type: 'wall', label: `جدار ${seq}`,
    geometry: { kind: 'vision_bbox_v2', coordinateSystem: 'normalized_0_1000', page: 1, x, y, width, height },
    confidence_score: 75, source: 'automatic', status: 'confirmed',
  })
  // 10x8m at 0.01 m/unit: shell + one partition, door bbox on bottom wall.
  const elements = [
    bboxWall(0, 980, 1000, 20), bboxWall(0, 0, 1000, 20),
    bboxWall(0, 0, 20, 1000), bboxWall(980, 0, 20, 1000),
    bboxWall(490, 0, 20, 1000),
    {
      id: 'bd1', drawing_id: 'drawing-1', element_type: 'opening', label: 'باب',
      geometry: { kind: 'vision_bbox_v2', coordinateSystem: 'normalized_0_1000', page: 1, x: 200, y: 975, width: 90, height: 30 },
      confidence_score: 70, source: 'automatic', status: 'confirmed',
    },
  ]
  const result = build(elements)
  assert.deepEqual(result.reasons, [])
  assert.equal(result.coordinateSystem, 'normalized_0_1000')
  const door = result.document.entities.find((e) => e.layer === 'door')
  assert.ok(door.insert.y < 1) // bottom of page (y-down 975) -> low plan y
})

test('mixed coordinate systems stop the build', () => {
  const elements = confirmedPlan()
  elements.push({
    id: 'bw-x', drawing_id: 'drawing-1', element_type: 'wall', label: 'جدار رؤية',
    geometry: { kind: 'vision_bbox_v2', coordinateSystem: 'normalized_0_1000', page: 1, x: 0, y: 0, width: 500, height: 20 },
    confidence_score: 70, source: 'automatic', status: 'confirmed',
  })
  const result = build(elements)
  assert.equal(result.document, null)
  assert.ok(result.reasons.some((r) => r.code === 'mixed-coordinate-systems'))
})

test('PDF scene wrapper reuses the DWG Floor Graph gate and Pascal builder unchanged', async () => {
  const wrapper = await readFile(new URL('../features/architecture/pdf-pascal-scene.ts', import.meta.url), 'utf8')
  assert.match(wrapper, /buildPascalSceneFromCad\(document\)/)
  assert.match(wrapper, /floor-graph-gate/)
  assert.match(wrapper, /pdf-pascal-confirmed-v1/)
  assert.match(wrapper, /pdfElementProvenance/)
  assert.match(wrapper, /scene: null/)
  const adapter = await readFile(new URL('../features/architecture/pascal-adapter.ts', import.meta.url), 'utf8')
  assert.match(adapter, /pdf-pascal-/)
  assert.match(adapter, /cadGeometryReady === true/)
  const viewer = await readFile(new URL('../features/architecture/pascal-runtime-viewer.tsx', import.meta.url), 'utf8')
  assert.match(viewer, /PDF CONFIRMED ELEMENTS · GATE VERIFIED/)
  assert.match(viewer, /CAD PROVENANCE · VERIFIED/)
  const floorGraph = await readFile(new URL('../packages/cad-ingestion/src/floor-graph.ts', import.meta.url), 'utf8')
  // Interior faces walk clockwise: gate must compare |area|, thresholds unchanged.
  assert.match(floorGraph, /Math\.abs\(area\) > scale\.minRoomArea/)
  assert.match(floorGraph, /wallSegments=.*< 12/)
  assert.match(floorGraph, /hostRatio=.*< 0\.45/)
  const ui = await readFile(new URL('../features/architecture/pdf-image-review-view-source.tsx', import.meta.url), 'utf8')
  assert.match(ui, /buildPascalSceneFromPdfElements/)
  assert.match(ui, /PascalRuntimeViewer/)
  assert.match(ui, /pdfScaleMetersPer100/)
})
