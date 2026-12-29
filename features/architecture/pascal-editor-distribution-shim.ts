/**
 * Narrow type shim for `@pascal-app/editor/distribution` (Pascal 1.1.6).
 * See `pascal-editor-shim.ts` for why this exists: only the names the
 * `@pascal-app/nodes` declarations reference are declared, wired in through
 * `tsconfig.typecheck.json` only; runtime bundling uses the real package.
 */
import type { AnyNodeId, NodePort } from '@pascal-app/core'

export type ScenePort = NodePort & { nodeId: AnyNodeId }
export type ConnectionProfile = Pick<NodePort, 'system' | 'diameter' | 'shape' | 'width' | 'height'>
export type PortScreenPoint = { x: number; y: number; depth: number }

/** Opaque at our boundary: BASOUL never constructs or reads these values. */
export type RunBodyHit = { readonly __pascalRunBodyHit?: unique symbol }
export type RunSurfaceTarget = { readonly __pascalRunSurfaceTarget?: unique symbol }
export type RunWallAttachment = { readonly __pascalRunWallAttachment?: unique symbol }
