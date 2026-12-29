import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { computeCameraFraming, FRAME_FOV_DEGREES } from '../features/architecture/camera-framing.mjs'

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
  assert.match(cameraBlock, /computeCameraFraming\(bounds, aspect, FRAME_FOV_DEGREES\)/)
})

test('framing re-applies when the default camera or viewport changes', () => {
  const cameraBlock = viewer.slice(viewer.indexOf('function BasoulCamera'), viewer.indexOf('function BasoulDirectSelection'))
  assert.match(cameraBlock, /useThree\(\(state\) => state\.camera\)/)
  assert.match(cameraBlock, /\}, \[bounds, sceneKey, ready, camera, size\.width, size\.height, getThree\]\)/)
})

test('scene bounds still trim stray CAD outliers', () => {
  assert.match(viewer, /1\.5 \* iqr/)
  assert.match(viewer, /points\.length >= 20/)
})

test('fov mismatch explains saved-vs-fresh shrink; framing fov is pinned', () => {
  // Live v2: fresh ~40% x ~74%, saved load ~28% x ~52% (ratio ~0.70),
  // with identical scene JSON/bounds. Rendering at a wider fov than
  // framing assumed shrinks fill by tan(framed/2)/tan(rendered/2):
  const tan = (deg) => Math.tan((deg * Math.PI) / 360)
  assert.ok(Math.abs(tan(50) / tan(60) - 0.81) < 0.01)
  assert.ok(Math.abs(tan(50) / tan(75) - 0.61) < 0.01)
  // Model fill at a wide viewport vs the live observations:
  const framing = computeCameraFraming(TEST_BOUNDS, 2.1, FRAME_FOV_DEGREES)
  assert.ok(framing.fill.y > 0.9, `model height fill ${framing.fill.y}`)
  assert.ok(Math.abs(framing.fill.y * (tan(50) / tan(60)) - 0.74) < 0.03)
  assert.ok(Math.abs(framing.fill.y * (tan(50) / tan(75)) - 0.56) < 0.04)
  // The viewer pins the rendering camera to the framing fov.
  const cameraBlock = viewer.slice(viewer.indexOf('function BasoulCamera'), viewer.indexOf('function BasoulDirectSelection'))
  assert.match(cameraBlock, /activeCamera\.fov = FRAME_FOV_DEGREES/)
  assert.match(cameraBlock, /updateProjectionMatrix/)
})

test('framing re-applies on a settle schedule with latest state, until user moves', () => {
  const cameraBlock = viewer.slice(viewer.indexOf('function BasoulCamera'), viewer.indexOf('function BasoulDirectSelection'))
  assert.match(cameraBlock, /\[200, 600, 1200\]/)
  assert.match(cameraBlock, /const state = getThree\(\)/)
  assert.match(cameraBlock, /state\.size\.width \/ state\.size\.height/)
  assert.match(cameraBlock, /userMoved\.current/)
  assert.match(cameraBlock, /pointerdown/)
})
