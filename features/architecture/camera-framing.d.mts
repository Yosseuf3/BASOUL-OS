export interface CameraFramingBounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export interface CameraFraming {
  position: { x: number; y: number; z: number }
  target: { x: number; y: number; z: number }
  distance: number
  fill: { x: number; y: number }
}

export const FRAME_FOV_DEGREES: number

export function computeCameraFraming(
  bounds: CameraFramingBounds,
  aspect: number,
  fovDegrees?: number,
  height?: number,
): CameraFraming
