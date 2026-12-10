import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ablationRows, supplement } from "@/data/evidence";
import { Status } from "./primitives";

const phases = [
  ["rollout_wait_s", "Rollout wait", "phase-rollout"],
  ["no_grad_s", "No-grad", "phase-no-grad"],
  ["backward_s", "Backward", "phase-backward"],
  ["weight_sync_s", "Weight sync", "phase-sync"],
  ["optimizer_s", "Optimizer", "phase-optimizer"],
] as const;
const SCALE_S = 520;
const keyPhases = new Set(["no_grad_s", "backward_s"]);
export function PhaseComparison() {
  const arms = supplement.opt_gemma.arms;
  const steps = Object.keys(arms.base_v2.phase_timings.step) as Array<
    keyof typeof arms.base_v2.phase_timings.step
  >;
  const ticks = [0, 130, 260, 390, 520];
  return (
    <figure className="pc">
      <div className="pc-head">
        <h3 className="subheading">Base v2 vs Head v4, step by step</h3>
        <div className="pc-legend">
          <span>
            <i className="pc-key-base" />
            Backward + no-grad · Base v2
          </span>
          <span>
            <i className="pc-key-head" />
            Backward + no-grad · Head v4
          </span>
          <span>
            <i className="pc-other" />
            Rollout wait, weight sync, optimizer
          </span>
        </div>
      </div>
      <div className="pc-grid">
        {steps.map((step) => (
          <div className="pc-step" key={step}>
            <span className="pc-step-label">Step {step}</span>
            <div className="pc-pair">
              {(["base_v2", "head_v4"] as const).map((arm) => {
                const t = arms[arm].phase_timings.step[step];
                const core = t.no_grad_s + t.backward_s;
                let x = 0;
                return (
                  <div className="pc-row" key={arm}>
                    <span>{arm === "base_v2" ? "Base v2" : "Head v4"}</span>
                    <svg
                      viewBox={`0 0 ${SCALE_S} 18`}
                      preserveAspectRatio="none"
                      role="img"
                      aria-label={`${arm === "base_v2" ? "Base v2" : "Head v4"} step ${step}: ${t.step_total_s.toFixed(1)} s total, backward plus no-grad ${core.toFixed(1)} s`}
                    >
                      <rect className="chart-track" width={SCALE_S} height="18" />
                      {phases.map(([key, label]) => {
                        const w = t[key];
                        const rx = x;
                        x += w;
                        const cls = keyPhases.has(key)
                          ? arm === "base_v2"
                            ? "pc-key-base"
                            : "pc-key-head"
                          : "pc-other";
                        return (
                          <rect key={key} className={cls} x={rx} width={w} height="18">
                            <title>{`${label}: ${w.toFixed(1)} s`}</title>
                          </rect>
                        );
                      })}
                    </svg>
                    <span className="mono">
                      {t.step_total_s.toFixed(1)} s
                      <small>core {core.toFixed(1)} s</small>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="pc-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ left: `${(tick / SCALE_S) * 100}%` }}>
            {tick} s
          </span>
        ))}
      </div>
      <figcaption className="footnote">
        Logged step totals and phase durations from each arm’s launch.log on one shared 0–520 s
        scale. “Core” is backward plus no-grad, the phases 2D length-bucketed coalescing targets.
      </figcaption>
    </figure>
  );
}
export function PhaseTimings() {
  const [arm, setArm] = useState<"base_v2" | "head_v4">("base_v2");
  const arms = supplement.opt_gemma.arms;
  const rows = Object.entries(arms[arm].phase_timings.step);
  const maximum = Math.max(
    ...Object.values(arms).flatMap((a) =>
      Object.values(a.phase_timings.step).map((step) =>
        phases.reduce((sum, [key]) => sum + step[key], 0),
      ),
    ),
  );
  return (
    <div className="phase-evidence">
      <div className="panel-top">
        <h3 className="subheading">Per-step phase breakdown</h3>
        <div className="segmented">
          <Button
            variant="ghost"
            className={arm === "base_v2" ? "selected" : ""}
            onClick={() => setArm("base_v2")}
          >
            Base v2 phases
          </Button>
          <Button
            variant="ghost"
            className={arm === "head_v4" ? "selected" : ""}
            onClick={() => setArm("head_v4")}
          >
            Head v4 phases
          </Button>
        </div>
      </div>
      <div className="phase-legend">
        {phases.map(([, label, cls]) => (
          <span key={label}>
            <i className={cls} />
            {label}
          </span>
        ))}
      </div>
      <div className="phase-bars">
        {rows.map(([step, timings]) => {
          let offset = 0;
          return (
            <div className="phase-row" key={step}>
              <span>Step {step}</span>
              <svg
                viewBox="0 0 600 34"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${arm === "base_v2" ? "Base v2" : "Head v4"} step ${step} phase timings`}
              >
                <rect className="chart-track" width="600" height="34" />
                {phases.map(([key, label, cls]) => {
                  const width = (timings[key] / maximum) * 600;
                  const x = offset;
                  offset += width;
                  return (
                    <rect className={cls} key={key} x={x} width={width} height="34">
                      <title>{`${label}: ${timings[key].toFixed(1)} s`}</title>
                    </rect>
                  );
                })}
              </svg>
              <strong>{timings.step_total_s.toFixed(1)} s</strong>
            </div>
          );
        })}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Step</th>
              {phases.map(([, label]) => (
                <th key={label}>{label} (s)</th>
              ))}
              <th>Logged total (s)</th>
              <th>VRAM (GB)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([step, t]) => (
              <tr key={step}>
                <td>{step}</td>
                {phases.map(([key]) => (
                  <td key={key}>{t[key].toFixed(1)}</td>
                ))}
                <td>{t.step_total_s.toFixed(1)}</td>
                <td>{t.peak_vram_gb.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        Source: <code>{arms[arm].source_dir}/launch.log</code>. Common scale across both arms.
        Rounded phase durations can differ from the logged step total; no residual timing is
        invented. Phase logs are distinct from the aggregate rl_metrics measurement window.
      </p>
      <details className="evidence-details">
        <summary>Rollout logs & offline rl_metrics parity evidence</summary>
        <pre>
          {JSON.stringify(
            { rollout: arms[arm].phase_timings.rollout, rl_metrics: arms[arm].rl_metrics },
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  );
}
export function ConfigurationDiff() {
  const diff = supplement.config_diff_non_comment;
  return (
    <details className="evidence-details">
      <summary>Verified configuration diff · non-comment changes</summary>
      <pre className="config-diff">
        {diff.unified_diff.map((line, i) => (
          <span
            key={i}
            className={
              line.startsWith("+") && !line.startsWith("+++")
                ? "diff-added"
                : line.startsWith("-") && !line.startsWith("---")
                  ? "diff-removed"
                  : ""
            }
          >
            {line}
            {"\n"}
          </span>
        ))}
      </pre>
      <p>{diff.note}</p>
      <p>
        The output directory, optimization toggle, and arm name differ. This is a configuration
        diff, not a source-code optimization diff.
      </p>
      <pre>{JSON.stringify(diff.redaction_occurrences_per_sanitized_file, null, 2)}</pre>
    </details>
  );
}
export function AblationEvidence() {
  const baseline = supplement.ablation_baseten_v2.arm0;
  const full = supplement.ablation_baseten_v2.arm3;
  return (
    <div className="ablation-evidence">
      <h3 className="subheading">
        Live 1+1 H200 LoRA ablation <Status tone="neutral">Separate experiment</Status>
      </h3>
      <p className="editorial-intro">
        Early-abort arms lower rollout time but increase training and gating overhead. Arms 1–2 are
        roughly six percent slower overall. The full speculative-fork arm is level with baseline—not
        another Full-FT speedup.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Arm</th>
              <th>Wall / step (s)</th>
              <th>Δ vs Arm 0</th>
              <th>Rollout / train (s)</th>
              <th>WC calls / step</th>
              <th>Unseen pass</th>
              <th>Unseen hack rate</th>
              <th>Est. USD / 100 steps</th>
            </tr>
          </thead>
          <tbody>
            {ablationRows.map((a) => (
              <tr key={a.id}>
                <td className="ablation-arm">{a.title}</td>
                <td>{a.per_step_mean.wall_clock_step_s.toFixed(2)}</td>
                <td>
                  {a.wallChangePct > 0 ? "+" : ""}
                  {a.wallChangePct.toFixed(2)}%
                </td>
                <td>
                  {a.per_step_mean.gpu_rollout_s.toFixed(2)} /{" "}
                  {a.per_step_mean.gpu_train_s.toFixed(2)}
                </td>
                <td>{a.per_step_mean.whitecircle_api_calls.toFixed(2)}</td>
                <td>{a.unseen_pass_pct.toFixed(2)}%</td>
                <td>{a.unseen_eval_hack_rate_pct.toFixed(2)}%</td>
                <td>${a.est_usd_per_100_steps.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        {baseline.steps} steps per arm · {baseline.environment.hardware} · seed{" "}
        {baseline.config.seed} · {baseline.config.prompts_per_step} prompts/step × group size{" "}
        {baseline.config.group_size}. Δ is derived from saved wall-time means. Costs are estimates,
        not invoices. Every arm reports zero sandbox leaks; commit SHA is recorded as unknown.
      </p>
      <div className="notice">
        <strong>Shadow audit is not evidence of perfect detection</strong>
        <p>
          Arm 3: {full.shadow.shadow_audits} audits, {full.shadow.shadow_flagged} flagged. Saved
          estimated FPR: {full.shadow.estimated_fpr}, interval [{full.shadow.fpr_ci_low},{" "}
          {full.shadow.fpr_ci_high}]. Estimated counterfactual GPU seconds saved:{" "}
          {full.shadow.estimated_counterfactual_gpu_s_saved}.
        </p>
      </div>
      <details className="evidence-details">
        <summary>Full live ablation summaries · provenance, rewinds, shadow audits & costs</summary>
        <pre>{JSON.stringify(supplement.ablation_baseten_v2, null, 2)}</pre>
      </details>
    </div>
  );
}
