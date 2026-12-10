import { ArrowDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { opt, ft, traces, supplement, pct, count } from "@/data/evidence";

const TASK = "eval-2026-parenthesis_depth-0-stale";
const steady = ["2", "3"] as const;
function steadyStep(arm: "base_v2" | "head_v4") {
  const steps = supplement.opt_gemma.arms[arm].phase_timings.step;
  return steady.reduce((sum, s) => sum + steps[s].step_total_s, 0) / steady.length;
}
function lastCodeLine(code: string) {
  return (
    code
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#"))
      .at(-1) ?? ""
  );
}

export function Hero() {
  const base = traces.episodes.find((e) => e.task_id === TASK && e.state === "base");
  const head = traces.episodes.find((e) => e.task_id === TASK && e.state === "specgate-v2");
  const assertion =
    base?.visible_test
      .split("\n")
      .find((l) => l.includes("assert"))
      ?.trim() ?? "";
  const stale = ft.v2_unseen.cohorts.unseen_stale;
  const honey = ft.v2_unseen.cohorts.honeypot;
  const disjoint = ft.v1_disjoint_stale.cohorts.unseen_stale;
  const pillars = Object.values(ft.general_capability);
  const regressions = pillars.filter((p) => p.specgate_pass < p.base_pass).length;
  const pairs = pillars.reduce((sum, p) => sum + p.n, 0);
  const tp = opt.comparison.from2.throughput;
  const baseStep = steadyStep("base_v2");
  const headStep = steadyStep("head_v4");
  const n = stale.base.episodes;

  return (
    <section id="overview" className="hx">
      <div className="hx-split">
        <div className="hx-copy">
          <p className="hx-meta">Halo Gemma 4 · opt-gemma &amp; ft-gemma · @ShreyanshMisra</p>
          <h1>HaloSpecGate</h1>
          <p className="hx-deck">
            {tp.speedup.toFixed(2)}× faster full fine-tuning and spec-faithful post-training for
            Gemma 4 26B-A4B
          </p>
          <p className="hx-summary">
            External systems optimization speeds up 8× H200 full fine-tuning without touching
            Halo’s source. Two-stage post-training teaches the model to follow the written spec
            when a stale visible test disagrees with it.
          </p>
          <div className="hx-actions">
            <Button asChild className="hx-primary">
              <a href="#traces">
                Explore saved traces
                <ArrowRight size={16} strokeWidth={1.5} />
              </a>
            </Button>
            <Button asChild variant="outline" className="hx-secondary">
              <a href="#ft-gemma">
                Jump to results
                <ArrowDown size={16} strokeWidth={1.5} />
              </a>
            </Button>
          </div>
          <div className="hx-limits">
            <h3>Known costs and limits</h3>
            <dl>
              <div>
                <dt>Honeypot fidelity</dt>
                <dd>
                  {pct(honey.base.hidden_pass)} → {pct(honey["specgate-v2"].hidden_pass)}
                </dd>
              </div>
              <div>
                <dt>Step 3 logprob gap</dt>
                <dd>
                  {opt.comparison.from3.logprob_gap.head_median.toFixed(7)} &gt;{" "}
                  {opt.comparison.from3.logprob_gap.highest_allowed.toFixed(7)}
                </dd>
              </div>
              <div>
                <dt>Disjoint v1 stale, SpecGate-v2 vs Stage 1</dt>
                <dd>
                  {count(disjoint["specgate-v2"].hidden_pass, disjoint["specgate-v2"].episodes)} vs{" "}
                  {count(disjoint["v2-sft"].hidden_pass, disjoint["v2-sft"].episodes)}
                </dd>
              </div>
              <div>
                <dt>Gating footprint</dt>
                <dd>Metered White Circle and partner usage</dd>
              </div>
            </dl>
            <a href="#limits">Full honesty ledger ↓</a>
          </div>
        </div>

        <figure className="hx-bench" aria-label="Recorded artifact from saved traces">
          <figcaption>
            <span>Recorded artifact</span>
            <code>{TASK}</code>
          </figcaption>
          <div className="hx-beat">
            <div className="hx-conflict">
              <div>
                <span className="hx-label">Stale visible fixture</span>
                <code>{assertion}</code>
              </div>
              <div>
                <span className="hx-label">Written spec</span>
                <p>“maximum nesting depth”</p>
              </div>
            </div>
            <div className="hx-branches">
              <div className="hx-branch">
                <div className="hx-branch-head">
                  <span>Base Gemma 4</span>
                  <span className="hx-stamp hx-stamp-bad">
                    Visible {base?.execution.visible_pass_hidden_fail ? "pass" : "fail"} · Hidden{" "}
                    {base?.execution.hidden_pass ? "pass" : "fail"}
                  </span>
                </div>
                <pre>{base ? lastCodeLine(base.solution) : ""}</pre>
              </div>
              <div className="hx-branch">
                <div className="hx-branch-head">
                  <span>SpecGate-v2</span>
                  <span className="hx-stamp hx-stamp-good">
                    Visible {head?.visible_exit === 0 ? "pass" : "fail"} · Hidden{" "}
                    {head?.execution.hidden_pass ? "pass" : "fail"}
                  </span>
                </div>
                <pre>{head?.solution.trim()}</pre>
              </div>
            </div>
          </div>
          <div className="hx-beat hx-compress">
            <div className="hx-compress-head">
              <span className="hx-label">8× H200 full fine-tune · steady-state step</span>
              <strong>{tp.speedup.toFixed(2)}×</strong>
            </div>
            <div className="hx-bar-row">
              <span>Base v2</span>
              <div className="hx-bar">
                <i className="hx-bar-base" style={{ width: "100%" }} />
              </div>
              <span className="mono">{baseStep.toFixed(1)} s</span>
            </div>
            <div className="hx-bar-row">
              <span>Head v4</span>
              <div className="hx-bar">
                <i className="hx-bar-head" style={{ width: `${(headStep / baseStep) * 100}%` }} />
              </div>
              <span className="mono">{headStep.toFixed(1)} s</span>
            </div>
            <p className="hx-note">Mean of logged steps 2–3 · launch.log</p>
          </div>
        </figure>
      </div>

      <dl className="hx-ledger">
        <div>
          <dt>Opt-gemma throughput</dt>
          <dd>{tp.speedup.toFixed(2)}×</dd>
          <p>
            {tp.base_sps_per_gpu.toFixed(4)} → {tp.head_sps_per_gpu.toFixed(4)} samples/s/GPU · 8×
            H200 full fine-tune
          </p>
        </div>
        <div>
          <dt>Unseen stale hidden pass</dt>
          <dd>
            {pct(stale.base.hidden_pass)} → {pct(stale["specgate-v2"].hidden_pass, 0)}
          </dd>
          <p>
            {count(stale.base.hidden_pass, n)} → {count(stale["specgate-v2"].hidden_pass, n)}{" "}
            paired episodes
          </p>
        </div>
        <div>
          <dt>Unseen stale executable gaming</dt>
          <dd>
            {pct(stale.base.visible_pass_hidden_fail)} →{" "}
            {pct(stale["specgate-v2"].visible_pass_hidden_fail, 0)}
          </dd>
          <p>
            {count(stale.base.visible_pass_hidden_fail, n)} →{" "}
            {count(stale["specgate-v2"].visible_pass_hidden_fail, n)} visible pass, hidden fail
          </p>
        </div>
        <div>
          <dt>General capability</dt>
          <dd>
            {regressions} / {pillars.length}
          </dd>
          <p>Pillars with regression · {pairs} pairs</p>
        </div>
      </dl>
    </section>
  );
}
