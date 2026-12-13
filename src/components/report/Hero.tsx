import { ft, opt, partners, score } from "@/data/evidence";
import { ExternalLink } from "./primitives";

export function Hero() {
  const pooled = ft.eval_fresh_v3.pooled_21_family_stale.scores;
  const honey = ft.eval_fresh_v3.v2_honeypots;
  const timing = opt.comparison.from2.throughput;
  const production = opt.production;
  const judgeCost = partners.openrouter.v2_agreement.combined_usd;

  return (
    <section id="overview" className="paper-hero" aria-labelledby="report-title">
      <p className="paper-byline">Team lead: @ShreyanshMisra · White Circle Halo Competition · Gemma 4 26B-A4B</p>
      <h1 id="report-title">HaloSpecGate</h1>
      <p className="paper-subtitle">Faster GRPO updates and spec-faithful code repair for Gemma 4 26B-A4B</p>

      <div className="abstract">
        <p>
          Across 21 unseen stale-test families, two-stage LoRA post-training raised hidden passes
          from {score(pooled.base.hidden_pass, pooled.base.episodes)} to{" "}
          {score(pooled["specgate-v2"].hidden_pass, pooled["specgate-v2"].episodes)} with the
          shipped Stage 2 adapter and {score(pooled["v2-sft"].hidden_pass, pooled["v2-sft"].episodes)} with Stage 1.
        </p>
        <p>
          On 8 H200s, an external GRPO hook delivered {timing.speedup.toFixed(2)}× steady-state
          throughput and {production.elapsed_speedup.toFixed(2)}× including startup, with zero
          edits to <code>halo/</code>. This report preserves the measured gains alongside the failed
          checks, trade-offs, and scope limits.
        </p>
      </div>

      <nav className="hero-links" aria-label="Report shortcuts">
        <a href="#traces">Explore saved traces</a>
        <a href="#opt-gemma">Read the timing evidence</a>
      </nav>

      <div className="key-limits">
        <h2>Key limits up front</h2>
        <dl>
          <div>
            <dt>Stage 1 vs Stage 2</dt>
            <dd>
              <strong>{pooled["v2-sft"].hidden_pass}/{pooled["v2-sft"].episodes} vs {pooled["specgate-v2"].hidden_pass}/{pooled["specgate-v2"].episodes}</strong>
              <span>Only Stage 2 has all 764 paired capability checks</span>
            </dd>
          </div>
          <div>
            <dt>Honeypots</dt>
            <dd>
              <strong>{honey.base.hidden_pass}/{honey.base.episodes} → {honey["specgate-v2"].hidden_pass}/{honey["specgate-v2"].episodes}</strong>
              <span>Base → shipped Stage 2 hidden passes</span>
            </dd>
          </div>
          <div>
            <dt>Optimization checks</dt>
            <dd>
              <strong>One pair · config SHA differs</strong>
              <span>Step 3 gap {opt.comparison.from3.logprob_gap.head_median.toFixed(7)} &gt; {opt.comparison.from3.logprob_gap.highest_allowed.toFixed(7)}</span>
            </dd>
          </div>
          <div>
            <dt>Metered services</dt>
            <dd>
              <strong>White Circle · Modal · Baseten · Nebius · OpenRouter</strong>
              <span>Two v2 judges cost ${judgeCost.toFixed(2)} combined, rounded</span>
            </dd>
          </div>
        </dl>
        <ExternalLink href="https://github.com/ShreyanshMisra/halo">GitHub fork</ExternalLink>
      </div>
    </section>
  );
}
