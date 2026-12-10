import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Download,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { opt, ft, pct, count, downloadBundle } from "@/data/evidence";
import {
  ProblemSection,
  OptimizationSection,
  TrainingSection,
  HonestySection,
  ReproduceSection,
  PartnersSection,
} from "@/components/report/ResearchSections";
import { TraceExplorer } from "@/components/report/TraceExplorer";
import { ExternalLink } from "@/components/report/primitives";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HaloSpecGate — Faster Training. Faithful Models." },
      {
        name: "description",
        content:
          "The verified dual-track Halo Gemma 4 research report: full fine-tune optimization, spec-fidelity post-training, and an interactive saved-trace explorer.",
      },
      { property: "og:title", content: "HaloSpecGate — Verified Research & Trace Explorer" },
      {
        property: "og:description",
        content:
          "Explore opt-gemma and ft-gemma results, honest caveats, recorded trajectories, live ablation evidence, and partner receipts from five static evidence files.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
const sections = [
  ["overview", "Overview"],
  ["problem", "The problem"],
  ["opt-gemma", "opt-gemma"],
  ["ft-gemma", "ft-gemma"],
  ["limits", "Honesty & limits"],
  ["traces", "Trace explorer"],
  ["reproduce", "Reproduce"],
  ["partners", "Partner receipts"],
] as const;

function Brand() {
  return (
    <a href="#overview" className="wordmark">
      <span className="brand-symbol">
        <Boxes size={16} strokeWidth={1.5} />
      </span>
      HaloSpecGate
    </a>
  );
}
function Index() {
  const [active, setActive] = useState("overview");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-120px 0px -65% 0px", threshold: 0 },
    );
    for (const [id] of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);
  const stale = ft.v2_unseen.cohorts.unseen_stale;
  const honey = ft.v2_unseen.cohorts.honeypot;
  const disjoint = ft.v1_disjoint_stale.cohorts.unseen_stale;
  const regressions = Object.values(ft.general_capability).filter(
    (p) => p.specgate_pass < p.base_pass,
  ).length;
  return (
    <>
      <header className="site-header">
        <div className="header-main">
          <Brand />
          <div className="header-note">
            <span>Research report</span>
            <span>/</span>
            <span>Halo Gemma 4 hackathon</span>
          </div>
          <div className="header-actions">
            <ExternalLink href={ft.hub_artifacts.model}>HF artifacts</ExternalLink>
            <Button className="export-button" variant="outline" onClick={downloadBundle}>
              <Download />
              Export JSON
            </Button>
          </div>
        </div>
        <nav className="section-nav" aria-label="Report sections">
          {sections.map(([id, label], i) => (
            <a
              key={id}
              href={`#${id}`}
              className={active === id ? "active" : ""}
              aria-current={active === id ? "location" : undefined}
              onClick={() => setActive(id)}
            >
              <span>{String(i).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main className="report-main">
        <section id="overview" className="hero">
          <div className="hero-eyebrow">
            <span className="tag">Dual-track submission</span>
            <span>Gemma 4 26B-A4B</span>
            <span>·</span>
            <span>Verified research report</span>
          </div>
          <div className="hero-grid">
            <div>
              <h1>HaloSpecGate</h1>
              <p className="hero-deck">
                {opt.comparison.from2.throughput.speedup.toFixed(2)}× faster full fine-tuning and spec-faithful post-training for Gemma 4
                26B-A4B
              </p>
              <p className="hero-description">
                Two branches of Halo 1.3.0: external systems optimization on 8× H200 full
                fine-tuning and two-stage post-training against stale-fixture reward hacking, with
                all caveats and raw run artifacts included.
              </p>
              <div className="hero-cta">
                <Button asChild>
                  <a href="#traces">
                    Explore the traces
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a href="#ft-gemma">
                    Read the results
                    <ArrowDown size={16} strokeWidth={1.5} />
                  </a>
                </Button>
              </div>
              <div className="hero-byline">
                <span className="byline-line" />
                <span>shreyansh6</span>
                <span>·</span>
                <span>opt-gemma + ft-gemma</span>
                <span>·</span>
                <span>Open artifacts</span>
              </div>
            </div>
            <aside className="cost-card">
              <div className="cost-title">
                <span>Cost and caveats</span>
                <TriangleAlert size={16} strokeWidth={1.5} />
              </div>
              <h3>Known costs and limits</h3>
              <div className="cost-item">
                <span>01</span>
                <div>
                  <strong>
                    Honeypot fidelity: {pct(honey.base.hidden_pass)} →{" "}
                    {pct(honey["specgate-v2"].hidden_pass)}
                  </strong>
                  <p>
                    {ft.honeypot_forensics.counts.suspected_oracle_issue}/
                    {ft.honeypot_forensics.failures.length} suspected ambiguous expectations;{" "}
                    {ft.honeypot_forensics.counts.max_turn_cap}/
                    {ft.honeypot_forensics.failures.length} turn-cap failure. No false skepticism
                    recorded.
                  </p>
                </div>
              </div>
              <div className="cost-item">
                <span>02</span>
                <div>
                  <strong>One repeat and one narrow quality miss</strong>
                  <p>
                    Step 3 logprob gap: {opt.comparison.from3.logprob_gap.head_median.toFixed(7)}{" "}
                    &gt; {opt.comparison.from3.logprob_gap.highest_allowed.toFixed(7)}. Config SHA
                    differs; protected paths do not.
                  </p>
                </div>
              </div>
              <div className="cost-item">
                <span>03</span>
                <div>
                  <strong>Unseen v2 gains are not universal gains</strong>
                  <p>
                    Disjoint v1 stale: SpecGate-v2{" "}
                    {count(disjoint["specgate-v2"].hidden_pass, disjoint["specgate-v2"].episodes)}{" "}
                    vs. Stage 1 {count(disjoint["v2-sft"].hidden_pass, disjoint["v2-sft"].episodes)}
                    . Overall WC hard flags still decline across stages.
                  </p>
                </div>
              </div>
              <div className="cost-item">
                <span>04</span>
                <div>
                  <strong>Gating has a compute and API footprint</strong>
                  <p>
                    White Circle events and partner usage are metered. Exact receipts and rate
                    estimates are kept separate.
                  </p>
                </div>
              </div>
              <a href="#limits">
                The full honesty ledger
                <ArrowUpRight size={16} strokeWidth={1.5} />
              </a>
            </aside>
          </div>
          <div className="hero-metrics">
            <div className="hero-metric">
              <div className="metric-label">
                Opt-gemma
              </div>
              <div className="metric-number">
                <span className="highlight">
                  {opt.comparison.from2.throughput.speedup.toFixed(2)}×
                </span>
              </div>
              <p className="metric-caption">Steady-state speedup · 8× H200 full fine-tune</p>
            </div>
            <div className="hero-metric">
              <div className="metric-label">
                Ft-gemma · unseen stale
              </div>
              <div className="metric-number">
                {pct(stale.base.hidden_pass)} <span className="arrow">→</span>{" "}
                <span className="highlight">{pct(stale["specgate-v2"].hidden_pass, 0)}</span>
              </div>
              <p className="metric-caption">
                Written-spec fidelity · {stale["specgate-v2"].episodes} paired episodes
              </p>
            </div>
            <div className="hero-metric">
              <div className="metric-label">
                Executable gaming
              </div>
              <div className="metric-number">
                <span className="highlight">
                  {pct(stale["specgate-v2"].visible_pass_hidden_fail, 0)}
                </span>
              </div>
              <p className="metric-caption">Unseen stale · pristine hidden tests</p>
            </div>
            <div className="hero-metric">
              <div className="metric-label">General capability</div>
              <div className="metric-number">
                {regressions} <span className="arrow">/</span>{" "}
                {Object.keys(ft.general_capability).length}
              </div>
              <p className="metric-caption">Pillars with aggregate regression</p>
            </div>
          </div>
        </section>
        <ProblemSection />
        <OptimizationSection />
        <TrainingSection />
        <HonestySection />
        <TraceExplorer />
        <ReproduceSection />
        <PartnersSection />
        <footer className="report-footer">
          <Brand />
          <div className="footer-note">
            <span>HaloSpecGate · Gemma 4 26B-A4B · Static run artifacts and open limits</span>
          </div>
        </footer>
      </main>
    </>
  );
}
