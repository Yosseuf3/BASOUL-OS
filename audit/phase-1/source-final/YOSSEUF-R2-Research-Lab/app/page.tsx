import experiments from "../registry/experiments.json";
import hypotheses from "../registry/hypotheses.json";
import findings from "../registry/findings.json";
import promotions from "../registry/promotions.json";

const tracks = [
  ["MA", "Multi-Agent Intelligence", "Planner, executor, reviewer systems", "R2-MA-001"],
  ["LOCAL", "Local & Offline", "Private, resilient intelligence", "R2-LOCAL-001"],
  ["MEM", "Cognitive Memory", "Long-horizon continuity with provenance", "R2-MEM-001"],
  ["MM", "Multimodal Reasoning", "Grounded plan and document analysis", "R2-MM-001"],
  ["PRES", "Adaptive Presence", "Accessible, non-manipulative presence", "Candidate design"],
  ["HAC", "Human–AI Collaboration", "Evidence, alternatives, reversible action", "R2-HAC-001"],
  ["SPATIAL", "Spatial Interfaces", "Safe 3D interaction architecture", "Candidate design"],
  ["ARCH", "Personal Intelligence", "Future provider-neutral architecture", "Candidate design"],
];

export default function Home() {
  return (
    <main>
      <header className="hero">
        <nav><span className="brand"><i className="basoul-wordmark" aria-hidden="true" /><b>LABS / R2</b></span><span className="release">RESEARCH FOUNDATION · v0.1.0</span></nav>
        <div className="warning"><b>EXPERIMENTAL</b><span>NOT FOR PRODUCTION</span></div>
        <p className="eyebrow">BASOUL LABS · INTELLIGENCE RESEARCH</p>
        <h1>Measure the future.<br/><em>Protect the present.</em></h1>
        <p className="lede">An isolated, evidence-driven BASOUL research environment for high-risk intelligence work. BASOUL AI · R1 remains stable; nothing crosses the boundary without proof and an explicit promotion decision.</p>
        <div className="statusline"><span className="pulse"/> Safety boundary active <span>·</span> Offline by default <span>·</span> External writes disabled</div>
      </header>

      <section className="metrics" aria-label="Research summary">
        <article><span>TRACKS</span><strong>{tracks.length}</strong><small>FOUNDATIONS ACTIVE</small></article>
        <article><span>EXPERIMENTS</span><strong>{experiments.length}</strong><small>ALL DRY-RUN</small></article>
        <article><span>HYPOTHESES</span><strong>{hypotheses.length}</strong><small>REGISTERED</small></article>
        <article><span>API SPEND</span><strong>$0.00</strong><small>NO LIVE RUNS</small></article>
      </section>

      <section className="panel tracks">
        <div className="section-head"><div><p className="eyebrow">RESEARCH PORTFOLIO</p><h2>Active tracks</h2></div><span>08 FOUNDATIONS</span></div>
        <div className="track-grid">{tracks.map((track, i) => <article key={track[0]}><div className="track-top"><span>{String(i + 1).padStart(2,"0")}</span><b>{track[0]}</b></div><h3>{track[1]}</h3><p>{track[2]}</p><small>{track[3]}</small></article>)}</div>
      </section>

      <section className="split">
        <div className="panel"><div className="section-head"><div><p className="eyebrow">EXPERIMENT QUEUE</p><h2>Controlled starts</h2></div><span>{experiments.length} DESIGNED</span></div>
          <div className="experiment-list">{experiments.map((e) => <article key={e.id}><div><span className="id">{e.id}</span><h3>{e.title}</h3><p>{e.successCriteria[0]}</p></div><div className="badges"><span>{e.status}</span><span>${e.budget.maxCostUsd}</span><span>{e.privacyClassification}</span></div></article>)}</div>
        </div>
        <aside className="panel gate"><p className="eyebrow">BASOUL AI · R1 PROMOTION GATE</p><h2>Evidence before adoption.</h2><div className="gate-count"><strong>{promotions.length}</strong><span>PROMOTION<br/>CANDIDATES</span></div><ol><li>Measured success</li><li>Reproducible tests</li><li>Security & privacy review</li><li>Architecture decision record</li><li>Migration & rollback plan</li><li>Explicit human decision</li></ol><p className="gate-note">Promotion never means automatic merge.</p></aside>
      </section>

      <section className="panel evidence"><div className="section-head"><div><p className="eyebrow">EVIDENCE LEDGER</p><h2>Findings, including failure</h2></div><span>{findings.length} RECORDED</span></div><div className="empty"><span>◇</span><h3>No experimental claims yet</h3><p>Baseline runs require explicit approval. Negative results will be retained here with the same status as positive findings.</p></div></section>

      <footer><span>BASOUL LABS · R2 RESEARCH</span><p>Isolated from the BASOUL AI · R1 stable product line.</p><span>SAFETY: NOMINAL · LIVE PROVIDERS: OFF</span></footer>
    </main>
  );
}
