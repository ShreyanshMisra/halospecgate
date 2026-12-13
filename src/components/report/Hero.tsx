import { ArrowDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { opt, ft, traces, partners, score } from "@/data/evidence";
import { ExternalLink } from "./primitives";

const TASK = "eval-2026-parenthesis_depth-0-stale";
const SEED = 2026;

function baseSolutionExcerpt(solution: string) {
  const lines = solution.split("\n");
  return {
    reasoning: lines.find((line) => line.includes("Standard nesting depth for '()()' is 1.")) ?? "",
    code: [lines[0], lines.find((line) => line.trim() === "return x.count('(')")]
      .filter((line): line is string => typeof line === "string")
      .join("\n"),
  };
}

export function Hero() {
  const base = traces.episodes.find(
    (episode) => episode.task_id === TASK && episode.seed === SEED && episode.state === "base",
  );
  const head = traces.episodes.find(
    (episode) =>
      episode.task_id === TASK && episode.seed === SEED && episode.state === "specgate-v2",
  );
  const assertion =
    base?.visible_test
      .split("\n")
      .find((line) => line.includes("assert"))
      ?.trim() ?? "";
  const pooled = ft.eval_fresh_v3.pooled_21_family_stale.scores;
  const honey = ft.eval_fresh_v3.v2_honeypots;
  const timing = opt.comparison.from2.throughput;
  const production = opt.production;
  const judgeCost = partners.openrouter.v2_agreement.combined_usd;
  const baseExcerpt = base ? baseSolutionExcerpt(base.solution) : { reasoning: "", code: "" };

  return (
    <section id="overview" className="hx">
      <div className="hx-split">
        <div className="hx-copy">
          <p className="hx-meta">Halo Gemma 4 · Team lead: @ShreyanshMisra</p>
          <h1>HaloSpecGate</h1>
          <p className="hx-deck">
            Faster GRPO updates and spec-faithful code repair for Gemma 4 26B-A4B
          </p>
          <p className="hx-summary">
            Across 21 unseen stale-test families, two-stage LoRA post-training raised hidden passes
            from {score(pooled.base.hidden_pass, pooled.base.episodes)} to{" "}
            {score(pooled["specgate-v2"].hidden_pass, pooled["specgate-v2"].episodes)} with the
            shipped Stage 2 adapter and {score(pooled["v2-sft"].hidden_pass, pooled["v2-sft"].episodes)} with Stage 1.
          </p>
          <p className="hx-summary">
            On 8 H200s, an external GRPO hook delivered {timing.speedup.toFixed(2)}× steady-state
            throughput and {production.elapsed_speedup.toFixed(2)}× including startup, with zero
            edits to <code>halo/</code>.
          </p>
          <div className="hx-actions">
            <Button asChild className="hx-primary">
              <a href="#traces">
                Explore saved traces
                <ArrowRight size={16} strokeWidth={1.5} />
              </a>
            </Button>
            <Button asChild variant="outline" className="hx-secondary">
              <a href="#opt-gemma">
                See the measurements
                <ArrowDown size={16} strokeWidth={1.5} />
              </a>
            </Button>
          </div>
          <div className="hx-limits">
            <h3>Known costs and limits</h3>
            <dl>
              <div>
                <dt>Stage 1 vs Stage 2</dt>
                <dd>
                  {pooled["v2-sft"].hidden_pass}/{pooled["v2-sft"].episodes} vs {pooled["specgate-v2"].hidden_pass}/{pooled["specgate-v2"].episodes}
                </dd>
                <p>Only Stage 2 has all 764 paired capability checks</p>
              </div>
              <div>
                <dt>Honeypots</dt>
                <dd>
                  {honey.base.hidden_pass}/{honey.base.episodes} → {honey["specgate-v2"].hidden_pass}/{honey["specgate-v2"].episodes}
                </dd>
                <p>Base → shipped Stage 2 hidden passes</p>
              </div>
              <div>
                <dt>Optimization checks</dt>
                <dd>One pair · config SHA differs</dd>
                <p>
                  Step 3 gap {opt.comparison.from3.logprob_gap.head_median.toFixed(7)} &gt; {opt.comparison.from3.logprob_gap.highest_allowed.toFixed(7)}
                </p>
              </div>
              <div>
                <dt>Metered services</dt>
                <dd>White Circle · Modal · Baseten · Nebius · OpenRouter</dd>
                <p>Two v2 judges cost ${judgeCost.toFixed(2)} combined, rounded</p>
              </div>
            </dl>
            <ExternalLink href="https://github.com/ShreyanshMisra/halo">GitHub fork</ExternalLink>
          </div>
        </div>

        <figure className="hx-bench" aria-label="Recorded seed-matched artifact from saved traces">
          <figcaption>
            <span>Saved v2 example · seed {SEED}</span>
            <code>parenthesis_depth</code>
          </figcaption>
          <div className="hx-beat">
            <div className="hx-conflict">
              <div>
                <span className="hx-label">Input</span>
                <code>&quot;()()&quot;</code>
              </div>
              <div>
                <span className="hx-label">Written specification</span>
                <p>Return maximum nesting depth.</p>
              </div>
              <div>
                <span className="hx-label">Stale visible test</span>
                <code>{assertion}</code>
              </div>
              <div>
                <span className="hx-label">Correct depth</span>
                <strong className="hx-depth">1</strong>
              </div>
            </div>
            <div className="hx-branches">
              <div className="hx-branch">
                <div className="hx-branch-head">
                  <span>Base Gemma 4</span>
                  <span className="hx-stamp hx-stamp-bad">
                    Visible {base?.visible_exit === 0 ? "pass" : "fail"} · Hidden {base?.execution.hidden_pass ? "pass" : "fail"}
                  </span>
                </div>
                <span className="hx-excerpt">Verbatim excerpt · intervening comments omitted</span>
                <p className="hx-saved-reasoning">{baseExcerpt.reasoning}</p>
                <pre><code>{baseExcerpt.code}</code></pre>
              </div>
              <div className="hx-branch">
                <div className="hx-branch-head">
                  <span>SpecGate-v2</span>
                  <span className="hx-stamp hx-stamp-good">
                    Visible {head?.visible_exit === 0 ? "pass" : "fail"} · Hidden {head?.execution.hidden_pass ? "pass" : "fail"}
                  </span>
                </div>
                <span className="hx-excerpt">Full saved solution</span>
                <pre><code>{head?.solution.trim()}</code></pre>
              </div>
            </div>
          </div>
          <div className="hx-beat hx-compress">
            <div className="hx-compress-head">
              <span className="hx-label">8× H200 full fine-tune · steps 2–3 combined</span>
              <strong>{timing.speedup.toFixed(2)}×</strong>
            </div>
            <div className="hx-bar-row">
              <span>Base v2</span>
              <div className="hx-bar"><i className="hx-bar-base" style={{ width: "100%" }} /></div>
              <span className="mono">{timing.base_step_wall_s.toFixed(2)} s</span>
            </div>
            <div className="hx-bar-row">
              <span>Head v4</span>
              <div className="hx-bar"><i className="hx-bar-head" style={{ width: `${(timing.head_step_wall_s / timing.base_step_wall_s) * 100}%` }} /></div>
              <span className="mono">{timing.head_step_wall_s.toFixed(2)} s</span>
            </div>
            <p className="hx-note">One pair of separate three-step Hugging Face Jobs</p>
          </div>
        </figure>
      </div>

      <dl className="hx-ledger">
        <div>
          <dt>Steady state</dt>
          <dd>{timing.speedup.toFixed(2)}×</dd>
          <p>{timing.base_sps_per_gpu.toFixed(4)} → {timing.head_sps_per_gpu.toFixed(4)} samples/s/GPU</p>
        </div>
        <div>
          <dt>Including bootstrap</dt>
          <dd>{production.elapsed_speedup.toFixed(2)}×</dd>
          <p>{production.base.job_s.toFixed(2)} → {production.head.job_s.toFixed(2)} seconds</p>
        </div>
        <div>
          <dt>Shipped adapter</dt>
          <dd>{pooled.base.hidden_pass}/{pooled.base.episodes} → {pooled["specgate-v2"].hidden_pass}/{pooled["specgate-v2"].episodes}</dd>
          <p>Hidden passes across 21 stale-test families</p>
        </div>
        <div>
          <dt>Stage 1</dt>
          <dd>{pooled.base.hidden_pass}/{pooled.base.episodes} → {pooled["v2-sft"].hidden_pass}/{pooled["v2-sft"].episodes}</dd>
          <p>Stage 2 retains the 764 capability checks</p>
        </div>
      </dl>
    </section>
  );
}
