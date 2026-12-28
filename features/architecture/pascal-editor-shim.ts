/**
 * Narrow type shim for `@pascal-app/editor` (Pascal 1.1.6).
 *
 * The editor package ships its TypeScript source (`exports["."]` points at
 * `src/index.tsx`), so importing `@pascal-app/nodes` — whose declarations
 * reference editor types — pulls the editor's internal source into our
 * typecheck. That source assumes `noUncheckedIndexedAccess`, which this
 * repo does not enable; enabling it repo-wide is a separate, larger change.
 *
 * BASOUL consumes no editor API directly: the workspace reaches Pascal only
 * through `pascal-adapter.ts` / `pascal-runtime-viewer.tsx`, which use
 * `@pascal-app/core`, `@pascal-app/nodes` and `@pascal-app/viewer`. This
 * shim therefore declares only the editor names that the nodes/viewer
 * declarations reference, with shapes matching the 1.1.6 public surface, so
 * our boundary stays typed without typechecking Pascal's internals.
 *
 * It is wired in only through `tsconfig.typecheck.json` (the `typecheck`
 * script and Next's build typecheck). Runtime bundling is untouched: webpack
 * still resolves the real `@pascal-app/editor` package, which remains in
 * `transpilePackages`. No `skipLibCheck` change is involved.
 */
import type {
  AnyNode,
  AnyNodeId,
  FloorplanMetricNotation,
  LinearUnit,
  SceneApi,
} from '@pascal-app/core'

export type VisibleScene = '3d' | '2d' | 'split'

export type MeasurementKind = 'distance' | 'angle' | 'area' | 'perimeter' | 'volume'
export type MeasurementAxis = 'x' | 'y' | 'z'
export type MeasurementPoint = [number, number, number]
export type MeasurementAxisGuide = {
  axis: MeasurementAxis
  from: MeasurementPoint
  to: MeasurementPoint
  snapped: boolean
  proximity?: boolean
}

export type PlacementPreviewDimension = {
  id: string
  start: [number, number, number]
  end: [number, number, number]
  offsetNormal: [number, number]
  offsetDistance: number
  value: number
  renderIn3d?: boolean
  renderInFloorplan?: boolean
}

export type PlanarPoint = [number, number]
export type PlanarCursorPlacementMode = 'absolute' | 'relative'
export type WallPlanPoint = [number, number]
export type WallDraftSnapKind = 'endpoint' | 'midpoint' | 'intersection' | 'wall'

export interface PlacementState {
  surface:
    | 'floor'
    | 'wall'
    | 'roof-wall'
    | 'block-face'
    | 'ceiling'
    | 'item-surface'
    | 'shelf-surface'
  wallId: string | null
  roofSegmentId: string | null
  blockId?: AnyNodeId | null
  ceilingId: string | null
  surfaceItemId: string | null
  shelfId: string | null
}

export type SelectionAffordanceHistoryApi = {
  depth: () => number
  replaceLatest: (expectedDepth: number, replace: () => boolean) => boolean
}
export type SelectionAffordanceInteractionApi = {
  beginInputDrag: () => () => void
  clearSelection: () => void
}
export type SelectionAffordanceProps = {
  historyApi: SelectionAffordanceHistoryApi
  interactionApi: SelectionAffordanceInteractionApi
  node: AnyNode
  readOnly: boolean
  sceneApi: SceneApi
}

export type ContextualHelpNodeExtension = {
  subscribe: (onChange: () => void) => () => void
  getHints: (nodeId: string) => ReadonlyArray<{ id: string; label: string }>
}

export type FloorplanToolContext = {
  sceneApi: SceneApi
  activeLevelId: AnyNodeId | null
  unit: 'metric' | 'imperial'
  metricNotation: FloorplanMetricNotation
  gridSnapStep: number
  toolDefaults: Readonly<Record<string, unknown>> | null
  selectNode: (id: AnyNodeId) => void
  finishTool: () => void
}

export type PanelIcon = { color?: string; src?: string }
export type PanelAction = {
  icon?: PanelIcon
  disabled?: boolean
  id: string
  label: string
  onSelect?: () => void
}
export type PanelRow = { section?: string } & (
  | { id: string; kind: 'action'; icon?: PanelIcon; label: string; onSelect?: () => void; disabled?: boolean }
  | { actions: PanelAction[]; id: string; kind: 'actions' }
  | { id: string; kind: 'choice'; label: string; onSelect?: () => void; value: string }
  | {
      getValue: () => string
      id: string
      kind: 'subscribed-choice'
      label: string
      onSelect?: () => void
      subscribe: (listener: () => void) => () => void
    }
  | { id: string; kind: 'cycle'; label: string; next: () => void; previous: () => void; value: string }
  | {
      id: string
      kind: 'stepper'
      label: string
      max: number
      min: number
      onChange: (value: number) => void
      step: number
      unit?: string
      value: number
    }
)
export type MultiPanelControl = {
  id: string
  section: string
  label: string
} & (
  | {
      kind: 'segmented' | 'select'
      options: ReadonlyArray<{ value: string; label: string }>
      value: string | null
      onChange: (value: string) => void
    }
  | { kind: 'readout'; value: string; detail?: string }
)
export type NodePanelModel<N extends AnyNode = AnyNode> = {
  rows: (context: {
    node: N
    nodes: Record<AnyNodeId, AnyNode>
    update: (patch: Partial<N>) => void
  }) => PanelRow[]
  multiControls?: (context: {
    selection: N[]
    nodes: Record<AnyNodeId, AnyNode>
  }) => MultiPanelControl[]
}

export declare function parseLayerThickness(raw: string, unit: LinearUnit): number | null
export declare function formatLayerThickness(metres: number, unit: LinearUnit): string
export declare function formatLayerDepth(metres: number, unit: LinearUnit): string
