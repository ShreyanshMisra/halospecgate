import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ft, downloadBundle } from "@/data/evidence";
import {
  ProblemSection,
  OptimizationSection,
  TrainingSection,
  HonestySection,
  ReproduceSection,
  PartnersSection,
} from "@/components/report/ResearchSections";
import { TraceExplorer } from "@/components/report/TraceExplorer";
import { Hero } from "@/components/report/Hero";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "HaloSpecGate — Faster Training. Faithful Models." },
      {
        name: "description",
        content:
          "The verified Halo Gemma 4 research report: 2.40× steady-state GRPO throughput, pooled 21-family spec-fidelity results, and 39 saved trace records.",
      },
      { property: "og:title", content: "HaloSpecGate — Verified Research & Trace Explorer" },
      {
        property: "og:description",
        content:
          "Explore the revised opt-gemma and ft-gemma results, honest caveats, curated trace comparisons, verified public commands, and platform receipts from five static evidence files.",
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
  ["limits", "Costs & limits"],
  ["traces", "Trace explorer"],
  ["reproduce", "Reproduce"],
  ["partners", "Platforms used"],
] as const;

function Index() {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-100px 0px -65% 0px", threshold: 0 },
    );
    for (const [id] of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header className="site-header">
        <div className="header-main">
          <a href="#overview" className="wordmark">HaloSpecGate</a>
          <nav className="header-actions" aria-label="Project links">
            <a href="https://github.com/ShreyanshMisra/halo" target="_blank" rel="noreferrer">GitHub</a>
            <a href={ft.hub_artifacts.model} target="_blank" rel="noreferrer">Hugging Face</a>
            <button type="button" onClick={downloadBundle}>Export JSON</button>
          </nav>
        </div>
      </header>

      <div className="report-shell">
        <aside className="margin-toc">
          <nav aria-label="Report sections">
            <p>Contents</p>
            {sections.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className={active === id ? "active" : ""}
                aria-current={active === id ? "location" : undefined}
                onClick={() => setActive(id)}
              >
                {label}
              </a>
            ))}
          </nav>
        </aside>

        <main className="report-main">
          <Hero />
          <ProblemSection />
          <OptimizationSection />
          <TrainingSection />
          <HonestySection />
          <TraceExplorer />
          <ReproduceSection />
          <PartnersSection />
          <footer className="report-footer">
            <a href="#overview" className="wordmark">HaloSpecGate</a>
            <p>HaloSpecGate · Gemma 4 26B-A4B · Static run artifacts and open limits</p>
          </footer>
        </main>
      </div>
    </>
  );
}
