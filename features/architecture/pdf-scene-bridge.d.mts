export interface PdfBridgeIssue {
  code: string
  message: string
  elementId: string | null
}

export interface PdfElementProvenance {
  elementId: string
  elementType: string
  label: string
  status: string
  source: string
  confidenceScore: number | null
  geometryKind: string | null
  coordinateSystem: string | null
  page: number | null
  materialized: 'wall' | 'door' | 'window' | 'room-label' | null
}

export interface PdfBridgeCounts {
  confirmed: number
  walls: number
  wallElements: number
  doors: number
  windows: number
  roomLabelsPlaced: number
  excludedUnconfirmed: number
  excludedOtherPage: number
}

export interface PdfBridgeInputElement {
  id: string
  drawing_id: string
  element_type: string
  label: string
  geometry: Record<string, unknown>
  confidence_score: number
  source: string
  status: string
}

export interface PdfBridgeResult {
  document: Record<string, unknown> | null
  reasons: PdfBridgeIssue[]
  warnings: PdfBridgeIssue[]
  provenance: PdfElementProvenance[]
  counts: PdfBridgeCounts
  coordinateSystem: string | null
}

export function buildPdfCadDocument(input: {
  elements: PdfBridgeInputElement[]
  drawingId: string
  filename?: string
  page?: number
  pageCount?: number | null
  metersPerUnit?: number | null
}): PdfBridgeResult
