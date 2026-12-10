import fs from'node:fs';const root='E:/Codex/Worktrees/basoul-p1/BASOUL-OS';const file=root+'/app/api/architecture/cad/ingest/route.ts';let s=fs.readFileSync(file,'utf8');s=s.replace('const MAX_CAD_BYTES = 25 * 1024 * 1024',`// Stay below Vercel's 4.5 MB function payload ceiling, including multipart overhead.
const MAX_CAD_BYTES = 4 * 1024 * 1024
const MAX_REQUEST_BYTES = 4_400_000

class UploadLimitError extends Error {}

async function boundedForm(request: NextRequest): Promise<FormData> {
  const declared = request.headers.get('content-length')
  if (declared && (!/^\\d+$/.test(declared) || Number(declared) > MAX_REQUEST_BYTES)) {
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
}`);
s=s.replace('  let form: FormData',`  const auth = await authenticatedDatabase(token, organizationId)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let form: FormData`);
s=s.replace('form = await request.formData()', 'form = await boundedForm(request)');s=s.replace("  } catch {\n    return NextResponse.json({ error: 'architecture.cad.invalid_request' }, { status: 400 })", "  } catch (error) {\n    if (error instanceof UploadLimitError) return NextResponse.json({ error: 'architecture.cad.file_size_invalid' }, { status: 413 })\n    return NextResponse.json({ error: 'architecture.cad.invalid_request' }, { status: 400 })");
const auth="  const auth = await authenticatedDatabase(token, organizationId)\n  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })\n";const pos=s.lastIndexOf(auth);s=s.slice(0,pos)+s.slice(pos).replace(auth,'');
s=s.replace("  if (!gatewayUrl)","  const gatewayToken = process.env.CAD_GATEWAY_TOKEN?.trim()\n  if (!gatewayUrl || !gatewayToken)");s=s.replace("headers: process.env.CAD_GATEWAY_TOKEN ? { Authorization: `Bearer ${process.env.CAD_GATEWAY_TOKEN}` } : undefined,","headers: { Authorization: `Bearer ${gatewayToken}` },");s=s.replace('signal: AbortSignal.timeout(55_000)','signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)])');s=s.replace("    const detail = await response.text().catch(() => '')\n    return NextResponse.json({ error: 'architecture.cad.gateway_failed', detail: detail.slice(0, 500) }, { status: 502 })", "    await response.body?.cancel().catch(() => {})\n    console.warn('CAD gateway request failed', { status: response.status })\n    return NextResponse.json({ error: 'architecture.cad.gateway_failed' }, { status: 502 })");fs.writeFileSync(file,s);
