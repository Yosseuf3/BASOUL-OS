import fs from "node:fs";
import path from "node:path";

type RepositoryRecord = {
  id: string;
  name: string;
  repository: string;
  lifecycle: string;
  currentVersion: string;
  productionStatus: string;
  deploymentTarget: string;
  authority: string;
  ciState: string;
  lastVerified: string;
};

type EcosystemManifest = {
  lastVerified: string;
  repositories: RepositoryRecord[];
};

function loadManifest(): EcosystemManifest {
  const file = path.join(process.cwd(), "manifest", "ecosystem.json");
  return JSON.parse(fs.readFileSync(file, "utf8")) as EcosystemManifest;
}

const capabilities = [
  ["Repository Explorer", "Canonical lifecycle, authority, deployment and CI state from HQ."],
  ["Architecture", "Product boundaries stay explicit: OS, AI, Accounting, Design System, HQ and LABS."],
  ["PMO", "Execution governance and historical PMO baselines are now owned inside HQ."],
  ["Integration Registry", "GitHub, Vercel and product surfaces are observed without duplicating product authority."],
  ["Engineering Standards", "Naming, testing, security, accessibility, documentation and release rules remain governed here."],
  ["Evidence", "Every current-state claim is tied to the HQ manifest or repository evidence."],
] as const;

export default function PortalPage() {
  const manifest = loadManifest();
  const active = manifest.repositories.filter((repo) => repo.lifecycle === "active" || repo.lifecycle === "experimental");
  const transition = manifest.repositories.filter((repo) => !active.includes(repo));

  return (
    <main style={{ maxWidth: 1220, margin: "0 auto", padding: "48px 24px 80px" }}>
      <header style={{ marginBottom: 40 }}>
        <p style={{ opacity: 0.7, letterSpacing: "0.12em", textTransform: "uppercase", fontSize: 12 }}>BASOUL HQ · Engineering Portal</p>
        <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 5.4rem)", lineHeight: 0.95, margin: "12px 0 18px" }}>One ecosystem. One source of truth.</h1>
        <p style={{ maxWidth: 760, fontSize: 18, lineHeight: 1.7, opacity: 0.82 }}>
          The useful engineering visibility previously hosted in YOSSEUF-Platform now lives inside HQ and reads the canonical HQ manifest directly.
        </p>
        <p style={{ marginTop: 14, fontSize: 13, opacity: 0.6 }}>Manifest verified: {manifest.lastVerified}</p>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14, marginBottom: 44 }}>
        {capabilities.map(([title, copy]) => (
          <article key={title} style={{ border: "1px solid rgba(127,127,127,.24)", borderRadius: 18, padding: 20 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 10px" }}>{title}</h2>
            <p style={{ margin: 0, lineHeight: 1.6, opacity: 0.72 }}>{copy}</p>
          </article>
        ))}
      </section>

      <section style={{ marginBottom: 46 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "end", marginBottom: 14, flexWrap: "wrap" }}>
          <div>
            <p style={{ opacity: 0.6, margin: 0 }}>Target active topology</p>
            <h2 style={{ fontSize: 30, margin: "5px 0 0" }}>Canonical repositories</h2>
          </div>
          <strong>{active.length} active / isolated</strong>
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {active.map((repo) => (
            <article key={repo.id} style={{ border: "1px solid rgba(127,127,127,.22)", borderRadius: 16, padding: "16px 18px", display: "grid", gridTemplateColumns: "minmax(210px,1.2fr) minmax(130px,.5fr) minmax(160px,.7fr) 2fr", gap: 16, alignItems: "center" }}>
              <div><strong>{repo.name}</strong><div style={{ opacity: 0.58, fontSize: 13 }}>{repo.repository}</div></div>
              <div><span style={{ opacity: 0.58, fontSize: 12 }}>Lifecycle</span><div>{repo.lifecycle}</div></div>
              <div><span style={{ opacity: 0.58, fontSize: 12 }}>CI / Deploy</span><div>{repo.ciState} · {repo.deploymentTarget}</div></div>
              <div style={{ opacity: 0.72, lineHeight: 1.45 }}>{repo.authority}</div>
            </article>
          ))}
        </div>
      </section>

      <section>
        <p style={{ opacity: 0.6, marginBottom: 6 }}>Migration control</p>
        <h2 style={{ fontSize: 30, marginTop: 0 }}>Transition / historical repositories</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 12 }}>
          {transition.map((repo) => (
            <article key={repo.id} style={{ border: "1px dashed rgba(127,127,127,.35)", borderRadius: 16, padding: 18 }}>
              <strong>{repo.name}</strong>
              <p style={{ margin: "8px 0 4px", opacity: 0.7 }}>{repo.repository}</p>
              <p style={{ margin: 0, fontSize: 13, opacity: 0.6 }}>{repo.lifecycle} · {repo.productionStatus}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
