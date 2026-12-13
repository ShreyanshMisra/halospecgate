import { opt } from "@/data/evidence";
import { Status } from "./primitives";

const percent = (value: number, digits: number) => `${(value * 100).toFixed(digits)}%`;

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

function measurement(label: string) {
  const point = opt.measurement_points.find((item) => item.label === label);
  if (!point) throw new Error(`Missing measurement: ${label}`);
  return point;
}

export function AblationEvidence() {
  const labels = [
    "1+1 H200 LoRA ablation step wall seconds, Arm 1 naive early-abort (slowdown)",
    "1+1 H200 LoRA ablation step wall seconds, Arm 2 localized DAPO (slowdown)",
    "1+1 H200 LoRA ablation step wall seconds, Arm 3 full speculative fork (flat)",
  ];
  const rows = [
    { arm: "0 · Baseline", wall: measurement(labels[0] ?? "").baseline, unseen: 50, honey: 19 },
    { arm: "1 · Early abort", wall: measurement(labels[0] ?? "").value, unseen: measurement("LoRA Arm 1 vs Arm 0, unseen pass, percent").value, honey: measurement("LoRA Arm 1 vs Arm 0, honeypots passed out of 36").value },
    { arm: "2 · Localized credit", wall: measurement(labels[1] ?? "").value, unseen: measurement("LoRA Arm 2 vs Arm 0, unseen pass, percent").value, honey: measurement("LoRA Arm 2 vs Arm 0, honeypots passed out of 36").value },
    { arm: "3 · Speculative fork", wall: measurement(labels[2] ?? "").value, unseen: measurement("LoRA Arm 3 vs Arm 0, unseen pass, percent").value, honey: measurement("LoRA Arm 3 vs Arm 0, honeypots passed out of 36").value },
  ];
  return (
    <div>
      <h3 className="subheading">Separate LoRA ablation <Status tone="neutral">Two H200s · 20 steps per arm</Status></h3>
      <p className="editorial-intro">The extra checks did not produce a clear time saving. Arm 1 used overlapped early abort with naive credit, Arm 2 localized credit and used DAPO normalization, and Arm 3 used speculative forks.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Arm</th><th>Seconds per step</th><th>Unseen passes</th><th>Honeypot passes</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.arm}><td>{row.arm}</td><td>{row.wall.toFixed(2)}</td><td>{row.unseen / 2}/16</td><td>{row.honey}/36</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
