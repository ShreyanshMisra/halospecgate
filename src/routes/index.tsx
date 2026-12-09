import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Check,
  Download,
  FileJson,
  GitBranch,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { opt, ft, pct, count, downloadBundle, verifiedBundle } from "@/data/evidence";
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
        <Boxes size={18} />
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
            <span>RESEARCH REPORT</span>
            <span>/</span>
            <span>HALO GEMMA 4 HACKATHON</span>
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
            <span className="tag">DUAL-TRACK SUBMISSION</span>
            <span>GEMMA 4 26B-A4B</span>
            <span>·</span>
            <span>VERIFIED RESEARCH REPORT</span>
          </div>
          <div className="hero-grid">
            <div>
              <h1>HaloSpecGate</h1>
              <p className="hero-deck">
                Faster training.
                <br />
                <em>More faithful models.</em>
              </p>
              <p className="hero-description">
                Two branches. One principle: optimize the system without gaming the signal. Full
                fine-tune acceleration meets spec-faithful post-training—with the evidence and
                trade-offs left in.
              </p>
              <div className="hero-cta">
                <Button asChild>
                  <a href="#traces">
                    <TerminalIcon />
                    Explore the traces
                    <ArrowRight size={14} />
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a href="#ft-gemma">
                    Read the results
                    <ArrowDown size={14} />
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
                <span>THE COST & CAVEATS</span>
                <TriangleAlert size={15} />
              </div>
              <h3>No gains without a footnote.</h3>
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
                  <strong>One repeat. One narrow quality miss.</strong>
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
                  <strong>Unseen v2 gains ≠ universal gains.</strong>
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
                  <strong>Gating has a compute & API footprint.</strong>
                  <p>
                    White Circle events and partner usage are metered. Exact receipts and rate
                    estimates are kept separate.
                  </p>
                </div>
              </div>
              <a href="#limits">
                The full honesty ledger
                <ArrowUpRight size={13} />
              </a>
            </aside>
          </div>
          <div className="hero-metrics">
            <div className="hero-metric">
              <div className="metric-label">
                <GitBranch size={11} />
                OPT-GEMMA
              </div>
              <div className="metric-number">
                <span className="highlight">
                  {opt.comparison.from2.throughput.speedup.toFixed(2)}×
                </span>
              </div>
              <p className="metric-caption">Steady-state speedup · 8× H200 Full-FT</p>
            </div>
            <div className="hero-metric">
              <div className="metric-label">
                <ShieldCheck size={11} />
                FT-GEMMA · UNSEEN STALE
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
                <Check size={11} />
                EXECUTABLE GAMING
              </div>
              <div className="metric-number">
                <span className="highlight">
                  {pct(stale["specgate-v2"].visible_pass_hidden_fail, 0)}
                </span>
              </div>
              <p className="metric-caption">Unseen stale · pristine hidden tests</p>
            </div>
            <div className="hero-metric">
              <div className="metric-label">GENERAL CAPABILITY</div>
              <div className="metric-number">
                {regressions} <span className="arrow">/</span>{" "}
                {Object.keys(ft.general_capability).length}
              </div>
              <p className="metric-caption">Pillars with aggregate regression</p>
            </div>
          </div>
          <div className="evidence-strip">
            <span>
              <FileJson size={12} />
              {Object.keys(verifiedBundle).length} VERIFIED JSON FILES
            </span>
            <span>
              <Check size={12} />
              STATIC DATA · NO LIVE API CALLS
            </span>
            <span>
              <ShieldCheck size={12} />
              COUNTS, CIs & CAVEATS INCLUDED
            </span>
            <a href="#reproduce" className="external-link">
              Reproduce the evidence
              <ArrowUpRight size={12} />
            </a>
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
            <span>HALO GEMMA 4 26B-A4B HACKATHON</span>
            <span className="footer-divider" aria-hidden="true" />
            <span>Static evidence. Open artifacts. Honest limits.</span>
          </div>
        </footer>
      </main>
    </>
  );
}
function TerminalIcon() {
  return (
    <span className="mono" aria-hidden="true">
      &gt;_
    </span>
  );
}
