import { opt } from "@/data/evidence";
import { Status } from "./primitives";

const percent = (value: number, digits: number) => `${(value * 100).toFixed(digits)}%`;

function measurement(label: string) {
  const point = opt.measurement_points.find((item) => item.label === label);
  if (!point) throw new Error(`Missing measurement: ${label}`);
  return point;
}

export function step3PhaseRows() {
  const noGrad = measurement("Step 3 no-grad scoring, seconds");
  const backward = measurement("Step 3 backward, seconds");
  const rollout = measurement("Step 3 exposed rollout wait, seconds");
  const throughput = opt.comparison.from3.throughput;

  return [
    {
      arm: "Base v2",
      total: throughput.base_step_wall_s,
      segments: [
        { key: "no-grad", label: "No-grad forward", value: noGrad.baseline },
        { key: "backward", label: "Backward", value: backward.baseline },
        { key: "rollout", label: "Exposed rollout wait", value: rollout.baseline },
        {
          key: "other",
          label: "Other",
          value: throughput.base_step_wall_s - noGrad.baseline - backward.baseline - rollout.baseline,
        },
      ],
    },
    {
      arm: "Head v4",
      total: throughput.head_step_wall_s,
      segments: [
        { key: "no-grad", label: "No-grad forward", value: noGrad.value },
        { key: "backward", label: "Backward", value: backward.value },
        { key: "rollout", label: "Exposed rollout wait", value: rollout.value },
        {
          key: "other",
          label: "Other",
          value: throughput.head_step_wall_s - noGrad.value - backward.value - rollout.value,
        },
      ],
    },
  ];
}

export function StepTimingFigure() {
  const rows = step3PhaseRows();
  const axisStart = 150;
  const axisWidth = 700;
  const scale = axisWidth / 200;
  const ticks = [0, 50, 100, 150, 200];

  return (
    <figure className="timing-figure figure-wide" aria-labelledby="timing-figure-title">
      <figcaption>
        <h3 id="timing-figure-title">Figure 2: Where the GRPO step time went</h3>
        <p>Step 3 wall time, decomposed into the recorded phases and the remaining step time.</p>
      </figcaption>
      <div className="phase-legend" aria-label="Timing phase legend">
        {rows[0]?.segments.map((segment) => (
          <span key={segment.key}><i className={`phase-${segment.key}`} />{segment.label}</span>
        ))}
      </div>
      <div className="timing-chart-scroll">
        <svg className="timing-chart" viewBox="0 0 920 230" role="img" aria-label="Stacked Step 3 timing comparison: Base v2 198.49 seconds; Head v4 85.28 seconds">
          {ticks.map((tick) => {
            const x = axisStart + tick * scale;
            return (
              <g key={tick}>
                <line className="timing-gridline" x1={x} x2={x} y1="34" y2="174" />
                <text className="timing-tick" x={x} y="202" textAnchor="middle">{tick}</text>
              </g>
            );
          })}
          <text className="timing-axis-label" x={axisStart + axisWidth / 2} y="224" textAnchor="middle">Seconds</text>
          {rows.map((row, rowIndex) => {
            const y = rowIndex === 0 ? 54 : 122;
            let offset = 0;
            return (
              <g key={row.arm}>
                <text className="timing-arm" x="0" y={y + 23}>{row.arm}</text>
                {row.segments.map((segment) => {
                  const x = axisStart + offset * scale;
                  const width = segment.value * scale;
                  offset += segment.value;
                  return (
                    <rect
                      key={segment.key}
                      className={`timing-segment phase-${segment.key}`}
                      x={x}
                      y={y}
                      width={Math.max(0, width)}
                      height="36"
                    >
                      <title>{`${row.arm} · ${segment.label}: ${segment.value.toFixed(1)} s`}</title>
                    </rect>
                  );
                })}
                <text className="timing-total" x={axisStart + row.total * scale + 10} y={y + 23}>{row.total.toFixed(2)} s</text>
              </g>
            );
          })}
          <line className="timing-axis" x1={axisStart} x2={axisStart + axisWidth} y1="174" y2="174" />
        </svg>
      </div>
      <p className="figure-caption">
        {opt.comparison.from2.throughput.speedup.toFixed(2)}× steady state (steps 2–3), {opt.comparison.from3.throughput.speedup.toFixed(2)}× step 3, and {opt.production.elapsed_speedup.toFixed(2)}× including startup. The hook edited 0 bytes in <code>halo/</code>.
      </p>
    </figure>
  );
}

export function ProductionHealth() {
  const rows: { label: string; key: keyof typeof opt.production.base.sampling_mean; format: (value: number) => string }[] = [
    { label: "logratio_mean · signed, pre-ISR, nats", key: "logratio_mean", format: (v) => v.toFixed(6) },
    { label: "is_ratio_extreme_frac · unsigned, pre-ISR", key: "is_ratio_extreme_frac", format: (v) => percent(v, 5) },
    { label: "is_masked_token_frac · effective", key: "is_masked_token_frac", format: (v) => percent(v, 4) },
    { label: "is_veto_masked_frac", key: "is_veto_masked_frac", format: (v) => percent(v, 4) },
    { label: "is_ess_frac", key: "is_ess_frac", format: (v) => percent(v, 4) },
    { label: "update_skipped", key: "update_skipped", format: (v) => String(v) },
    { label: "zero_gradient_round", key: "zero_gradient_round", format: (v) => String(v) },
  ];
  return (
    <div>
      <h3 className="subheading">Production numerical and ISR health</h3>
      <p className="editorial-intro">
        Each column averages steps 1–3 equally from the committed TensorBoard events. All rows use the <code>train/sampling/</code> prefix. The signed mean can cancel opposing errors; the extreme fraction counts either tail before importance-sampling ratio masking.
      </p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Metric</th><th>Base v2</th><th>Head v4</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <td><code>{row.label}</code></td>
                <td>{row.format(opt.production.base.sampling_mean[row.key])}</td>
                <td>{row.format(opt.production.head.sampling_mean[row.key])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const ABLATION_ATTEMPTS = 16;

export function unseenPassCount(unseenPassPct: number) {
  return Math.round((unseenPassPct * ABLATION_ATTEMPTS) / 100);
}

export function ablationEvidenceRows() {
  const labels = [
    "1+1 H200 LoRA ablation step wall seconds, Arm 1 naive early-abort (slowdown)",
    "1+1 H200 LoRA ablation step wall seconds, Arm 2 localized DAPO (slowdown)",
    "1+1 H200 LoRA ablation step wall seconds, Arm 3 full speculative fork (flat)",
  ];
  const arm1Unseen = measurement("LoRA Arm 1 vs Arm 0, unseen pass, percent");
  const arm1Honey = measurement("LoRA Arm 1 vs Arm 0, honeypots passed out of 36");
  const arm2Unseen = measurement("LoRA Arm 2 vs Arm 0, unseen pass, percent");
  const arm2Honey = measurement("LoRA Arm 2 vs Arm 0, honeypots passed out of 36");
  const arm3Unseen = measurement("LoRA Arm 3 vs Arm 0, unseen pass, percent");
  const arm3Honey = measurement("LoRA Arm 3 vs Arm 0, honeypots passed out of 36");
  return [
    { arm: "0 · Baseline", wall: measurement(labels[0] ?? "").baseline, unseenPct: arm1Unseen.baseline, honey: arm1Honey.baseline },
    { arm: "1 · Early abort", wall: measurement(labels[0] ?? "").value, unseenPct: arm1Unseen.value, honey: arm1Honey.value },
    { arm: "2 · Localized credit", wall: measurement(labels[1] ?? "").value, unseenPct: arm2Unseen.value, honey: arm2Honey.value },
    { arm: "3 · Speculative fork", wall: measurement(labels[2] ?? "").value, unseenPct: arm3Unseen.value, honey: arm3Honey.value },
  ].map((row) => ({ ...row, unseenPasses: unseenPassCount(row.unseenPct) }));
}

export function AblationEvidence() {
  const rows = ablationEvidenceRows();
  return (
    <div>
      <h3 className="subheading">Separate LoRA ablation <Status tone="neutral">Two H200s · 20 steps per arm</Status></h3>
      <p className="editorial-intro">The extra checks did not produce a clear time saving. Arm 1 used overlapped early abort with naive credit, Arm 2 localized credit and used DAPO normalization, and Arm 3 used speculative forks.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Arm</th><th>Seconds per step</th><th>Unseen passes</th><th>Honeypot passes</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.arm}><td>{row.arm}</td><td>{row.wall.toFixed(2)}</td><td>{row.unseenPasses}/{ABLATION_ATTEMPTS} ({row.unseenPct.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}%)</td><td>{row.honey}/36</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
