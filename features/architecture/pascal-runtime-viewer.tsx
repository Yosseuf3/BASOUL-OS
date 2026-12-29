'use client'

import {
  emitter,
  type AnyNode,
  type AnyNodeId,
  type NodeEvent,
  useScene,
} from '@pascal-app/core'
import { Viewer, useViewer } from '@pascal-app/viewer'
import { CameraControls, Text, TransformControls, type CameraControlsImpl } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import type { Group } from 'three'
import { computeCameraFraming, FRAME_FOV_DEGREES } from './camera-framing.mjs'
import type { ArchitectureScene } from '../../packages/architecture-engine/src/index'
import { editableElementAnchor, translateEditableElement } from './pascal-scene-editing'
import { ensurePascalBuiltins } from './pascal-bootstrap'

ensurePascalBuiltins()

type SemanticRoomLabel = {
  id?: string
  labelEntityId?: string
  label?: string
  seed?: { x?: number; y?: number }
  area?: number
  confidence?: number
}

type ScenePlanBounds = {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

type WallGeometry = {
  id?: string
  type?: string
  start?: [number, number]
  end?: [number, number]
  thickness?: number
}

type DoorGeometry = {
  id?: string
  type?: string
  parentId?: string | null
  wallId?: string
  position?: [number, number, number]
  rotation?: [number, number, number]
  width?: number
  height?: number
}

type CadDoorSwingRecord = {
  doorId?: string
  entityId?: string
  confidence?: number
  hinge?: { x?: number; y?: number }
  openAngleRadians?: number
  radius?: number
}

export function isCadPascalScene(scene: ArchitectureScene | null | undefined) {
  const source = scene?.metadata?.source
  return typeof source === 'string' && (source.startsWith('cad-pascal-') || source.startsWith('pdf-pascal-')) && scene?.metadata?.cadGeometryReady === true
}

export function PascalRuntimeViewer({
  scene,
  sceneKey = 'basoul-architecture-scene',
  selectedId = '',
  onSelectionChange,
  onSceneChange,
}: {
  scene?: ArchitectureScene | null
  sceneKey?: string
  selectedId?: string
  onSelectionChange?: (nodeId: string) => void
  onSceneChange?: (scene: ArchitectureScene) => void
}) {
  const setScene = useScene((state) => state.setScene)
  const [ready, setReady] = useState(false)
  const activeScene = scene ?? null
  const cadProvenanceReady = isCadPascalScene(activeScene)

  useEffect(() => {
    setReady(false)
    if (!activeScene || !cadProvenanceReady) return
    setScene(activeScene.nodes as Record<AnyNodeId, AnyNode>, activeScene.rootNodeIds as AnyNodeId[])
  }, [activeScene, cadProvenanceReady, setScene])

  if (!activeScene || !cadProvenanceReady) return null

  return (
    <section className="bx-panel" aria-label="BASOUL Architecture 3D runtime">
      <header className="bx-panel-head">
        <div>
          <span className="bx-kicker">PASCAL CORE + VIEWER · CAD FIDELITY v3.3</span>
          <h3>3D Runtime</h3>
        </div>
        <div className="bx-hero-tags">
          {String(activeScene.metadata?.source ?? '').startsWith('pdf-pascal-')
            ? <span className="bx-chip">PDF CONFIRMED ELEMENTS · GATE VERIFIED</span>
            : <span className="bx-chip">CAD PROVENANCE · VERIFIED</span>}
          <span className="bx-chip">DIRECT SELECT · LIVE</span>
          <span className="bx-chip">{ready ? 'SCENE · READY' : 'SCENE · LOADING'}</span>
        </div>
      </header>
      <div style={{ height: 'min(68vh, 720px)', minHeight: 420, overflow: 'hidden', borderRadius: 18 }}>
        <Viewer sceneReadyKey={sceneKey} onSceneReadyChange={setReady}>
          <BasoulCamera sceneKey={sceneKey} scene={activeScene} ready={ready} />
          <BasoulSemanticRoomLabels scene={activeScene} />
          <BasoulCadDoorLeaves scene={activeScene} selectedId={selectedId} onSelectionChange={onSelectionChange} />
          <BasoulDirectSelection selectedId={selectedId} onSelectionChange={onSelectionChange} />
          <BasoulDirectManipulator scene={activeScene} selectedId={selectedId} onSceneChange={onSceneChange} />
        </Viewer>
      </div>
      <p>Click a wall, door or window to select it. Drag the 3D gizmo to move the selected element; changes stay local until Save scene is pressed.</p>
    </section>
  )
}

function BasoulCadDoorLeaves({ scene, selectedId, onSelectionChange }: { scene: ArchitectureScene; selectedId: string; onSelectionChange?: (nodeId: string) => void }) {
  const doors = useMemo(() => {
    const swingMeta = scene.metadata?.cadDoorSwings
    const swingRecords = swingMeta && typeof swingMeta === 'object' && Array.isArray((swingMeta as { records?: unknown }).records)
      ? ((swingMeta as { records: CadDoorSwingRecord[] }).records)
      : []
    const swingByDoorId = new Map(swingRecords.filter((record) => record && typeof record.doorId === 'string').map((record) => [record.doorId as string, record]))
    const result: Array<{ id: string; x: number; z: number; y: number; width: number; height: number; rotationY: number; thickness: number; hingeAnchored: boolean }> = []
    for (const raw of Object.values(scene.nodes)) {
      const door = raw as unknown as DoorGeometry
      if (String(door.type) !== 'door' || !door.id || !Array.isArray(door.position)) continue
      const wallRaw = scene.nodes[String(door.wallId ?? door.parentId ?? '')]
      const wall = wallRaw as unknown as WallGeometry | undefined
      if (!wall || !Array.isArray(wall.start) || !Array.isArray(wall.end)) continue
      const [sx, sy] = wall.start
      const [ex, ey] = wall.end
      const dx = ex - sx
      const dy = ey - sy
      const length = Math.hypot(dx, dy)
      if (length <= 1e-9) continue
      const along = Math.max(0, Math.min(length, Number(door.position[0]) || 0))
      const ux = dx / length
      const uy = dy / length
      const normalX = -uy
      const normalY = ux
      const wallThickness = typeof wall.thickness === 'number' && wall.thickness > 0 ? wall.thickness : 0.2
      const width = typeof door.width === 'number' && door.width > 0 ? door.width : 1
      const height = typeof door.height === 'number' && door.height > 0 ? door.height : 2.2
      const swing = swingByDoorId.get(door.id)
      const nativeSwingReady = Boolean(
        swing &&
        typeof swing.confidence === 'number' && swing.confidence >= 0.82 &&
        typeof swing.hinge?.x === 'number' && typeof swing.hinge?.y === 'number' &&
        typeof swing.openAngleRadians === 'number'
      )
      const cadRotationY = Array.isArray(door.rotation) && typeof door.rotation[1] === 'number' && Math.abs(door.rotation[1]) > 1e-9
        ? door.rotation[1]
        : null
      result.push({
        id: door.id,
        x: nativeSwingReady ? swing!.hinge!.x! : sx + ux * along + normalX * 0.01,
        z: nativeSwingReady ? swing!.hinge!.y! : sy + uy * along + normalY * 0.01,
        y: height / 2,
        width: nativeSwingReady && typeof swing!.radius === 'number' ? Math.max(0.45, Math.min(2.5, swing!.radius!)) : width,
        height,
        rotationY: nativeSwingReady ? -swing!.openAngleRadians! : (cadRotationY ?? -Math.atan2(dy, dx)),
        thickness: Math.max(0.045, Math.min(0.09, wallThickness * 0.35)),
        hingeAnchored: nativeSwingReady,
      })
    }
    return result
  }, [scene])

  return (
    <group name="basoul-cad-door-leaves">
      {doors.map((door) => (
        <group key={door.id} position={[door.x, door.y, door.z]} rotation={[0, door.rotationY, 0]}>
          <mesh
            position={door.hingeAnchored ? [door.width / 2, 0, 0] : [0, 0, 0]}
            onClick={(event) => { event.stopPropagation(); onSelectionChange?.(door.id) }}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[door.width, door.height, door.thickness]} />
            <meshStandardMaterial color={selectedId === door.id ? '#4fc3f7' : '#8b684d'} roughness={0.72} metalness={0.02} />
          </mesh>
          <mesh position={door.hingeAnchored ? [door.width * 0.86, 0, door.thickness * 0.7] : [door.width * 0.36, 0, door.thickness * 0.7]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshStandardMaterial color="#d6b36a" metalness={0.55} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function BasoulSemanticRoomLabels({ scene }: { scene: ArchitectureScene }) {
  const rooms = useMemo(() => {
    const raw = scene.metadata?.semanticRooms
    if (!Array.isArray(raw)) return []
    return raw.flatMap((room, index) => {
      if (!room || typeof room !== 'object') return []
      const value = room as SemanticRoomLabel
      const x = value.seed?.x
      const y = value.seed?.y
      const label = value.label?.trim()
      if (typeof x !== 'number' || typeof y !== 'number' || !label) return []
      return [{ key: value.labelEntityId ?? value.id ?? `semantic-room-label-${index}`, x, y, label }]
    })
  }, [scene.metadata?.semanticRooms])

  return (
    <group name="basoul-semantic-room-labels">
      {rooms.map((room) => (
        <Text
          key={room.key}
          position={[room.x, 0.08, room.y]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.32}
          maxWidth={3.2}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          renderOrder={20}
        >
          {room.label}
        </Text>
      ))}
    </group>
  )
}

function scenePlanBounds(scene: ArchitectureScene): ScenePlanBounds | null {
  const points: Array<[number, number]> = []
  const include = (point: unknown) => {
    if (!Array.isArray(point) || point.length < 2) return
    const [x, y] = point
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return
    points.push([x, y])
  }

  for (const node of Object.values(scene.nodes)) {
    if (!node || typeof node !== 'object') continue
    const geometry = node as unknown as { start?: unknown; end?: unknown; polygon?: unknown }
    include(geometry.start)
    include(geometry.end)
    if (Array.isArray(geometry.polygon)) {
      for (const point of geometry.polygon) include(point)
    }
  }

  if (!points.length) return null

  // A stray CAD point far from the building (dimension/annotation geometry
  // that survived classification) must not push the camera so far back that
  // the building renders as a speck. Trim per-axis outliers with the
  // standard 1.5*IQR fence when there are enough points to judge.
  const fence = (values: number[]) => {
    const sorted = [...values].sort((a, b) => a - b)
    const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * sorted.length)))]
    const q1 = at(0.25)
    const q3 = at(0.75)
    const iqr = q3 - q1
    if (!(iqr > 0)) return null
    return { low: q1 - 1.5 * iqr, high: q3 + 1.5 * iqr }
  }
  const fenceX = points.length >= 20 ? fence(points.map(([x]) => x)) : null
  const fenceY = points.length >= 20 ? fence(points.map(([, y]) => y)) : null
  const kept = points.filter(([x, y]) =>
    (!fenceX || (x >= fenceX.low && x <= fenceX.high)) &&
    (!fenceY || (y >= fenceY.low && y <= fenceY.high)))
  const usable = kept.length >= 4 ? kept : points

  let minX = Number.POSITIVE_INFINITY
  let minY = Number.POSITIVE_INFINITY
  let maxX = Number.NEGATIVE_INFINITY
  let maxY = Number.NEGATIVE_INFINITY
  for (const [x, y] of usable) {
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null
  return { minX, minY, maxX, maxY }
}

function BasoulCamera({ sceneKey, scene, ready }: { sceneKey: string; scene: ArchitectureScene; ready: boolean }) {
  const controls = useRef<CameraControlsImpl>(null)
  const inputDragging = useViewer((state) => state.inputDragging)
  const bounds = useMemo(() => scenePlanBounds(scene), [scene])
  // The Pascal Viewer owns the default camera; if that camera instance
  // is replaced, drei recreates CameraControls bound to the new camera
  // and any earlier framing is lost. Depend on the camera identity and
  // viewport size so framing re-applies whenever either changes.
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const getThree = useThree((state) => state.get)
  // Once the user grabs the camera, scheduled reframing must stop
  // fighting them for this scene.
  const userMoved = useRef(false)

  useEffect(() => {
    userMoved.current = false
  }, [sceneKey])

  useEffect(() => {
    const element = getThree().gl.domElement
    const markMoved = () => { userMoved.current = true }
    element.addEventListener('pointerdown', markMoved)
    element.addEventListener('wheel', markMoved, { passive: true })
    return () => {
      element.removeEventListener('pointerdown', markMoved)
      element.removeEventListener('wheel', markMoved)
    }
  }, [getThree])

  useEffect(() => {
    // Live v2 check: a fresh upload framed at ~40% width / ~74% height,
    // but the same scene loaded from save framed at ~28% / ~52%
    // (ratio ~0.70 in both axes). The saved scene JSON is stored and
    // returned verbatim by the API, so bounds are identical; the gap
    // is camera timing/state on first mount (saved load) versus an
    // already-mounted viewer (fresh upload): framing computed for one
    // fov/aspect, then rendered by a camera with another, or
    // overridden after our single rAF application. Two defences:
    // 1. Pin the rendering camera fov to FRAME_FOV_DEGREES, the exact
    //    value framing is computed for (a 50->75 degree mismatch alone
    //    shrinks fill to 0.61, matching the saved-load observation).
    // 2. Re-apply on a settle schedule, reading the latest camera and
    //    viewport size at apply time instead of effect-closure values,
    //    so a late camera swap, layout settle or viewer opening pose
    //    cannot leave the smaller framing in place.
    const applyFraming = () => {
      if (userMoved.current || !controls.current) return
      const state = getThree()
      const activeCamera = state.camera as typeof state.camera & { fov?: number; updateProjectionMatrix?: () => void }
      if (typeof activeCamera.fov === 'number' && activeCamera.fov !== FRAME_FOV_DEGREES) {
        activeCamera.fov = FRAME_FOV_DEGREES
        activeCamera.updateProjectionMatrix?.()
      }
      if (!bounds) {
        void controls.current.setLookAt(12, 9, 12, 4, 1.4, 3, false)
        return
      }
      // Do NOT use camera-controls fitToBox here: its padding is in
      // world units and it rounds camera angles to the nearest axis.
      const aspect = state.size.height > 0 ? state.size.width / state.size.height : 1
      const framing = computeCameraFraming(bounds, aspect, FRAME_FOV_DEGREES)
      void controls.current.setLookAt(
        framing.position.x,
        framing.position.y,
        framing.position.z,
        framing.target.x,
        framing.target.y,
        framing.target.z,
        false,
      )
    }
    const frame = requestAnimationFrame(applyFraming)
    const timers = [200, 600, 1200].map((delay) => setTimeout(applyFraming, delay))
    return () => {
      cancelAnimationFrame(frame)
      for (const timer of timers) clearTimeout(timer)
    }
  }, [bounds, sceneKey, ready, camera, size.width, size.height, getThree])

  return <CameraControls ref={controls} makeDefault enabled={!inputDragging} />
}

function BasoulDirectSelection({
  selectedId,
  onSelectionChange,
}: {
  selectedId: string
  onSelectionChange?: (nodeId: string) => void
}) {
  const setExternalSelectedIds = useViewer((state) => state.setExternalSelectedIds)

  useEffect(() => {
    setExternalSelectedIds(selectedId ? [selectedId] : [])
    return () => setExternalSelectedIds([])
  }, [selectedId, setExternalSelectedIds])

  useEffect(() => {
    const handleClick = (event: NodeEvent) => {
      event.stopPropagation()
      onSelectionChange?.(event.node.id)
    }
    const kinds = ['wall', 'door', 'window'] as const
    for (const kind of kinds) emitter.on(`${kind}:click` as never, handleClick as never)
    return () => {
      for (const kind of kinds) emitter.off(`${kind}:click` as never, handleClick as never)
    }
  }, [onSelectionChange])

  return null
}

function BasoulDirectManipulator({
  scene,
  selectedId,
  onSceneChange,
}: {
  scene: ArchitectureScene
  selectedId: string
  onSceneChange?: (scene: ArchitectureScene) => void
}) {
  const gizmo = useRef<Group>(null)
  const anchor = useMemo(() => editableElementAnchor(scene, selectedId), [scene, selectedId])
  const dragStart = useRef<[number, number, number] | null>(null)
  const setInputDragging = useViewer((state) => state.setInputDragging)

  useEffect(() => {
    if (!gizmo.current || !anchor) return
    gizmo.current.position.set(anchor[0], anchor[1], anchor[2])
  }, [anchor])

  useEffect(() => () => setInputDragging(false), [setInputDragging])

  if (!selectedId || !anchor || !onSceneChange) return null

  function beginDrag() {
    if (!gizmo.current) return
    dragStart.current = [gizmo.current.position.x, gizmo.current.position.y, gizmo.current.position.z]
    setInputDragging(true)
  }

  function finishDrag() {
    setInputDragging(false)
    const start = dragStart.current
    const object = gizmo.current
    dragStart.current = null
    if (!start || !object) return
    const dx = object.position.x - start[0]
    const dz = object.position.z - start[2]
    if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return
    onSceneChange?.(translateEditableElement(scene, selectedId, { x: dx, y: 0, z: dz }))
  }

  return (
    <TransformControls mode="translate" translationSnap={0.1} showY={false} onMouseDown={beginDrag} onMouseUp={finishDrag}>
      <group ref={gizmo}>
        <mesh>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshBasicMaterial transparent opacity={0.68} depthTest={false} />
        </mesh>
      </group>
    </TransformControls>
  )
}
