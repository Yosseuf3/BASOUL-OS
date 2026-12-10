"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { VisionAnalysis, VisionMode } from "@/packages/vision";

type VisualContext = { id: string; name: string; mimeType: string; size: number; capturedBy: "upload" | "screen" | "region"; previewUrl?: string };

export function VisionCenter({ requestHeaders = {} }: { requestHeaders?: Record<string, string> }) {
  const [mode, setMode] = useState<VisionMode>("image");
  const [source, setSource] = useState<VisualContext | null>(null);
  const [analysis, setAnalysis] = useState<VisionAnalysis | null>(null);
  const [status, setStatus] = useState("Idle — no visual data retained");
  const [activeKind, setActiveKind] = useState<"observed" | "inferred">("observed");
  const [capturing, setCapturing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (source?.previewUrl) URL.revokeObjectURL(source.previewUrl); }, [source?.previewUrl]);

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (source?.previewUrl) URL.revokeObjectURL(source.previewUrl);
    const nextMode: VisionMode = file.type === "application/pdf" || file.type.includes("presentation") ? "document" : mode === "architecture" ? "architecture" : "image";
    setMode(nextMode);
    setSource({ id: crypto.randomUUID(), name: file.name, mimeType: file.type, size: file.size, capturedBy: "upload", previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined });
    setAnalysis(null);
    setStatus("Ready — source stays temporary until cleared");
  }

  async function analyze() {
    if (!source) return;
    setStatus("Processing — temporary visual context active");
    const response = await fetch("/api/vision", { method: "POST", headers: { "content-type": "application/json", ...requestHeaders }, body: JSON.stringify({ mode, source }) });
    const payload = await response.json() as { analysis?: VisionAnalysis; error?: string };
    if (!response.ok || !payload.analysis) { setStatus(payload.error ?? "Analysis failed safely"); return; }
    setAnalysis(payload.analysis);
    setStatus("Complete — source not stored");
  }

  async function captureScreen() {
    if (!navigator.mediaDevices?.getDisplayMedia) { setStatus("Screen capture is not supported in this browser"); return; }
    setCapturing(true);
    setStatus("Capture indicator active — choose a screen, window, or browser tab");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const track = stream.getVideoTracks()[0];
      const label = track?.label || "User-selected screen";
      stream.getTracks().forEach((item) => item.stop());
      setSource({ id: crypto.randomUUID(), name: `${label}.png`, mimeType: "image/png", size: 1, capturedBy: "screen" });
      setMode("screen");
      setAnalysis(null);
      setStatus("Capture stopped — temporary screen context ready");
    } catch { setStatus("Capture cancelled — nothing retained"); }
    finally { setCapturing(false); }
  }

  async function clearContext() {
    if (source?.previewUrl) URL.revokeObjectURL(source.previewUrl);
    setSource(null); setAnalysis(null); setStatus("Deleted — no visual data retained");
    if (inputRef.current) inputRef.current.value = "";
    await fetch("/api/vision", { method: "DELETE" });
  }

  function exportAnalysis() {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `r1-visual-analysis-${analysis.id}.json`; anchor.click(); URL.revokeObjectURL(url);
  }

  const visibleFindings = analysis?.findings.filter((finding) => finding.kind === activeKind) ?? [];
  return <section className="vision-center" aria-labelledby="vision-title">
    <div className="vision-hero"><div><span className="eyebrow">BASOUL AI · VISION · EXPLICIT ONLY</span><h2 id="vision-title">Understand what you choose to share.</h2><p>BASOUL AI separates visible evidence from inference, cites regions, and deletes temporary visual context by default.</p></div><span className={`capture-indicator ${capturing ? "active" : ""}`} role="status">{capturing ? "CAPTURE ACTIVE" : "NO BACKGROUND CAPTURE"}</span></div>
    <div className="vision-actions" aria-label="Visual input actions">
      <label className="upload-action">Upload image or document<input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pptx" onChange={selectFile} /></label>
      <button onClick={captureScreen} disabled={capturing}>Capture screen</button>
      <button onClick={() => { setMode("architecture"); inputRef.current?.click(); }}>Architecture review</button>
      <button onClick={() => source ? setStatus("Region selection prepared — upload or capture remains user-controlled") : setStatus("Add a visual source before selecting a region")}>Select region</button>
      <button className="danger-soft" onClick={clearContext}>Clear visual context</button>
    </div>
    <div className="privacy-strip"><b>Privacy status</b><span>{status}</span><span>Biometrics off</span><span>Retention: delete by default</span></div>
    {source ? <div className="vision-layout">
      <section className="source-panel"><div className="panel-heading"><span><small>SOURCE</small><h3>{source.name}</h3></span><span>{mode}</span></div>{source.previewUrl ? <div className="visual-preview"><Image src={source.previewUrl} alt="User-provided visual preview" fill sizes="(max-width: 900px) 100vw, 42vw" unoptimized /></div> : <div className="document-placeholder"><strong>{source.mimeType === "application/pdf" ? "PDF" : "SCREEN"}</strong><span>Temporary preview context</span></div>}<dl><div><dt>Capture</dt><dd>{source.capturedBy}</dd></div><div><dt>Storage</dt><dd>Not persisted</dd></div><div><dt>Identity</dt><dd>Face recognition disabled</dd></div></dl><button className="primary-action" onClick={analyze}>Analyze visual evidence</button></section>
      <section className="evidence-panel" aria-live="polite"><div className="panel-heading"><span><small>ANALYSIS</small><h3>{analysis?.summary ?? "Ready for analysis"}</h3></span>{analysis ? <span>{analysis.provider} · complete</span> : null}</div>{analysis ? <><div className="finding-tabs" role="tablist" aria-label="Finding type"><button role="tab" aria-selected={activeKind === "observed"} onClick={() => setActiveKind("observed")}>Observed</button><button role="tab" aria-selected={activeKind === "inferred"} onClick={() => setActiveKind("inferred")}>Inferred</button></div><div className="finding-list">{visibleFindings.map((finding) => <article key={finding.id}><div><b>{finding.statement}</b><small>Evidence: {finding.evidenceIds.join(", ")}</small></div><span>{Math.round(finding.confidence * 100)}% confidence</span></article>)}</div><div className="citation-list"><h4>Visual citations</h4>{analysis.evidence.map((item) => <code key={item.id}>[{item.id}] page {item.page ?? 1} · {item.region?.label ?? "source"}</code>)}</div>{analysis.architecture ? <ArchitectureReview analysis={analysis} /> : null}<div className="warning-box">{analysis.warnings.join(" ")}</div><button onClick={exportAnalysis}>Export analysis</button></> : <p className="empty-state">No inference is generated until you explicitly start analysis.</p>}</section>
    </div> : <div className="vision-empty"><strong>No visual context</strong><p>Upload a supported source or explicitly request a one-time screen capture. BASOUL AI never monitors the screen in the background.</p></div>}
  </section>;
}

function ArchitectureReview({ analysis }: { analysis: VisionAnalysis }) {
  const architecture = analysis.architecture!;
  return <section className="architecture-review"><div className="panel-heading"><span><small>ARCHITECTURE REVIEW</small><h3>{architecture.planType}</h3></span><span>Foundation</span></div><div className="architecture-columns"><div><h4>Rooms</h4>{architecture.rooms.map((room) => <span key={room}>{room}</span>)}</div><div><h4>Issues & ambiguity</h4>{architecture.issues.map((issue) => <span key={issue}>{issue}</span>)}</div><div><h4>Questions</h4>{architecture.questions.map((question) => <span key={question}>{question}</span>)}</div></div></section>;
}
