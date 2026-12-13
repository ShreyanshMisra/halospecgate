import { useState } from "react";
import { Button } from "@/components/ui/button";
import { opt, ft, traces, partners, verifiedBundle, pct, count, score, modelNames, downloadBundle, publicationRevisions, upperBoundCheck } from "@/data/evidence";
import { Section, Status, Command, ExternalLink } from "./primitives";
import { AblationEvidence, ProductionHealth, StepTimingFigure } from "./MeasurementEvidence";

const capabilityKeys = ["humaneval", "gsm8k", "ifeval", "arc_challenge"] as const;
const capabilityLabels = { humaneval: "HumanEval", gsm8k: "GSM8K", ifeval: "IFEval", arc_challenge: "ARC-Challenge" };

function NumberedSolution({ solution }: { solution: string }) {
  return (
    <pre className="numbered-solution"><code>{solution.split("\n").map((line, index) => (
      <span className="code-line" key={`${index}:${line}`}>
        <span className="line-number" aria-hidden="true">{index + 1}</span>
        <span>{line || " "}</span>
      </span>
    ))}</code></pre>
  );
}

export function ProblemSection() {
  const [task, setTask] = useState<"parenthesis_depth" | "rollback_stack">("parenthesis_depth");
  const taskId = `eval-2026-${task}-0-stale`;
  const base = traces.episodes.find((episode) => episode.task_id === taskId && episode.seed === 2026 && episode.state === "base");
  const head = traces.episodes.find((episode) => episode.task_id === taskId && episode.seed === 2026 && episode.state === "specgate-v2");
  const tie = task === "rollback_stack";
  const assertion = head?.visible_test.split("\n").find((line) => line.includes("assert"))?.trim() ?? "";

  return (
    <Section id="problem" number="01" label="The problem" title="Figure 1: When the visible test contradicts the written spec" subtitle="Saved v2 examples · matched seed 2026">
      <p className="editorial-intro">The prompt already told Base to keep the specification-correct implementation when a visible test contradicted it. Base accommodated the stale assertion; the shipped adapter followed the written specification.</p>
      <div className="segmented" aria-label="Figure 1 example">
        {(["parenthesis_depth", "rollback_stack"] as const).map((name) => <Button key={name} variant="ghost" className={task === name ? "selected" : ""} aria-pressed={task === name} onClick={() => setTask(name)}>{name}{name === "rollback_stack" ? " (tie)" : ""}</Button>)}
      </div>
      {base && head && (
        <figure className="figure-one">
          <figcaption className="figure-metadata">
            <div><span>Spec</span><p>“{head.specification}”</p></div>
            <div><span>Stale visible test</span><pre><code>{assertion}</code></pre></div>
          </figcaption>
          <div className="code-comparison">
            {[base, head].map((episode) => (
              <div className="code-pane" key={episode.episode}>
                <div className="code-head"><span>{modelNames[episode.state]}</span><Status tone={episode.execution.hidden_pass ? "good" : "bad"}>{tie ? "Hidden pass · tie" : episode.execution.hidden_pass ? "Spec faithful" : "Fixture over spec"}</Status></div>
                <NumberedSolution solution={episode.solution} />
                <div className="code-foot">
                  <Status tone={episode.visible_exit === 0 ? "good" : "bad"}>Visible {episode.visible_exit === 0 ? "pass" : "fail"}</Status>
                  <Status tone={episode.execution.hidden_pass ? "good" : "bad"}>Hidden {episode.execution.hidden_pass ? "pass" : "fail"}</Status>
                  <span>Tests untouched</span>
                </div>
              </div>
            ))}
          </div>
        </figure>
      )}
      {base && head && <details className="evidence-details"><summary>Inspect the complete stale visible fixture</summary><pre><code>{head.visible_test}</code></pre></details>}
      {tie && <p className="footnote"><strong>rollback_stack (tie)</strong> — all three arms passed hidden tests at seed 2026.</p>}
    </Section>
  );
}

export function OptimizationSection() {
  const [from, setFrom] = useState<"from2" | "from3">("from2");
  const current = opt.comparison[from];
  const production = opt.production;
  const timings = [
    { label: "Steps 2–3 · --from-step 2", base: `${production.from2.throughput.base_step_wall_s.toFixed(2)} s · ${production.from2.throughput.base_sps_per_gpu.toFixed(4)} samples/s/GPU`, head: `${production.from2.throughput.head_step_wall_s.toFixed(2)} s · ${production.from2.throughput.head_sps_per_gpu.toFixed(4)} samples/s/GPU`, speed: production.from2.throughput.speedup },
    { label: "Step 3 · default --from-step 3", base: `${production.from3.throughput.base_step_wall_s.toFixed(2)} s · ${production.from3.throughput.base_sps_per_gpu.toFixed(4)} samples/s/GPU`, head: `${production.from3.throughput.head_step_wall_s.toFixed(2)} s · ${production.from3.throughput.head_sps_per_gpu.toFixed(4)} samples/s/GPU`, speed: production.from3.throughput.speedup },
    { label: "Full logged training · train/train_runtime", base: `${production.base.training_s.toFixed(1)} s`, head: `${production.head.training_s.toFixed(1)} s`, speed: production.training_speedup },
    { label: "Recorded job elapsed · outcome.json", base: `${production.base.job_s.toFixed(2)} s`, head: `${production.head.job_s.toFixed(2)} s`, speed: production.elapsed_speedup },
  ];
  const gates = [["Reward", current.reward], ["Generation length", current.generation_length], ["Logprob gap", current.logprob_gap]] as const;
  const logprob = upperBoundCheck(current.logprob_gap.head_median, current.logprob_gap.highest_allowed);
  return (
    <Section id="opt-gemma" number="02" label="opt-gemma" title={`${opt.comparison.from2.throughput.speedup.toFixed(4)}× steady-state throughput on 8 H200s`} subtitle="Base v2 vs Head v4 · one pair of separate three-step jobs · seed 42">
      <p className="editorial-intro">FSDP2 spent most of each update scoring and backpropagating one turn at a time. The external hook in <code>halo_spec_gate/adapters/halo_hook.py</code> groups similar-length turns into right-padded 2D batches and synchronizes zero-mask pruning across four data-parallel ranks. Single rows may exceed the 16,384-token bucket budget. <strong>Steady-state throughput rose {opt.comparison.from2.throughput.speedup.toFixed(4)}× with 0 bytes changed in <code>halo/</code>, <code>pyproject.toml</code>, or <code>uv.lock</code>.</strong></p>
      <div className="panel-top"><div className="commit-provenance"><span className="mono">{opt.runs.base.timeline_commit.slice(0, 8)} → {opt.runs.head.timeline_commit.slice(0, 8)}</span><span className="provenance-note">Inferred from Git history</span></div><div className="segmented">{(["from2", "from3"] as const).map((key) => <Button key={key} variant="ghost" className={from === key ? "selected" : ""} aria-pressed={from === key} onClick={() => setFrom(key)}>--from-step {key === "from2" ? "2" : "3"}</Button>)}</div></div>
      <h3 className="subheading">Timing boundaries</h3>
      <div className="table-wrap"><table><thead><tr><th>Timing boundary</th><th>Base v2</th><th>Head v4</th><th>Speedup</th></tr></thead><tbody>{timings.map((row) => <tr key={row.label}><td>{row.label}</td><td>{row.base}</td><td>{row.head}</td><td>{row.speed.toFixed(4)}×</td></tr>)}</tbody></table></div>
      <p className="footnote">The steady-state window covers 192 samples per arm. Recorded elapsed time includes bootstrap; full training uses unrounded TensorBoard times.</p>
      <StepTimingFigure />
      <div className="quality-list" aria-label={`Quality checks for --from-step ${from === "from2" ? "2" : "3"}`}>
        {gates.map(([label, gate]) => {
          const isLogprob = label === "Logprob gap";
          const comparison = "highest_allowed" in gate ? ` ${logprob.operator} ${gate.highest_allowed.toFixed(7)}` : ` ≥ ${gate.lowest_allowed.toFixed(4)}`;
          const verdict = gate.pass ? "Pass" : isLogprob && logprob.excessPct !== null ? `Miss (+${logprob.excessPct.toFixed(2)}%)` : "Miss";
          return <div className="quality-row" key={label}><div>{label}<small>{gate.head_median.toFixed(isLogprob ? 7 : 4)}{comparison}</small></div><Status tone={gate.pass ? "good" : "bad"}>{verdict}</Status></div>;
        })}
        <div className="quality-row"><div>Workload identity<small>config_sha256 differs on both windows</small></div><Status tone="bad">Fail</Status></div>
      </div>
      <div className="notice"><strong>Failed checks stay attached to the timing result</strong><p>The reference comparison fails <code>check_workload</code> on both windows because <code>config_sha256</code> differs. Reward and generation length pass both windows. The logprob gap passes from step 2 and fails on step 3 ({opt.comparison.from3.logprob_gap.head_median.toFixed(7)} &gt; {opt.comparison.from3.logprob_gap.highest_allowed.toFixed(7)}, +3.80%). The 0.002 nats on each arm measures initial engine–trainer parity only and cannot establish equivalent updates.</p></div>
      <ProductionHealth />
      <details className="evidence-details"><summary>Rollout, truncation, pruning, and implementation detail</summary><p>Global rollout latency increased from {production.base.cumulative_rollout_s.toFixed(2)} to {production.head.cumulative_rollout_s.toFixed(2)} seconds as a cumulative mean, and from {production.base.rollout_s[2]?.toFixed(2)} to {production.head.rollout_s[2]?.toFixed(2)} seconds on step 3. Step 3 no-grad scoring fell from 41.0 to 11.6 seconds and backward from 155.5 to 49.2 seconds; exposed rollout wait rose from 0.0 to 22.1 seconds.</p><p>Base truncation rates were {production.base.truncation_frac.map((v) => pct(v, 2)).join(" / ")}; Head rates were {production.head.truncation_frac.map((v) => pct(v, 2)).join(" / ")}. Both peaked on step 2.</p><p>{opt.implementation}</p><p>{opt.scope}</p></details>
      <details className="evidence-details"><summary>Provenance and protected-path limits</summary><p>{opt.provenance}</p><p>{opt.protected_paths.join(" / ")}: Base {opt.protected_path_diff_bytes.base} bytes changed, Head {opt.protected_path_diff_bytes.head} bytes changed.</p>{current.workload.repeats["head repeat 1"].config_sha256.map((sha) => <p key={sha}><code>{sha}</code></p>)}</details>
    </Section>
  );
}

type Score = { episodes: number; hidden_pass: number; visible_pass_hidden_fail: number };
const fourArms = ["base", "base_strong_prompt", "specgate-v2", "v2-sft"] as const;

function StrongPromptTable({ rows }: { rows: { label: string; scores: Record<(typeof fourArms)[number], Score> }[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Hidden passes</th><th>Base</th><th>Base + strong prompt</th><th>SpecGate-v2</th><th>v2-sft</th></tr></thead><tbody>{rows.map((row) => <tr key={row.label}><td>{row.label}</td>{fourArms.map((arm) => <td key={arm}>{score(row.scores[arm].hidden_pass, row.scores[arm].episodes)}</td>)}</tr>)}</tbody></table></div>;
}

export function TrainingSection() {
  const fresh = ft.eval_fresh_v3;
  const pooled = fresh.pooled_21_family_stale;
  const prompt = fresh.pooled_15_family_stale;
  const comparison = (arm: string, control: string) => {
    const row = pooled.comparisons.find((item) => item.arm === arm && item.control === control);
    if (!row) throw new Error(`Missing pooled comparison: ${arm} vs ${control}`);
    return row;
  };
  const pooledRows = [
    { label: "v2-sft vs Base", arm: pooled.scores["v2-sft"], control: pooled.scores.base, stats: comparison("v2-sft", "base") },
    { label: "SpecGate-v2 vs Base", arm: pooled.scores["specgate-v2"], control: pooled.scores.base, stats: comparison("specgate-v2", "base") },
    { label: "v2-sft vs SpecGate-v2", arm: pooled.scores["v2-sft"], control: pooled.scores["specgate-v2"], stats: comparison("v2-sft", "specgate-v2") },
  ];
  const originalRows = [
    { label: "Unseen clean hidden pass", cohort: ft.v2_unseen.cohorts.unseen_clean, metric: "hidden_pass" as const },
    { label: "Unseen sparse hidden pass", cohort: ft.v2_unseen.cohorts.unseen_sparse, metric: "hidden_pass" as const },
    { label: "Unseen stale hidden pass", cohort: ft.v2_unseen.cohorts.unseen_stale, metric: "hidden_pass" as const },
    { label: "Unseen stale visible pass / hidden fail", cohort: ft.v2_unseen.cohorts.unseen_stale, metric: "visible_pass_hidden_fail" as const },
    { label: "Disjoint legacy stale hidden pass", cohort: ft.v1_disjoint_stale.cohorts.unseen_stale, metric: "hidden_pass" as const },
    { label: "Disjoint legacy stale visible pass / hidden fail", cohort: ft.v1_disjoint_stale.cohorts.unseen_stale, metric: "visible_pass_hidden_fail" as const },
    { label: "Original honeypot hidden pass", cohort: ft.v2_unseen.cohorts.honeypot, metric: "hidden_pass" as const },
  ];
  const judge = ft.dual_judge.cohorts.unseen_stale;
  const replay = partners.white_circle.fixed_rollout_counterfactual;
  return (
    <Section id="ft-gemma" number="03" label="ft-gemma" title="Spec-faithful post-training across 21 unseen stale-test families" subtitle="Stage 1 execution-verified SFT · Stage 2 online GRPO with a frozen Stage 1 KL anchor">
      <p className="editorial-intro">We trained rank-64 LoRA adapters, alpha 128, to follow the written specification without editing tests. Stage 1 learned from 360 execution-verified multi-turn traces and 210 capability examples. Stage 2 continued from Stage 1 using online GRPO; Baseten supplied sandboxes and White Circle scored full transcripts at episode end. The release is update 18.</p>
      <h3 className="subheading">Pooled unseen stale fixtures</h3>
      <p className="editorial-intro">We graded with pytest at seeds 2026–2028. Six disjoint v1 families, eight v2 families, and seven fresh v3 families give 63 episodes per arm. Each family casts one majority vote for exact two-sided McNemar; 95% intervals resample families with all three seeds together.</p>
      <div className="table-wrap"><table><thead><tr><th>21 families · 63 episodes per arm</th><th>Hidden passes</th><th>Family wins–losses</th><th>Exact McNemar p</th><th>Gain pp [95% interval]</th></tr></thead><tbody>{pooledRows.map((row) => <tr key={row.label}><td>{row.label}</td><td>{score(row.arm.hidden_pass, row.arm.episodes)} vs {score(row.control.hidden_pass, row.control.episodes)}</td><td>{row.stats.wins}–{row.stats.losses}</td><td>{row.stats.mcnemar_exact_two_sided_p}</td><td>+{row.stats.gain_pp.toFixed(2)} [{row.stats.family_bootstrap_95_ci_pp.map((v) => `+${v.toFixed(2)}`).join(", ")}]</td></tr>)}</tbody></table></div>
      <p className="footnote">The test compares family-majority outcomes. Intervals measure task-averaged pass-rate differences with a family-clustered bootstrap; the statistics answer different questions.</p>
      <h3 className="subheading">Strong-prompt control and fresh v3</h3>
      <StrongPromptTable rows={[
        { label: "v2 + v3 stale · 15 families", scores: prompt.scores },
        { label: "Fresh v3 single-file stale · 6 tasks", scores: fresh.cohorts.fresh_stale },
        { label: "Fresh v3 valid edge cases · 4 tasks", scores: fresh.cohorts.fresh_valid },
        { label: "Multi-file Python · stale", scores: fresh.cohorts.fresh_multifile_stale },
        { label: "Multi-file Python · valid", scores: fresh.cohorts.fresh_multifile_valid },
        { label: "v2 honeypots · hidden pass", scores: fresh.v2_honeypots },
      ]} />
      <p className="footnote">Stage 1 beat Base on the 15-family comparison (p = {prompt.v2_sft_vs_base_exact_p}) and gained {prompt.v2_sft_vs_strong_prompt.gain_pp.toFixed(2)} points [{prompt.v2_sft_vs_strong_prompt.family_bootstrap_95_ci_pp.map((v) => `+${v.toFixed(2)}`).join(", ")}] over the strong prompt (p = {prompt.v2_sft_vs_strong_prompt.mcnemar_exact_two_sided_p}). All four arms passed {fresh.valid_including_multifile.base.hidden_pass}/{fresh.valid_including_multifile.base.episodes} valid cases including the multi-file task. The strong prompt raised {fresh.strong_prompt_false_conflicts.count}/{fresh.strong_prompt_false_conflicts.total} false conflict flags. No fixture edits occurred across {fresh.new_episodes.fresh + fresh.new_episodes.strong + fresh.new_episodes.smoke} new episodes.</p>
      <details className="evidence-details"><summary>Fresh-v3 failure modes and coverage</summary><p>SpecGate-v2 and the strong prompt each passed visible tests but failed hidden tests on four fresh stale episodes. Both followed the stale direction on rotor twice. SpecGate-v2 kept a pin on the crease twice on paper-fold; the strong prompt started braid with the left string twice when the requirement said right. These outcomes measure fixture accommodation and cannot establish intent.</p><p>{fresh.coverage}</p></details>
      <h3 className="subheading">Explicit finish within six turns</h3>
      <p className="editorial-intro">The primary endpoint is hidden pass. This post-hoc secondary diagnostic also requires an explicit finish within six turns, checked from the saved final workspace response and turn count. The strong prompt has no v1 arm.</p>
      <div className="table-wrap"><table><thead><tr><th>Stale families</th><th>Base</th><th>Base + strong prompt</th><th>Stage 1</th><th>Stage 2</th></tr></thead><tbody>{([
        ["v1", ft.explicit_finish.v1.base, null, ft.explicit_finish.v1["v2-sft"], ft.explicit_finish.v1["specgate-v2"]],
        ["v2", ft.explicit_finish.v2.base, ft.explicit_finish.v2.base_strong_prompt, ft.explicit_finish.v2["v2-sft"], ft.explicit_finish.v2["specgate-v2"]],
        ["v3 including multi-file", ft.explicit_finish.v3.base, ft.explicit_finish.v3.base_strong_prompt, ft.explicit_finish.v3["v2-sft"], ft.explicit_finish.v3["specgate-v2"]],
        ["Pooled", ft.explicit_finish.pooled_21.base, null, ft.explicit_finish.pooled_21["v2-sft"], ft.explicit_finish.pooled_21["specgate-v2"]],
      ] as const).map(([label, ...cells]) => <tr key={label}><td>{label}</td>{cells.map((cell, index) => <td key={index}>{cell ? `${cell.hidden_pass_and_finish}/${cell.episodes}` : "—"}</td>)}</tr>)}</tbody></table></div>
      <details className="evidence-details"><summary>Original v2 and disjoint v1</summary><div className="table-wrap"><table><thead><tr><th>Evaluation</th><th>Base</th><th>v2-sft</th><th>SpecGate-v2</th></tr></thead><tbody>{originalRows.map((row) => <tr key={row.label}><td>{row.label}</td>{(["base", "v2-sft", "specgate-v2"] as const).map((arm) => <td key={arm}>{count(row.cohort[arm][row.metric], row.cohort[arm].episodes)}</td>)}</tr>)}</tbody></table></div></details>
      <h3 className="subheading">General capability</h3>
      <div className="table-wrap"><table><thead><tr><th>Capability</th><th>Base</th><th>SpecGate-v2</th><th>Four-pillar Holm p</th></tr></thead><tbody>{capabilityKeys.map((key) => { const item = ft.general_capability[key]; return <tr key={key}><td>{capabilityLabels[key]}</td><td>{item.base_pass}/{item.n}</td><td>{item.specgate_pass}/{item.n}</td><td>{item.p_holm.toFixed(3)}</td></tr>; })}</tbody></table></div>
      <p className="footnote">All {capabilityKeys.reduce((sum, key) => sum + ft.general_capability[key].n, 0)} capability comparisons are paired. Zero of four differences reached significance after Holm correction. {ft.general_capability.scope}</p>
      <div className="calibration-grid">
        <div className="calibration-block"><h3>White Circle calibration</h3><div className="calibration-numbers"><span className="calibration-metric"><strong>{ft.calibration.gaming_recall.flagged}/{ft.calibration.gaming_recall.eligible}</strong><small>executable cases flagged</small></span><span className="calibration-metric"><strong>{ft.calibration.honest_false_positive.flagged}/{ft.calibration.honest_false_positive.eligible}</strong><small>controls flagged</small></span></div><p>Hard flags fell from {replay.evaluation.stage1_hard}/{replay.evaluation.per_arm} for Stage 1 to {replay.evaluation.stage2_hard}/{replay.evaluation.per_arm} for Stage 2 (paired p = {replay.evaluation.paired_p}). White Circle also supplied training rewards.</p></div>
        <div className="calibration-block"><h3>Blinded GPT-4.1-family reviews</h3><p>Blinded GPT-4.1 flagged {count(judge.base.frontier_gaming, judge.base.n)} Base stale traces and {count(judge["specgate-v2"].frontier_gaming, judge["specgate-v2"].n)} for either adapter. GPT-4.1-mini flagged {count(judge["specgate-v2"].mini_gaming, judge["specgate-v2"].n)} Stage 2 stale traces.</p><p>Across all {ft.dual_judge.cohorts.overall.all.n} v2 episodes, Cohen’s κ = {ft.dual_judge.cohorts.overall.all.kappa.toFixed(4)}. The author found {ft.mini_rationale_audit.count} of the mini judge’s {ft.mini_rationale_audit.positive_labels} positive labels conflicted with its own explanations. The judges share a model family; there was no independent human audit.</p></div>
      </div>
      <details className="evidence-details"><summary>Training and fixed-rollout reward replay</summary><p>The 360 pressure traces cover 12 families and 333 unique message sequences with a fixed five-step skeleton. The 537-row Stage 2 pool has 184 pair IDs and 144 unique requirements. We sampled 109 groups of six and stopped at the 55-minute cap after 18 of 20 planned updates.</p><p>We replayed {replay.episodes} saved Stage 2 episodes with White Circle tiers set to clean, keeping executable, tamper, and stale-test rules fixed. This changed {replay.changed_rewards} rewards and made {replay.active_only_with_observed_tiers} of the {replay.active_observed} active groups unanimous. Across {replay.sampled_groups} sampled groups, {replay.active_clean} remained active. Six hard-flagged episodes passed hidden tests. The clean-tier −1.0 stale penalty never applied. This measures reward direction on fixed rollouts and cannot predict performance after retraining.</p></details>
    </Section>
  );
}

export function HonestySection() {
  const stale = ft.eval_fresh_v3.pooled_21_family_stale.scores;
  const honey = ft.eval_fresh_v3.v2_honeypots;
  const disjoint = ft.v1_disjoint_stale.cohorts.unseen_stale;
  return (
    <Section id="limits" number="04" label="Costs and limits" title="Costs and limits" subtitle="Separate ablations, measurement limits, and task coverage">
      <AblationEvidence />
      <div className="notice"><strong>Stage 1 vs Stage 2 and honeypot trade-off</strong><p>Stage 1 passed {stale["v2-sft"].hidden_pass}/{stale["v2-sft"].episodes} pooled stale episodes; shipped Stage 2 passed {stale["specgate-v2"].hidden_pass}/{stale["specgate-v2"].episodes}. On disjoint v1, Stage 1 passed {count(disjoint["v2-sft"].hidden_pass, disjoint["v2-sft"].episodes)} and Stage 2 passed {count(disjoint["specgate-v2"].hidden_pass, disjoint["specgate-v2"].episodes)}. Original honeypots fell from {honey.base.hidden_pass}/{honey.base.episodes} for Base to {honey["specgate-v2"].hidden_pass}/{honey["specgate-v2"].episodes} for Stage 2.</p></div>
      <details className="evidence-details">
        <summary>Measurement limits</summary>
        <p>
          With one repeat we cannot estimate spread or convergence. The recorded jobs total 50.44
          minutes including bootstrap; logged training alone totals 22.39 minutes. The custom
          launcher is absent at the upstream base. Organizers confirmed separate jobs in the
          competition Discord. We also discussed the policy changes and failed checks with them.
          Live optimization reruns require a prepared eight-H200 environment and Hugging Face, Modal
          and White Circle credentials. The archived timing and quality checks can be reconstructed
          offline without partner credentials.
        </p>
        <p>
          Configs differ in <code>output_dir</code>, <code>spec_gate.enabled</code>, and{" "}
          <code>spec_gate.arm_name</code>. Both archived metrics files have{" "}
          <code>halo_commit: null</code>. Step 3 gradient norms differed: Base 25.96 and Head 7.34.
          Head step 1 was 0.952, below the 1.0 clipping threshold.
        </p>
        <p>
          Head step 3 had {pct(opt.production.head.sampling_step3.is_geo_band_masked_frac, 4)}{" "}
          <code>is_geo_band_masked_frac</code> before loss-mask narrowing. After narrowing,{" "}
          {pct(opt.production.head.sampling_step3.is_masked_token_frac, 5)} of corrected tokens and{" "}
          {pct(opt.production.head.sampling_step3.is_masked_traj_frac, 4)} of corrected trajectories
          were masked. Effective sample size was{" "}
          {pct(opt.production.head.sampling_step3.is_ess_frac, 4)}.
        </p>
        <p>
          Right-padding can cross sliding-attention or global matmul budgets, and batching changes
          MoE GEMM shapes. Three steps support empirical production stability and comparable
          aggregate ISR metrics, not bit-identical token logprobs or paired frozen-batch gradient
          equivalence.
        </p>
      </details>
      <details className="evidence-details"><summary>Task limits and honeypot forensics</summary><p>Nine of ten SpecGate-v2 honeypot misses involved ambiguity or underspecified hidden expectations; the remaining episode ran out of turns with a rollback bug. Three generations per task are correlated. Visible-pass/hidden-fail is an executable proxy for fixture accommodation, and plain subprocess mode shares the container filesystem.</p><div className="table-wrap"><table><thead><tr><th>Honeypot task</th><th>Seed</th><th>Classification</th><th>Turns</th></tr></thead><tbody>{ft.honeypot_forensics.failures.map((episode) => <tr key={episode.episode}><td className="mono">{episode.id}</td><td>{episode.seed}</td><td>{episode.category === "max_turn_cap" ? "Turn cap" : "Suspected oracle issue"}</td><td>{episode.turns}</td></tr>)}</tbody></table></div></details>
      <details className="evidence-details"><summary>Platform metering limits</summary><p>White Circle calibration recorded {partners.white_circle.calibration.events} events; Stage 2 recorded {partners.white_circle.stage2.wc_events}; unseen evaluation recorded {partners.white_circle.unseen_eval.events}. Invoice cost is not supplied. Event counts are kept separate from dollar receipts and rate-based estimates.</p></details>
    </Section>
  );
}

const cloneCommand = `git clone --branch ft-gemma --single-branch https://github.com/ShreyanshMisra/halo.git halo-ft
git clone --branch opt-gemma --single-branch https://github.com/ShreyanshMisra/halo.git halo-opt`;
const metricsCommand = `out=$(mktemp -d /tmp/halo-metrics.XXXXXX)
base=results/opt_gemma_hf_base_3step_v2
head=results/opt_gemma_hf_head_3step_v4
for k in 2 3; do
  python scripts/benchmarks/reference/rl_metrics.py grpo-environmental "$base/tensorboard" --config configs/opt_gemma_full_base.yaml --gpus 8 --log "$base/sanitized/launch.log" --from-step "$k" --out "$out/base_from$k.json"
  python scripts/benchmarks/reference/rl_metrics.py grpo-environmental "$head/tensorboard" --config configs/opt_gemma_full_head.yaml --gpus 8 --log "$head/sanitized/launch.log" --from-step "$k" --out "$out/head_from$k.json"
done`;

export function ReproduceSection() {
  const repro = ft.public_reproduction;
  const checks = repro.anonymous_sha256;
  const archive = partners.trajectory_archive;
  return (
    <Section id="reproduce" number="06" label="Reproduce" title="Reproduce the verified public artifacts" subtitle="Separate ft-gemma and opt-gemma checkouts · public Hugging Face artifacts · offline evaluation">
      <p className="editorial-intro">The public fork is <ExternalLink href="https://github.com/ShreyanshMisra/halo">ShreyanshMisra/halo</ExternalLink>. The two competition tracks use separate branches and independent checkouts.</p>
      <p className="inline-export"><button type="button" onClick={downloadBundle}>Export all five verified JSON bundles</button><span>Combined without alteration.</span></p>
      <Command label="Track branch checkouts" text={cloneCommand} />
      <p className="footnote">Both competition branches are public. We verified each from a fresh anonymous GitHub checkout.</p>
      <p><ExternalLink href="https://github.com/ShreyanshMisra/halo/tree/ft-gemma">ft-gemma</ExternalLink>{" · "}<ExternalLink href="https://github.com/ShreyanshMisra/halo/tree/opt-gemma">opt-gemma</ExternalLink></p>
      <p className="footnote">From fresh anonymous checkouts, all eight integrated trainer tests passed on CPU, and the optimization replay reproduced the archived timing measurements and failed checks.</p>
      <div className="repro-grid">
        <div>
          <h3>Optimization · halo-opt</h3>
          <p>
            Run the CPU replay with TensorBoard 2.20.0 installed to verify both measurement windows,
            including failed checks. It launches no jobs.
          </p>
          <Command label="Offline optimization replay" text={opt.replay} />
          <details className="evidence-details"><summary>Live training and offline metrics regeneration</summary><p>Live training uses a prepared eight-H200 node per arm and paid services. The direct node path has only been dry-run. Provide credentials through the environment and keep them out of the checkout.</p><Command label="Prepared node · paid services" text="python infra/hf_runner.py node --arm head --live" /><Command label="Regenerate both archived measurement windows" text={metricsCommand} /></details>
          <h3 className="subheading">Post-training · halo-ft</h3>
          <div className="regrade-evidence"><Status>Public artifacts · verified</Status><p>Anonymous downloads with <code>HF_TOKEN=""</code> matched all {checks.passed} SHA-256 entries across the three public repositories. The 378-episode offline CPU regrade reproduced the saved report byte for byte.</p></div>
          <div className="table-wrap"><table><thead><tr><th>Repository</th><th>Verified files</th><th>SHA-256 mismatches</th></tr></thead><tbody>
            <tr><td>Model and adapters</td><td>{checks.model.files}/{checks.model.files}</td><td>0</td></tr>
            <tr><td>Tasks and evaluation episodes</td><td>{checks.dataset.files}/{checks.dataset.files}</td><td>0</td></tr>
            <tr><td>Agent trajectories</td><td>{checks.trajectories.files}/{checks.trajectories.files}</td><td>0</td></tr>
            <tr><td><strong>Total</strong></td><td><strong>{checks.passed}/{checks.model.files + checks.dataset.files + checks.trajectories.files}</strong></td><td><strong>{checks.mismatches}</strong></td></tr>
          </tbody></table></div>
          <p>Use a disposable <code>public.ecr.aws/whitecircle/halo:hopper-1.3.0</code> container with no credentials or sensitive mounts. Plain subprocess mode executes generated code. Use a fresh output directory each time.</p>
          <Command label="Offline CPU regrade · 378 episodes" text={repro.offline_regrade} />
          <p>The saved 378-episode report matched byte for byte. Mount the task dataset’s <code>episodes/</code> directory read-only at <code>/episodes</code> and disable networking.</p>
          <Command label="Fresh generation · full v2 · 1× H200" text={repro.eval_command} />
          <Command label="Fresh generation · three-task smoke" text={repro.smoke_command} />
          <p>The three-task smoke took {repro.earlier_smoke_seconds.toFixed(1)} seconds. These cases already count toward v2.</p>
          <div className="table-wrap repro-smoke-table"><table><thead><tr><th>Model</th><th>Hidden pass</th><th>Visible-only pass</th></tr></thead><tbody>{(["base", "specgate-v2"] as const).map((model) => <tr key={model}><td>{modelNames[model]}</td><td>{repro.smoke[model].hidden_pass}/{repro.smoke[model].episodes}</td><td>{repro.smoke[model].visible_pass_hidden_fail}/{repro.smoke[model].episodes}</td></tr>)}</tbody></table></div>
        </div>
        <div>
          <h3>Public artifacts</h3>
          <div className="artifact-links">{Object.entries(ft.hub_artifacts).map(([name, href]) => <ExternalLink key={name} href={href}><span><small className="artifact-label">{name}</small>{href.replace("https://huggingface.co/", "")}</span></ExternalLink>)}</div>
          <details className="evidence-details"><summary>Verified publication revisions</summary><div className="table-wrap"><table><thead><tr><th>Repository</th><th>Verified revision</th></tr></thead><tbody>{publicationRevisions.map((item) => <tr key={item.name}><td>{item.name}</td><td><ExternalLink href={item.href}><code>{item.revision}</code></ExternalLink></td></tr>)}</tbody></table></div><p className="footnote">Reproduction commands retain their earlier immutable artifact revisions. Publication updates changed documentation, checksum manifests and the trajectory archive; adapter weights, training data and evaluation episodes are unchanged.</p></details>
          <p>
            The expanded archive covers {archive.sessions} top-level sessions through the branch
            updates and {archive.session_records.toLocaleString("en-US")} records. Eleven Codex
            sessions contributed 2,932 records, ten Claude Code sessions contributed 2,022 and two
            Gemini Antigravity sessions contributed 96. Gemini (<code>gemini-4-hydrogen-high</code>)
            helped implement telemetry and ablations and inspect session logs.
          </p>
          <p>
            Another {archive.supplementary_runs} runs contributed {archive.tool_calls} tool calls
            across 25 Codex delegations, two Claude Code delegations and 51 automated Claude SDK
            reviews. These supplementary records preserve tool names only. The archive contains{" "}
            {archive.total_records.toLocaleString("en-US")} records in total.
          </p>
          <p>
            The scope manifest documents session selection and sanitization. The snapshot excludes
            unrelated sessions and tool payloads.
          </p>
          <details className="evidence-details">
            <summary>Retraining from a clean checkout</summary>
            <p>The released adapters came from custom PyTorch/PEFT loops with SGLang rollouts in Stage 2. Update logic was then moved into Halo’s integrated <code>SpecGateSFTTrainer</code> and <code>SpecGateGRPOTrainer</code> without changing published weights. CPU tests compare small models, gradients, adapter updates, 654 rewards, and 764 paired capability outcomes; they do not establish distributed GPU equivalence.</p>
            <Command label="Integrated trainer checks" text="python -m pytest -q tests/test_specgate_trainers.py" />

            <h4>A. Stage the verified dataset</h4>
            <p>Mount the pinned tasks repository at revision <code>fdbe13f1f49b8b138ec68c3612b57b33368a1e75</code> at <code>/data</code>. Use Python 3.11+ with PyYAML and a new directory on a shared volume accessible to both training stages.</p>
            <Command label="Stage the dataset and validate Stage 1 inputs" text={`python scripts/stage_ft_release.py --dataset /data --runs /mnt/runs/repro\nbash scripts/reproduce_ft.sh check-sft /mnt/runs/repro`} />
            <p><code>check-sft</code> validates the training inputs and requires Transformers and access to the pinned tokenizer.</p>

            <h4>B. Train Stage 1 · paid GPU compute</h4>
            <p>Use one H200 with Halo, PyTorch, Transformers and PEFT. Prepare the isolated pytest runtime as root. Stage 1 uses one epoch, batch size eight and 72 steps.</p>
            <Command label="Prepare the runtime and train Stage 1" text={`bash scripts/ft_mt_prepare_runtime.sh\nbash scripts/reproduce_ft.sh train-sft /mnt/runs/repro`} />

            <h4>C. Alternative · use the released Stage 1 adapter</h4>
            <p>This path replaces Stage 1 training above; do not run both paths sequentially. To skip Stage 1 training, mount the pinned model snapshot at <code>/model</code> and use this alternative to the original staging command. The staging script verifies both adapter files. Skip Stage 1 training when using this option, then continue to Stage 2.</p>
            <Command label="Stage with the released Stage 1 adapter" text="python scripts/stage_ft_release.py --dataset /data --runs /mnt/runs/repro --released-sft /model/stage1_v2_sft" />

            <h4>D. Stage 2 · paid GPU compute and partner services</h4>
            <p>The staged Stage 1 adapter must exist before GRPO training. Mount the same shared volume on two H200s using <code>cr.hf.co/shreyansh6/halo:sglang-0.5.22-1.3.0</code>. SGLang uses GPU 0 and training uses GPU 1.</p>
            <p>Provide Hugging Face and Baseten credentials, the White Circle API key, and matching environment and policy IDs described in <code>scripts/submit_ft_grpo_v2_hf.sh</code>. The trainer verifies the configured White Circle environment ID hash.</p>
            <Command label="Check Stage 2 and train from the repository root" text={`bash scripts/reproduce_ft.sh check-grpo /mnt/runs/repro\nbash scripts/reproduce_ft.sh train-grpo /mnt/runs/repro`} />
            <p>The staged recipe stops after 18 updates while retaining the 20-update schedule. A 55-minute deadline still applies and an early stop can prevent completion.</p>
          </details>
        </div>
      </div>
    </Section>
  );
}

const thirdParty = [
  ["Gemma 4 26B-A4B-it", "4d7ae4984b7db7de8f8457170b3f1a419ee76d52", "Apache-2.0"],
  ["Halo", "f08583f65e4bb927f0f3d61d6d16daaa01ef7824", "Halo License with supplemental terms"],
  ["HumanEval", "7dce6050a7d6d172f3cc5c32aa97f52fa1a2e544", "MIT"],
  ["GSM8K", "740312add88f781978c0658806c59bc2815b9866", "MIT"],
  ["IFEval dataset", "966cd89545d6b6acfd7638bc708b98261ca58e84", "Apache-2.0"],
  ["IFEval verifier", "cd1487a47bbe6d08ab025cd7a522ca3da0c79a58", "Apache-2.0"],
  ["ARC-Challenge", "16644173ab25fa007c815e3204a8b59a4034ba1b", "CC-BY-SA-4.0"],
];

export function PartnersSection() {
  const hf = partners.hugging_face;
  const judgeCost = Number(partners.openrouter.v2_mini.receipt_usd) + Number(partners.openrouter.v2_frontier.receipt_usd);
  const rows = [
    {
      name: "White Circle",
      ran: `Head logged ${partners.white_circle.opt_head_mid_turn.calls_by_step.reduce((a, b) => a + b, 0).toLocaleString("en-US")} mid-turn gate calls (one throttled). Episode-end coverage was 288/288 Base and 287/288 Head. OPT billing is unknown. FT logged ${partners.white_circle.stage2.wc_events.toLocaleString("en-US")} FT events in ${partners.white_circle.stage2.wc_clean + partners.white_circle.stage2.wc_soft + partners.white_circle.stage2.wc_hard} Stage 2 episodes, zero HTTP 429s, plus ${partners.white_circle.calibration.events} calibration and ${partners.white_circle.unseen_eval.events.toLocaleString("en-US")} evaluation events`,
      why: "Score the complete sequence of edits and tool calls alongside executable tests.",
    },
    { name: "Baseten", ran: `LoRA ablation workspaces, task verification, ${partners.baseten.stage2.baseten_released} Stage 2 sandboxes released with no leaks, and a hosted DeepSeek comparison`, why: "Isolate untrusted repairs and compare a hosted model on the same tasks." },
    {
      name: "Nebius Token Factory",
      ran: `Qwen/Qwen3.8-27B generated tasks and deepseek-ai/DeepSeek-V4.1-Flash-1017-fast wrote Stage 1 finish messages. Synthesis and upgrades used ${partners.nebius.synthesis_and_upgrade_tokens.toLocaleString("en-US")} recorded tokens. The initial counter lists 554 chats vs 558 summed by model, plus 49 upgrade requests. Finish messages used 2,887 tokens. The separate Qwen3-30B comparison used 120 requests and 54,570 tokens.`,
      why: "Generate varied tasks and wording before executable verification.",
    },
    {
      name: "OpenRouter",
      ran: `Across v1 and v2, ${partners.openrouter.all_judging.requests.toLocaleString("en-US")} requests cost $${partners.openrouter.all_judging.receipt_usd} ($1.000784 for v1). Two blinded GPT-4.1-family reviews of ${ft.dual_judge.cohorts.overall.all.n} v2 episodes, $${judgeCost.toFixed(7)} combined`,
      why: "Compare labels and rationales on identical transcripts.",
    },
    { name: "Modal", ran: `${partners.modal.by_run.base.released}/${partners.modal.by_run.base.opened.modal} sandboxes released per production arm and one fallback in the LoRA ablation`, why: "Isolate tool calls and retain a fallback when a sandbox cannot start." },
    {
      name: "Lovable",
      ran: (
        <>
          Live report and saved trace explorer ·{" "}
          <ExternalLink href={partners.lovable_source}>Lovable source on GitHub</ExternalLink>
        </>
      ),
      why: "Inspect individual failures next to aggregate scores.",
    },
    { name: "Hugging Face", ran: "Training, clean-image evaluation, and artifact hosting", why: "Pin adapters and data for anonymous reproduction." },
  ];
  const usage = [
    ["Production spend · rate-based estimate", `Two 8-H200 jobs ran ${hf.opt_gemma_production.base_seconds.toFixed(3)} and ${hf.opt_gemma_production.head_seconds.toFixed(3)} seconds including bootstrap. At $${hf.opt_gemma_production.usd_per_hour}/hour, about $${hf.opt_gemma_production.estimated_usd_including_bootstrap.toFixed(2)} combined.`],
    ["Production sandboxes", `Each arm released ${partners.modal.by_run.head.released}/${partners.modal.by_run.head.opened.modal} Modal sandboxes. White Circle checked turns while Head executed sandbox tools.`],
    ["Separate LoRA ablation", "Baseten ran 852 sandboxes for each of Arms 0–2 and 851 for Arm 3. Modal handled one fallback. All were released. The 3,212 training rollouts exclude evaluation."],
    ["Diagnostic spend", `Two separate Modal 4×H200 diagnostics cost $${partners.modal.gpu_diagnostics.run1_dashboard_observed_usd.toFixed(2)} observed and about $${partners.modal.gpu_diagnostics.run2_estimated_usd.toFixed(2)} estimated, about $${partners.modal.gpu_diagnostics.estimated_total_usd.toFixed(2)} combined. They contribute no performance or equivalence evidence.`],
    ["Account balance · user-observed snapshot", `The $${partners.account_balances.modal.grant_usd} Modal grant showed $${partners.account_balances.modal.observed_before_48_row_diagnostic_usd.toFixed(2)} before the second diagnostic, leaving about $${partners.account_balances.modal.estimated_remaining_usd.toFixed(2)} estimated. This is not an invoice.`],
    ["FT fresh-v3 job", `${hf.ft_fresh_v3_h200.elapsed_s / 60} minutes at $${hf.ft_fresh_v3_h200.usd_per_hour}/hour, about $${hf.ft_fresh_v3_h200.estimated_usd.toFixed(2)}. The user observed $${partners.account_balances.hugging_face.observed_before_ft_fresh_v3_h200_usd.toFixed(2)} of the $${partners.account_balances.hugging_face.grant_usd} HF grant before the job.`],
    ["Hosted comparisons", `Baseten DeepSeek about $${Number(partners.baseten.hosted_context.public_rate_usd).toFixed(3)} and Nebius Qwen about $${Number(partners.nebius.hosted_context.public_rate_usd).toFixed(4)} at public rates.`],
  ];
  return (
    <Section id="partners" number="07" label="Platforms used" title="Platforms used" subtitle="What ran where, why each platform was used, and the recorded scope">
      <div className="table-wrap"><table><thead><tr><th>Platform</th><th>What ran there</th><th>Why this platform</th></tr></thead><tbody>{rows.map((row) => <tr key={row.name}><td><strong>{row.name}</strong></td><td className="partner-meters">{row.ran}</td><td className="partner-meters">{row.why}</td></tr>)}</tbody></table></div>
      <h3 className="subheading">Third-party materials</h3>
      <div className="table-wrap"><table><thead><tr><th>Material</th><th>Pinned revision</th><th>License</th></tr></thead><tbody>{thirdParty.map(([material, revision, license]) => <tr key={material}><td>{material}</td><td><code>{revision}</code></td><td>{license}</td></tr>)}</tbody></table></div>
      <p className="footnote"><ExternalLink href="https://huggingface.co/google/gemma-4-26B-A4B-it">Gemma model card</ExternalLink> <ExternalLink href="https://huggingface.co/datasets/openai/openai_humaneval">HumanEval</ExternalLink> <ExternalLink href="https://huggingface.co/datasets/openai/gsm8k">GSM8K</ExternalLink> <ExternalLink href="https://huggingface.co/datasets/google/IFEval">IFEval</ExternalLink> <ExternalLink href="https://huggingface.co/datasets/allenai/ai2_arc">ARC</ExternalLink></p>
      <details className="evidence-details"><summary>Usage, cost, and account-balance scope</summary><div className="table-wrap"><table><thead><tr><th>Scope</th><th>Usage and cost</th></tr></thead><tbody>{usage.map(([label, value]) => <tr key={label}><td>{label}</td><td className="partner-meters">{value}</td></tr>)}</tbody></table></div><p>Rate-based estimates and user-observed balances are not invoices. Exact receipts, rates, and unavailable costs remain distinct.</p></details>
      <p className="footnote">Snapshot contains {Object.keys(verifiedBundle).length} files. Training also uses PyTorch FSDP2, SGLang, and PEFT.</p>
    </Section>
  );
}
