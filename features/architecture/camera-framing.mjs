// Pure camera framing for the CAD/Pascal runtime viewer.
//
// Why not camera-controls' fitToBox? Two proven defects for our scene:
// 1. Its padding options are WORLD units, not pixels: paddingLeft: 24
//    widens the fit box by 48 m. For the TEST.dwg building
//    (25.8 x 32.8 m, INSUNITS=6 metres, centre ~(2944, -129)) that alone
//    shrinks the building to roughly a fifth of the viewport width.
// 2. fitToBox rounds the camera azimuth/polar angles to the nearest
//    axis, turning our isometric view into a horizontal side elevation:
//    a 3.2 m wall height then renders as a ~5% tall strip. Both numbers
//    match the live production observation after PR #245.
//
// This module instead computes an isometric camera pose directly from
// the plan bounds, viewport aspect and vertical fov, with padding as a
// fraction of the frame. It is unit-agnostic: distance scales with the
// bounds, so the projected fill is the same in metres or millimetres.

const AZIMUTH = Math.PI / 4
const ELEVATION = Math.PI / 5 // 36 degrees above the plan
// Fraction of the half-frame the building may occupy (8% margin).
const FILL = 0.92

export function computeCameraFraming(bounds, aspect, fovDegrees = 50, height = 3.2) {
  const width = Math.max(bounds.maxX - bounds.minX, 1)
  const depth = Math.max(bounds.maxY - bounds.minY, 1)
  const center = {
    x: (bounds.minX + bounds.maxX) / 2,
    y: height / 2,
    z: (bounds.minY + bounds.maxY) / 2,
  }
  const dir = {
    x: Math.sin(AZIMUTH) * Math.cos(ELEVATION),
    y: Math.sin(ELEVATION),
    z: Math.cos(AZIMUTH) * Math.cos(ELEVATION),
  }
  // Camera basis: right = normalize(cross(dir, worldUp)) mirrored so the
  // plan reads naturally; up = cross(right, dir).
  const right = normalize({ x: dir.z, y: 0, z: -dir.x })
  const up = cross(right, dir)

  const tanV = Math.tan((fovDegrees * Math.PI) / 360)
  const tanH = tanV * Math.max(aspect, 0.1)

  let distance = 0
  for (const px of [-width / 2, width / 2]) {
    for (const py of [-height / 2, height / 2]) {
      for (const pz of [-depth / 2, depth / 2]) {
        const p = { x: px, y: py, z: pz }
        const along = dot(p, dir)
        distance = Math.max(
          distance,
          along + Math.abs(dot(p, right)) / (FILL * tanH),
          along + Math.abs(dot(p, up)) / (FILL * tanV),
        )
      }
    }
  }

  return {
    position: {
      x: center.x + dir.x * distance,
      y: center.y + dir.y * distance,
      z: center.z + dir.z * distance,
    },
    target: center,
    distance,
    // Projected fill fractions, for tests/diagnostics.
    fill: projectedFill({ width, depth, height, dir, right, up, distance, tanH, tanV }),
  }
}

function projectedFill({ width, depth, height, dir, right, up, distance, tanH, tanV }) {
  let maxX = 0
  let maxY = 0
  for (const px of [-width / 2, width / 2]) {
    for (const py of [-height / 2, height / 2]) {
      for (const pz of [-depth / 2, depth / 2]) {
        const p = { x: px, y: py, z: pz }
        const depthToCamera = distance - dot(p, dir)
        maxX = Math.max(maxX, Math.abs(dot(p, right)) / (depthToCamera * tanH))
        maxY = Math.max(maxY, Math.abs(dot(p, up)) / (depthToCamera * tanV))
      }
    }
  }
  return { x: maxX, y: maxY }
}

function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z
}

function cross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  }
}

function normalize(v) {
  const length = Math.hypot(v.x, v.y, v.z) || 1
  return { x: v.x / length, y: v.y / length, z: v.z / length }
}
