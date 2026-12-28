import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { computeCameraFraming } from '../features/architecture/camera-framing.mjs'

const viewer = await readFile(new URL('../features/architecture/pascal-runtime-viewer.tsx', import.meta.url), 'utf8')

// TEST.dwg measured with LibreDWG: INSUNITS=6 (metres),
// EXTMIN (2931.24, -145.64), EXTMAX (2957.06, -112.88):
// a 25.8 x 32.8 m building centred ~(2944, -129), far from the origin.
const TEST_BOUNDS = { minX: 2931.24, minY: -145.64, maxX: 2957.06, maxY: -112.88 }

test('framing fills the viewport for the measured TEST.dwg bounds', () => {
  for (const aspect of [0.6, 1, 1.53, 2.67]) {
    const framing = computeCameraFraming(TEST_BOUNDS, aspect, 50)
    // Limiting dimension fills 92% of the half-frame; nothing overflows.
    assert.ok(Math.max(framing.fill.x, framing.fill.y) > 0.85, `aspect ${aspect} fill ${JSON.stringify(framing.fill)}`)
    assert.ok(framing.fill.x <= 0.93 && framing.fill.y <= 0.93, `aspect ${aspect} overflow ${JSON.stringify(framing.fill)}`)
    // Target is the building centre, not the origin.
    assert.ok(Math.abs(framing.target.x - 2944.15) < 0.1)
    assert.ok(Math.abs(framing.target.z - -129.26) < 0.1)
    // Isometric pose: camera above and offset on both plan axes,
    // never collapsed to a side elevation.
    assert.ok(framing.position.y > 20, `camera height ${framing.position.y}`)
    assert.ok(framing.position.x > framing.target.x + 10)
    assert.ok(framing.position.z > framing.target.z + 10)
    assert.ok(framing.distance > 40 && framing.distance < 90, `distance ${framing.distance}`)
  }
})

test('framing fill is unit-agnostic (millimetre bounds fill identically)', () => {
  const mm = { minX: 2931240, minY: -145640, maxX: 2957060, maxY: -112880 }
  const metres = computeCameraFraming(TEST_BOUNDS, 1.53, 50)
  const millimetres = computeCameraFraming(mm, 1.53, 50, 3200)
  assert.ok(Math.abs(metres.fill.x - millimetres.fill.x) < 0.01)
  assert.ok(Math.abs(metres.fill.y - millimetres.fill.y) < 0.01)
})

test('viewer does not use fitToBox (world-unit padding + axis rounding)', () => {
  const cameraBlock = viewer.slice(viewer.indexOf('function BasoulCamera'), viewer.indexOf('function BasoulDirectSelection'))
  assert.doesNotMatch(cameraBlock, /\.fitToBox\(/)
  assert.match(cameraBlock, /computeCameraFraming\(bounds, aspect, fov\)/)
})

test('framing re-applies when the default camera or viewport changes', () => {
  const cameraBlock = viewer.slice(viewer.indexOf('function BasoulCamera'), viewer.indexOf('function BasoulDirectSelection'))
  assert.match(cameraBlock, /useThree\(\(state\) => state\.camera\)/)
  assert.match(cameraBlock, /\}, \[bounds, sceneKey, ready, camera, size\.width, size\.height\]\)/)
})

test('scene bounds still trim stray CAD outliers', () => {
  assert.match(viewer, /1\.5 \* iqr/)
  assert.match(viewer, /points\.length >= 20/)
})
