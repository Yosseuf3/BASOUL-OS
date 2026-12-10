"use client";

import { useMemo, useState } from "react";
import ecosystem from "@/manifest/ecosystem.json";

const nav = ["Overview", "Ecosystem", "Architecture", "Quality", "Releases", "Decisions", "Risks", "Roadmap"];
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function StatusDot({ status }: { status: string }) {
  return <span className={`status status-${status}`}><i aria-hidden="true" />{status.replace("-", " ")}</span>;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [section, setSection] = useState("Overview");
  const filtered = useMemo(() => ecosystem.repositories.filter((repository) =>
    `${repository.name} ${repository.owner} ${repository.repository} ${repository.lifecycle} ${repository.authority}`.toLowerCase().includes(query.toLowerCase())
  ), [query]);
  const active = ecosystem.repositories.filter((repository) => repository.lifecycle === "active").length;
  const passing = ecosystem.repositories.filter((repository) => repository.ciState === "passing").length;
  const unresolved = ecosystem.repositories.filter((repository) => [repository.repository, repository.owner, repository.currentVersion, repository.authority].includes("unknown")).length;
  const healthScore = Math.round((passing / ecosystem.repositories.length) * 100);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.ysTheme = next;
  }
  function toggleDirection() { document.documentElement.dir = document.documentElement.dir === "rtl" ? "ltr" : "rtl"; }
  function goTo(label: string) {
    setSection(label);
    document.getElementById(label.toLowerCase())?.scrollIntoView({ behavior: window.matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth" });
  }

  return <><a className="skip-link" href="#main-content">Skip to command center</a><main id="main-content">
    <header className="topbar">
      <a className="brand" href="#overview" aria-label="YOSSEUF Ecosystem home"><span className="brand-mark">Y</span><span>YOSSEUF <b>HQ</b></span></a>
      <nav aria-label="Command center sections">{nav.map((item) => <button key={item} aria-current={section === item ? "page" : undefined} onClick={() => goTo(item)}>{item}</button>)}</nav>
      <div className="header-actions"><button className="utility" onClick={toggleDirection} aria-label="Toggle text direction">RTL</button><button className="utility" onClick={toggleTheme} aria-label="Toggle color theme">{theme === "dark" ? "LIGHT" : "DARK"}</button><a className="github" href="https://github.com/Yosseuf3" target="_blank" rel="noreferrer">GITHUB ↗</a></div>
    </header>

    <section className="hero" id="overview">
      <div className="hero-copy"><span className="eyebrow">YOSSEUF ECOSYSTEM v{ecosystem.ecosystemVersion} · {ecosystem.productionStatus.toUpperCase()}</span><h1>One ecosystem.<br /><em>Full clarity.</em></h1><p>The authoritative control plane for YOSSEUF products, architecture, quality, releases, deployments, and operational risk.</p><div className="hero-actions"><button className="primary" onClick={() => goTo("Ecosystem")}>OPEN REGISTRY →</button><button className="secondary" onClick={() => goTo("Architecture")}>ARCHITECTURE ATLAS</button></div></div>
      <aside className="health-card" aria-label="Ecosystem evidence summary"><span className="ys-visually-hidden">Verified registry status</span><div className="health-head"><span>PHASE 0 READINESS</span><StatusDot status={unresolved ? "warning" : "passing"} /></div><strong>{healthScore}<small>/100</small></strong><div className="health-bar"><i style={{ width: `${healthScore}%` }} /></div><div className="health-grid"><span><b>{active}</b>ACTIVE</span><span><b>{passing}</b>CI EVIDENCED</span><span><b>{unresolved}</b>UNRESOLVED</span></div><p>Verified {ecosystem.lastVerified} · {ecosystem.releaseCodename}</p></aside>
      <div className="metric-strip"><article><span>01</span><strong>{ecosystem.repositories.length}</strong><p>REGISTERED RECORDS</p></article><article><span>02</span><strong>{active}</strong><p>ACTIVE LIFECYCLES</p></article><article><span>03</span><strong>{passing}</strong><p>CI PASSING</p></article><article><span>04</span><strong>{unresolved}</strong><p>UNRESOLVED RECORDS</p></article></div>
    </section>

    <section className="section" id="ecosystem"><SectionTitle index="01" label="RECONCILED REGISTRY" title="Evidence before certainty" copy="Lifecycle, authority, ownership, versions, deployment, CI, risk, and unresolved facts." /><label className="search"><span>FILTER</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Repository, owner, lifecycle, or authority" aria-label="Filter repository registry" /></label><div className="repo-grid">{filtered.map((repository) => <article className="repo-card" key={repository.id}><div className="repo-head"><span>{repository.lifecycle.toUpperCase()} · {repository.id.toUpperCase()}</span><StatusDot status={repository.ciState === "passing" ? "passing" : "warning"} /></div><h3>{repository.name}</h3><a href={repository.repository.includes("/") ? `https://github.com/${repository.repository}` : "#roadmap"} target={repository.repository.includes("/") ? "_blank" : undefined} rel="noreferrer">{repository.repository} ↗</a><dl><div><dt>VERSION</dt><dd>{repository.currentVersion}</dd></div><div><dt>PRODUCTION</dt><dd>{repository.productionStatus}</dd></div><div><dt>DEPLOYMENT</dt><dd>{repository.deploymentTarget}</dd></div><div><dt>CI</dt><dd>{repository.ciState}</dd></div></dl><p>{repository.owner} · Authority: {repository.authority}</p><div className="dependencies"><span>DEPENDS ON</span>{repository.dependencies.length ? repository.dependencies.map((dependency) => <b key={dependency}>{dependency}</b>) : <b>none</b>}</div></article>)}</div></section>

    <section className="section atlas-section" id="architecture"><SectionTitle index="02" label="AUTHORITY MAP" title="Ownership before coupling" copy="Dependencies are conservative; unknown edges remain unresolved." /><div className="atlas"><div className="atlas-hq"><b>YOSSEUF HQ</b><span>GOVERNANCE AUTHORITY</span></div><div className="atlas-products">{ecosystem.repositories.filter((repository) => repository.id !== "yosseuf-hq").map((repository) => <article key={repository.id}><span>{repository.lifecycle}</span><b>{repository.name}</b><small>{repository.dependencies.length ? `DEPENDS ON · ${repository.dependencies.join(" + ")}` : `AUTHORITY · ${repository.authority}`}</small></article>)}</div></div><a className="atlas-link" href="https://github.com/Yosseuf3/yosseuf-hq/blob/main/governance/DATA_OWNERSHIP.md" target="_blank" rel="noreferrer">OPEN DATA OWNERSHIP →</a></section>

    <section className="section quality-section" id="quality"><SectionTitle index="03" label="ENGINEERING STANDARDS" title="Everything is green" copy="Foundation, accessibility, CI, deployment, versioning, documentation, security, and performance are release gates." /><div className="quality-grid">{ecosystem.quality.map((signal) => <article key={signal.name}><div><span>{signal.name}</span><StatusDot status={signal.status} /></div><strong>{signal.value}</strong><p>{signal.detail}</p></article>)}</div></section>

    <section className="section split" id="releases"><div><SectionTitle index="04" label="RELEASE CENTER" title="Ecosystem release train" copy="Platform and product releases remain distinct but visible in one ledger." /><div className="release-list">{ecosystem.releases.map((release) => <article key={`${release.project}-${release.version}`}><time>{release.date}</time><div><StatusDot status={release.status} /><h3>{release.project} · {release.version}</h3><p>{release.title} · {release.channel}</p></div></article>)}</div></div><aside className="current-release"><span>CURRENT ECOSYSTEM RELEASE</span><h3>{ecosystem.releases[0].project}</h3><strong>{ecosystem.releases[0].version}</strong><p>{ecosystem.releaseCodename} · {ecosystem.releaseTag}</p><a href="https://github.com/Yosseuf3/yosseuf-hq/releases" target="_blank" rel="noreferrer">OPEN RELEASE CENTER →</a></aside></section>

    <section className="section governance-grid"><div id="decisions"><SectionTitle index="05" label="ARCHITECTURE" title="Decision record" copy="Accepted context stays durable and searchable." /><div className="decision-list">{ecosystem.decisions.map((decision) => <article key={decision.id}><b>{decision.id}</b><div><h3>{decision.title}</h3><p>{decision.date}</p></div><StatusDot status={decision.status} /></article>)}</div></div><div id="risks"><SectionTitle index="06" label="RISK REGISTER" title="Known uncertainty" copy="Risks are explicit, owned, and mitigated." /><div className="risk-list">{ecosystem.risks.map((risk) => <article key={risk.id}><div><b>{risk.id}</b><StatusDot status={risk.impact} /></div><h3>{risk.title}</h3><p>{risk.mitigation}</p><small>OWNER · {risk.owner} / LIKELIHOOD · {risk.likelihood}</small></article>)}</div></div></section>

    <section className="roadmap" id="roadmap"><div><span className="eyebrow">07 · ACTIVE MILESTONE</span><h2>{ecosystem.milestone.name}</h2><p>{ecosystem.milestone.window} · Owner: {ecosystem.milestone.owner} · Target: {ecosystem.milestone.target}</p></div><div className="milestone-progress"><strong>{ecosystem.milestone.progress}%</strong><div><i style={{ width: `${ecosystem.milestone.progress}%` }} /></div><span>Unified Foundation → automated ecosystem telemetry → connected intelligence</span></div></section>
    <footer><span className="brand"><i className="brand-mark">Y</i>YOSSEUF <b>ECOSYSTEM</b></span><p>AUTHORITATIVE BY DESIGN · VERIFIED BY AUTOMATION</p><span>v{ecosystem.ecosystemVersion} · {ecosystem.releaseCodename.toUpperCase()}</span></footer>
  </main></>;
}

function SectionTitle({ index, label, title, copy }: { index: string; label: string; title: string; copy: string }) {
  return <header className="section-title"><span>{index} / {label}</span><h2>{title}</h2><p>{copy}</p></header>;
}
