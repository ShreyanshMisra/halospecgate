import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Boxes, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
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
        <Hero />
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
