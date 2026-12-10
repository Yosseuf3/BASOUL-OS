import { NextRequest, NextResponse } from 'next/server'
import { authenticatedDatabase } from '@/lib/auth/authorized-workspace'
import { requestedOrganization } from '@/lib/organizations/context'
import type { NormalizedCadDocument } from '@/packages/cad-ingestion/src'

export const runtime = 'nodejs'
export const maxDuration = 60

// Stay below Vercel's 4.5 MB function payload ceiling, including multipart overhead.
const MAX_CAD_BYTES = 4 * 1024 * 1024
const MAX_REQUEST_BYTES = 4_400_000

class UploadLimitError extends Error {}

async function boundedForm(request: NextRequest): Promise<FormData> {
  const declared = request.headers.get('content-length')
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > MAX_REQUEST_BYTES)) {
    throw new UploadLimitError()
  }
  const reader = request.body?.getReader()
  if (!reader) throw new Error('Missing upload body')
  const chunks: Uint8Array[] = []
  let total = 0
  const deadline = AbortSignal.timeout(10_000)
  const abort = () => { void reader.cancel().catch(() => {}) }
  request.signal.addEventListener('abort', abort, { once: true })
  deadline.addEventListener('abort', abort, { once: true })
  try {
    while (true) {
      if (request.signal.aborted || deadline.aborted) throw new Error('Upload cancelled')
      const { done, value } = await reader.read()
      if (request.signal.aborted || deadline.aborted) throw new Error('Upload cancelled')
      if (done) break
      total += value.byteLength
      if (total > MAX_REQUEST_BYTES) throw new UploadLimitError()
      chunks.push(value)
    }
    // Multipart parsing only receives an already bounded body. Content-Length is never trusted.
    const body = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength }
    return await new Response(body, { headers: { 'content-type': request.headers.get('content-type') ?? '' } }).formData()
  } finally {
    request.signal.removeEventListener('abort', abort)
    deadline.removeEventListener('abort', abort)
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
const allowedExtensions = new Set(['dwg', 'dxf'])

function bearer(request: NextRequest) {
  const value = request.headers.get('authorization') ?? ''
  return value.startsWith('Bearer ') ? value.slice(7).trim() : ''
}

function validUuid(value: string | null): value is string {
  return Boolean(value && /^[0-9a-f-]{36}$/i.test(value))
}

function extension(filename: string) {
  return filename.toLowerCase().split('.').pop() ?? ''
}

function isNormalizedCadDocument(value: unknown): value is NormalizedCadDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const doc = value as Record<string, unknown>
  return doc.schema === 'basoul.cad.v1' && Array.isArray(doc.layers) && Array.isArray(doc.blocks) && Array.isArray(doc.entities)
}

export async function POST(request: NextRequest) {
  const token = bearer(request)
  const organizationId = requestedOrganization(request.headers)
  if (!token || !organizationId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const auth = await authenticatedDatabase(token, organizationId)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let form: FormData
  try {
    form = await boundedForm(request)
  } catch (error) {
    if (error instanceof UploadLimitError) return NextResponse.json({ error: 'architecture.cad.file_size_invalid' }, { status: 413 })
    return NextResponse.json({ error: 'architecture.cad.invalid_request' }, { status: 400 })
  }
  const projectId = typeof form.get('projectId') === 'string' ? String(form.get('projectId')) : null
  const upload = form.get('file')

  if (!validUuid(projectId)) return NextResponse.json({ error: 'architecture.project.invalid' }, { status: 400 })
  if (!(upload instanceof File)) return NextResponse.json({ error: 'architecture.cad.file_required' }, { status: 400 })
  if (!allowedExtensions.has(extension(upload.name))) return NextResponse.json({ error: 'architecture.cad.unsupported_format' }, { status: 415 })
  if (upload.size <= 0 || upload.size > MAX_CAD_BYTES) return NextResponse.json({ error: 'architecture.cad.file_size_invalid' }, { status: 413 })


  const project = await auth.database
    .from('projects')
    .select('id')
    .eq('id', projectId)
    .eq('organization_id', auth.organizationId)
    .maybeSingle()

  if (project.error || !project.data) return NextResponse.json({ error: 'architecture.project.not_found' }, { status: 404 })

  const gatewayUrl = process.env.CAD_GATEWAY_URL?.trim()
  const gatewayToken = process.env.CAD_GATEWAY_TOKEN?.trim()
  if (!gatewayUrl || !gatewayToken) return NextResponse.json({ error: 'architecture.cad.gateway_not_configured' }, { status: 503 })

  const gatewayForm = new FormData()
  gatewayForm.set('file', upload, upload.name)
  gatewayForm.set('projectId', projectId)
  gatewayForm.set('organizationId', auth.organizationId)

  let response: Response
  try {
    response = await fetch(gatewayUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${gatewayToken}` },
      body: gatewayForm,
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]),
    })
  } catch {
    return NextResponse.json({ error: 'architecture.cad.gateway_unreachable' }, { status: 502 })
  }

  if (!response.ok) {
    await response.body?.cancel().catch(() => {})
    console.warn('CAD gateway request failed', { status: response.status })
    return NextResponse.json({ error: 'architecture.cad.gateway_failed' }, { status: 502 })
  }

  const payload = await response.json().catch(() => null)
  const data = payload && typeof payload === 'object' && 'data' in payload ? (payload as { data: unknown }).data : payload
  if (!isNormalizedCadDocument(data)) return NextResponse.json({ error: 'architecture.cad.gateway_invalid_response' }, { status: 502 })

  return NextResponse.json({ data })
}
