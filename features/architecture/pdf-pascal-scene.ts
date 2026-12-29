import type { ArchitectureScene } from '../../packages/architecture-engine/src'
import type { CadFloorGraph, NormalizedCadDocument } from '../../packages/cad-ingestion/src'
import type { CloudPlanElement } from '@/lib/architecture/plan-understanding-service'
import { buildPascalSceneFromCad } from './pascal-cad-scene'
import {
  buildPdfCadDocument,
  type PdfBridgeCounts,
  type PdfBridgeIssue,
  type PdfElementProvenance,
} from './pdf-scene-bridge.mjs'

export interface PdfPascalSceneResult {
  ready: boolean
  scene: ArchitectureScene | null
  graph: CadFloorGraph | null
  reasons: PdfBridgeIssue[]
  warnings: PdfBridgeIssue[]
  provenance: PdfElementProvenance[]
  counts: PdfBridgeCounts
  diagnostics: unknown
}

/**
 * Confirmed PDF elements -> ArchitectureScene, through the exact DWG/DXF
 * contract: the bridge emits a `basoul.cad.v1` document in metres, then
 * buildPascalSceneFromCad runs Floor Graph, the unchanged geometry gate
 * and Pascal materialization. A bridge deficiency or a gate failure
 * returns scene: null with explicit reasons; no substitute scene and no
 * weakened threshold for PDF. The resulting scene is annotated with PDF
 * provenance (per-element confidence/source/status) while keeping
 * cadGeometryReady so the shared Pascal viewer renders it.
 */
export function buildPascalSceneFromPdfElements(input: {
  elements: CloudPlanElement[]
  drawingId: string
  filename?: string
  page?: number
  pageCount?: number | null
  metersPerUnit?: number | null
}): PdfPascalSceneResult {
  const bridge = buildPdfCadDocument(input)
  if (!bridge.document) {
    return {
      ready: false,
      scene: null,
      graph: null,
      reasons: bridge.reasons,
      warnings: bridge.warnings,
      provenance: bridge.provenance,
      counts: bridge.counts,
      diagnostics: null,
    }
  }

  // The bridge document differs from a converter document only in
  // source.format ('pdf'); every downstream consumer reads entities,
  // layers, blocks and units, which follow the basoul.cad.v1 contract.
  const document = bridge.document as unknown as NormalizedCadDocument
  const result = buildPascalSceneFromCad(document)
  if (!result.ready || !result.scene) {
    const gateReasons = result.graph.gate.reasons.map((message) => ({
      code: 'floor-graph-gate',
      message: `بوابة Floor Graph أوقفت البناء: ${message}`,
      elementId: null,
    }))
    return {
      ready: false,
      scene: null,
      graph: result.graph,
      reasons: gateReasons.length
        ? gateReasons
        : [{ code: 'pascal-materialization', message: result.reason ?? 'تعذر تجسيد المشهد في Pascal.', elementId: null }],
      warnings: bridge.warnings,
      provenance: bridge.provenance,
      counts: bridge.counts,
      diagnostics: result.diagnostics,
    }
  }

  const scene: ArchitectureScene = {
    ...result.scene,
    metadata: {
      ...(result.scene.metadata ?? {}),
      materializationSource: result.scene.metadata?.source ?? null,
      source: 'pdf-pascal-confirmed-v1',
      cadGeometryReady: true,
      pdfDrawingId: input.drawingId,
      pdfFilename: input.filename ?? null,
      pdfPage: input.page ?? 1,
      pdfCoordinateSystem: bridge.coordinateSystem,
      pdfScaleMetersPerUnit: input.metersPerUnit ?? null,
      pdfCounts: bridge.counts,
      pdfWarnings: bridge.warnings,
      pdfElementProvenance: bridge.provenance,
      pdfFloorGraphEdges: result.graph.edges.map((edge) => ({
        edgeId: edge.id,
        sourceEntityId: edge.sourceEntityId,
        lengthMeters: edge.length,
      })),
      pdfFloorGraphGate: result.graph.gate,
    },
  }
  return {
    ready: true,
    scene,
    graph: result.graph,
    reasons: [],
    warnings: bridge.warnings,
    provenance: bridge.provenance,
    counts: bridge.counts,
    diagnostics: result.diagnostics,
  }
}
