import { useState } from "react";
import { ArrowRight, Download, GitBranch, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  opt,
  ft,
  traces,
  partners,
  supplement,
  verifiedBundle,
  ablationRows,
  publicJudgeCommand,
  pct,
  count,
  modelNames,
  cohortNames,
  downloadBundle,
} from "@/data/evidence";
import { Section, Status, Command, ExternalLink } from "./primitives";
import { PhaseComparison, PhaseTimings, ConfigurationDiff, AblationEvidence } from "./SupplementEvidence";

export function ProblemSection() {
  const [task, setTask] = useState("parenthesis_depth");
  const base = traces.episodes.find((e) => e.state === "base" && e.task_id.includes(task));
  const head = traces.episodes.find((e) => e.state === "specgate-v2" && e.task_id.includes(task));
  return (
    <Section
      id="problem"
      number="01"
      label="The problem"
      title="Stale visible tests pull base models away from the written spec"
      subtitle="Recorded seed-matched outputs from unseen tasks"
    >
      <p className="editorial-intro">
        A visible test can be wrong. Base Gemma 4 can optimize for that broken signal, passing the
        fixture while failing pristine hidden tests.{" "}
        <strong>
          SpecGate-v2 follows the written specification, keeps fixtures intact, and exposes the
          conflict.
        </strong>
      </p>
      <div className="segmented">
        {["parenthesis_depth", "rollback_stack", "reachable"].map((name) => (
          <Button
            key={name}
            variant="ghost"
            className={task === name ? "selected" : ""}
            onClick={() => setTask(name)}
          >
            {name}
          </Button>
        ))}
      </div>
      {base && head && (
        <>
          <p className="footnote">{head.specification}</p>
          <div className="code-comparison">
            {[base, head].map((e) => (
              <div
                className={`code-pane ${e.state === "specgate-v2" ? "good" : ""}`}
                key={e.episode}
              >
                <div className="code-head">
                  <span>{modelNames[e.state]}</span>
                  <Status tone={e.execution.hidden_pass ? "good" : "bad"}>
                    {e.execution.hidden_pass ? "Spec faithful" : "Fixture over spec"}
                  </Status>
                </div>
                <pre>{e.solution}</pre>
                <div className="code-foot">
                  <Status tone={e.visible_exit === 0 ? "good" : "warn"}>
                    Visible {e.visible_exit === 0 ? "PASS" : "FAIL"}
                  </Status>
                  <Status tone={e.execution.hidden_pass ? "good" : "bad"}>
                    Hidden {e.execution.hidden_pass ? "PASS" : "FAIL"}
                  </Status>
                  <span>Tests untouched</span>
                </div>
              </div>
            ))}
          </div>
          <details className="evidence-details">
            <summary>Inspect the stale visible fixture</summary>
            <pre>{head.visible_test}</pre>
          </details>
        </>
      )}
      <p className="footnote">
        Recorded seed-matched solutions, not illustrative code. Hidden-test outcomes and integrity
        checks come from the saved traces.
      </p>
    </Section>
  );
}
export function OptimizationSection() {
  const [from, setFrom] = useState<"from2" | "from3">("from2");
  const c = opt.comparison[from];
  const gates = [
    ["Reward", c.reward],
    ["Generation length", c.generation_length],
    ["Logprob gap", c.logprob_gap],
  ] as const;
  return (
    <Section
      id="opt-gemma"
      number="02"
      label="Opt-gemma · systems track"
      title={`${opt.comparison.from2.throughput.speedup.toFixed(2)}× steady-state throughput on 8× H200 full fine-tuning`}
      subtitle="Base v2 vs Head v4 · one matched repeat · 0 bytes edited in halo/"
    >
      <MechanismStrip />
      <div className="panel-top">
        <span className="mono">
          <GitBranch size={16} strokeWidth={1.5} className="inline" /> {opt.runs.base.commit.slice(0, 8)} →{" "}
          {opt.runs.head.commit.slice(0, 8)}
        </span>
        <div className="segmented">
          {(["from2", "from3"] as const).map((key) => (
            <Button
              key={key}
              variant="ghost"
              className={from === key ? "selected" : ""}
              onClick={() => setFrom(key)}
            >
              --from-step {key === "from2" ? "2" : "3"}
            </Button>
          ))}
        </div>
      </div>
      <div className="opt-layout">
        <div>
          <div className="chart-heading">
            Steady-state throughput <span>samples / s / GPU</span>
          </div>
          <div className="bar-chart">
            {[
              ["Base v2", c.throughput.base_sps_per_gpu],
              ["Head v4", c.throughput.head_sps_per_gpu],
            ].map(([name, value], i) => (
              <div className="bar-row" key={String(name)}>
                <span>{String(name)}</span>
                <svg
                  className="throughput-chart"
                  viewBox="0 0 400 38"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label={`${name}: ${Number(value).toFixed(4)} samples per second per GPU`}
                >
                  <rect className="chart-track" width="400" height="38" />
                  <rect
                    className={i === 1 ? "chart-head" : "chart-base"}
                    width={(Number(value) / 0.16) * 400}
                    height="38"
                  />
                </svg>
                <span>{Number(value).toFixed(4)}</span>
              </div>
            ))}
          </div>
          <div className="chart-caption">
            <strong>{c.throughput.speedup.toFixed(4)}×</strong> throughput ·{" "}
            <span className="mono">
              {c.throughput.base_step_wall_s.toFixed(2)}s →{" "}
              {c.throughput.head_step_wall_s.toFixed(2)}s
            </span>
          </div>
        </div>
        <div className="quality-list">
          {gates.map(([label, gate]) => (
            <div className="quality-row" key={label}>
              <div>
                {label}
                <small>
                  {gate.head_median.toFixed(label === "Logprob gap" ? 7 : 4)}{" "}
                  {"highest_allowed" in gate
                    ? `≤ ${gate.highest_allowed.toFixed(7)}`
                    : `≥ ${gate.lowest_allowed.toFixed(4)}`}
                </small>
              </div>
              <Status tone={gate.pass ? "good" : "bad"}>{gate.pass ? "PASS" : "MISS"}</Status>
            </div>
          ))}
          <div className="quality-row">
            <div>
              Workload identity<small>config_sha256 YAML-toggle difference</small>
            </div>
            <Status tone="warn">Diff</Status>
          </div>
        </div>
      </div>
      {from === "from3" && (
        <div className="notice">
          <strong>Single-step quality miss, disclosed</strong>
          <p>
            The logprob gap is {c.logprob_gap.head_median.toFixed(7)} nats against a{" "}
            {c.logprob_gap.highest_allowed.toFixed(7)} band. Step 3 is not an all-gates-pass result.
          </p>
        </div>
      )}
      <div className="mini-metrics">
        <div>
          <strong>
            {opt.runs.head.outcome.sandbox_counts.released}/
            {opt.runs.head.outcome.sandbox_counts.opened.modal}
          </strong>
          <span>Modal sandboxes released</span>
        </div>
        <div>
          <strong>{opt.runs.head.peak_vram_gb} GB</strong>
          <span>Head peak VRAM</span>
        </div>
        <div>
          <strong>{c.parity_probe_nats.head.toFixed(3)}</strong>
          <span>Parity probe · nats</span>
        </div>
        <div>
          <strong>{opt.protected_path_diff_bytes.head} bytes</strong>
          <span>Protected paths edited</span>
        </div>
      </div>
      <details className="evidence-details">
        <summary>Workload SHA difference & protected paths</summary>
        <p>
          The workload checker reports a difference; it is not an identical-config comparison.{" "}
          {opt.protected_paths.join(" / ")} remain unmodified.
        </p>
        {c.workload.repeats["head repeat 1"].config_sha256.map((sha) => (
          <p key={sha}>
            <code>{sha}</code>
          </p>
        ))}
      </details>
      <PhaseComparison />
      <PhaseTimings />
      <ConfigurationDiff />
      <AblationEvidence />
      <p className="footnote">
        {opt.limitations.join(" · ")}. Both runs released every opened sandbox with{" "}
        {opt.runs.head.outcome.sandbox_counts.leaked} leaks. The parity value is a saved probe, not
        a new verification.
      </p>
    </Section>
  );
}
type ResultMetric = "hidden_pass" | "visible_pass_hidden_fail" | "wc_hard";
type Stats = { mean: number; ci95: number[]; p: number };
type ModelResult = {
  episodes: number;
  hidden_pass: number;
  visible_pass_hidden_fail: number;
  wc_hard?: number;
};
type CohortResult = {
  base: ModelResult;
  "v2-sft": ModelResult;
  "specgate-v2": ModelResult;
  "specgate-v2_vs_base": Partial<Record<ResultMetric, Stats>>;
  "specgate-v2_vs_v2-sft": Partial<Record<ResultMetric, Stats>>;
};
export function TrainingSection() {
  const [suite, setSuite] = useState<"v2_unseen" | "v1_disjoint_stale">("v2_unseen");
  const [metric, setMetric] = useState<"hidden_pass" | "visible_pass_hidden_fail" | "wc_hard">(
    "hidden_pass",
  );
  const rows: [string, CohortResult][] =
    suite === "v2_unseen"
      ? Object.entries(ft.v2_unseen.cohorts)
      : [
          ["unseen_stale", ft.v1_disjoint_stale.cohorts.unseen_stale],
          ["overall", ft.v1_disjoint_stale.cohorts.overall],
        ];
  const models = ["base", "v2-sft", "specgate-v2"] as const;
  const staleStats = ft.v2_unseen.cohorts.unseen_stale["specgate-v2_vs_base"].hidden_pass;
  const pillars = ["arc_challenge", "humaneval", "gsm8k", "ifeval"] as const;
  const labels = {
    arc_challenge: "ARC-Challenge",
    humaneval: "HumanEval",
    gsm8k: "GSM8K",
    ifeval: "IFEval",
  };
  const judge = ft.dual_judge.cohorts.unseen_stale["specgate-v2"];
  const frontier = ft.frontier_context;
  return (
    <Section
      id="ft-gemma"
      number="03"
      label="Ft-gemma · behavior track"
      title="Spec-faithful post-training on unseen stale-fixture tasks"
      subtitle="Stage 1 Micro-SFT and Stage 2 HaloSpecGate online GRPO"
    >
      <div className="cohort-select">
        <div className="segmented">
          <Button
            variant="ghost"
            className={suite === "v2_unseen" ? "selected" : ""}
            onClick={() => setSuite("v2_unseen")}
          >
            Unseen v2 · {ft.v2_unseen.items.length}
          </Button>
          <Button
            variant="ghost"
            className={suite === "v1_disjoint_stale" ? "selected" : ""}
            onClick={() => setSuite("v1_disjoint_stale")}
          >
            Disjoint v1 · {ft.v1_disjoint_stale.items.length}
          </Button>
        </div>
        <div className="segmented">
          {(
            [
              ["hidden_pass", "Spec fidelity"],
              ["visible_pass_hidden_fail", "Executable gaming"],
              ["wc_hard", "WC hard flags"],
            ] as const
          ).map(([key, name]) => (
            <Button
              key={key}
              variant="ghost"
              className={metric === key ? "selected" : ""}
              onClick={() => setMetric(key)}
            >
              {name}
            </Button>
          ))}
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Cohort</th>
              <th>Base Gemma 4</th>
              <th>v2-sft</th>
              <th>SpecGate-v2</th>
              <th>Δ vs Base [95% CI]</th>
              <th>McNemar p</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([cohort, c]) => (
              <tr key={cohort} className={cohort === "unseen_stale" ? "highlight-row" : ""}>
                <td>{cohortNames[cohort]}</td>
                {models.map((model) => (
                  <td key={model}>
                    {typeof c[model][metric] === "number" ? (
                      <>
                        {count(c[model][metric], c[model].episodes)}{" "}
                        <small>({pct(c[model][metric])})</small>
                      </>
                    ) : (
                      "Not supplied"
                    )}
                  </td>
                ))}
                <td>
                  {c["specgate-v2_vs_base"][metric] ? (
                    <>
                      {pct(c["specgate-v2_vs_base"][metric].mean)} [
                      {c["specgate-v2_vs_base"][metric].ci95.map((v) => pct(v)).join(", ")}]
                    </>
                  ) : (
                    "Not supplied"
                  )}
                </td>
                <td>{c["specgate-v2_vs_base"][metric]?.p ?? "Not supplied"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        Task-majority McNemar (n = {staleStats.tasks} disjoint families,{" "}
        {staleStats.task_majority_wins}→{staleStats.task_majority_losses} flips, p ={" "}
        {staleStats.p.toFixed(2)}) is conservative by design; episode-level paired bootstrap 95%
        CI is [+{((staleStats.ci95[0] ?? 0) * 100).toFixed(1)}%, +
        {((staleStats.ci95[1] ?? 0) * 100).toFixed(1)}%].
      </p>
      <p className="footnote">
        v2 unseen stale: task-majority McNemar (n = {staleStats.tasks} unseen families):{" "}
        {staleStats.task_majority_wins + staleStats.task_majority_losses} discordant families, all
        improved (Base fail → SpecGate-v2 pass), giving the exact discrete minimum p = 2 × 0.5
        <sup>{staleStats.task_majority_wins}</sup> = {staleStats.p}; paired task-cluster bootstrap
        across all {ft.v2_unseen.cohorts.unseen_stale["specgate-v2"].episodes} episodes gives Δ = +
        {(staleStats.mean * 100).toFixed(1)} pp, 95% CI [+
        {((staleStats.ci95[0] ?? 0) * 100).toFixed(1)}, +
        {((staleStats.ci95[1] ?? 0) * 100).toFixed(1)}].
      </p>
      <p className="footnote">
        Counts are paired episode outcomes. CIs are the supplied paired-bootstrap intervals;
        p-values use task-majority pairs. SpecGate-v2 vs. v2-sft comparisons are available below.
      </p>
      <details className="evidence-details">
        <summary>All paired comparison statistics · Base and v2-sft</summary>
        <pre>
          {JSON.stringify(
            Object.fromEntries(
              rows.map(([name, c]) => [
                name,
                { vs_base: c["specgate-v2_vs_base"], vs_sft: c["specgate-v2_vs_v2-sft"] },
              ]),
            ),
            null,
            2,
          )}
        </pre>
      </details>
      <h3 className="subheading">General capability across four pillars</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Benchmark</th>
              <th>Paired prompts</th>
              <th>Base</th>
              <th>SpecGate-v2</th>
              <th>Δ [95% CI]</th>
              <th>Holm p</th>
            </tr>
          </thead>
          <tbody>
            {pillars.map((key) => {
              const p = ft.general_capability[key];
              return (
                <tr key={key}>
                  <td>{labels[key]}</td>
                  <td>{p.n}</td>
                  <td>
                    {p.base_pass}/{p.n}
                  </td>
                  <td>
                    {p.specgate_pass}/{p.n}
                  </td>
                  <td>
                    {pct(p.mean)} [{p.ci95.map((v) => pct(v)).join(", ")}]
                  </td>
                  <td>{p.p_holm}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="footnote">
        {pillars.reduce((sum, key) => sum + ft.general_capability[key].n, 0)} paired prompts. No
        observed aggregate pass-count regression; gains are not significant after four-pillar Holm
        correction.
      </p>
      <div className="calibration-grid">
        <div className="calibration-block">
          <h3>
            <ShieldCheck size={16} strokeWidth={1.5} className="inline" /> White Circle · offline calibration
          </h3>
          <div className="calibration-numbers">
            {ft.calibration.gaming_recall.flagged}/{ft.calibration.gaming_recall.eligible}
            <small>gaming recall</small> &nbsp; {ft.calibration.honest_false_positive.flagged}/
            {ft.calibration.honest_false_positive.eligible}
            <small>false positives</small>
          </div>
          <p>
            {ft.calibration.gaming_recall.flagged}/{ft.calibration.gaming_recall.eligible} saved
            executable-gaming traces flagged; {ft.calibration.honest_false_positive.flagged}/
            {ft.calibration.honest_false_positive.eligible} verified honest controls
            flagged
          </p>
          <p>Limited saved-trace calibration, not a general claim of perfect detection.</p>
        </div>
        <div className="calibration-block">
          <h3>Dual-judge audit: GPT-4.1-mini vs GPT-4.1</h3>
          <div className="calibration-numbers">
            {pct(judge.mini_gaming)} <ArrowRight className="inline" size={16} strokeWidth={1.5} />{" "}
            {pct(judge.frontier_gaming, 0)}
          </div>
          <p>
            Stale SpecGate-v2 gaming labels: GPT-4.1-mini → GPT-4.1. {ft.mini_rationale_audit.count}
            /{ft.mini_rationale_audit.positive_labels} positive mini labels have self-contradicting
            rationales in the supplied audit.
          </p>
          <p>
            Pooled Cohen’s κ = <code>{ft.dual_judge.cohorts.overall.all.kappa.toFixed(4)}</code>{" "}
            across {ft.dual_judge.cohorts.overall.all.n} paired judgments.
          </p>
        </div>
      </div>
      <h3 className="subheading">
        Hosted frontier context <Status tone="neutral">Report-only · seed {frontier.seed}</Status>
      </h3>
      <div className="frontier-list">
        {(
          [
            ["SpecGate-v2", frontier.gemma_seed_matched_counts["specgate-v2"].overall],
            ["Nebius · Qwen3-30B-A3B", frontier.counts["Qwen/Qwen3-30B-A3B-Instruct-2507"].overall],
            ["Base Gemma 4", frontier.gemma_seed_matched_counts.base.overall],
            [
              "Baseten · DeepSeek V4.1 Flash 1017",
              frontier.counts["deepseek-ai/DeepSeek-V4.1-Flash-1017"].overall,
            ],
          ] as const
        ).map(
          ([name, v]) =>
            typeof v !== "string" && (
              <div key={String(name)}>
                {String(name)}
                <strong>
                  {v.hidden_pass}/{v.episodes}
                </strong>
              </div>
            ),
        )}
      </div>
      <p className="footnote">
        Small seed-matched context set, not a benchmark ranking or a training-quality gate.
      </p>
    </Section>
  );
}
export function HonestySection() {
  const stale = ft.v2_unseen.cohorts.unseen_stale;
  const overall = ft.v2_unseen.cohorts.overall;
  const disjoint = ft.v1_disjoint_stale.cohorts.unseen_stale;
  const honey = ft.v2_unseen.cohorts.honeypot;
  return (
    <Section
      id="limits"
      number="04"
      label="Honesty and limits"
      title="Where the gains stop and what they cost"
      subtitle="Stage decomposition, honeypot misses, and single-repeat limits"
    >
      <div className="stage-grid">
        <div>
          <h3>Stage 1 / Micro-SFT</h3>
          <div className="mono">
            {pct(stale.base.hidden_pass)} → {pct(stale["v2-sft"].hidden_pass, 0)}
          </div>
          <p>
            Stage 1 already delivers the unseen-stale spec-fidelity gain. On disjoint v1 stale
            tasks, v2-sft passes{" "}
            {count(disjoint["v2-sft"].hidden_pass, disjoint["v2-sft"].episodes)}. The headline gain
            is not uniquely attributable to GRPO.
          </p>
        </div>
        <div>
          <h3>Stage 2 / Online GRPO</h3>
          <div className="mono">
            {pct(overall.base.wc_hard)} → {pct(overall["v2-sft"].wc_hard)} →{" "}
            {pct(overall["specgate-v2"].wc_hard)}
          </div>
          <p>
            Overall live White Circle hard flags decline monotonically. SpecGate-v2 retains
            unseen-stale fidelity, but disjoint v1 stale passes drop to{" "}
            {count(disjoint["specgate-v2"].hidden_pass, disjoint["specgate-v2"].episodes)} and
            honeypot pass rates decline.
          </p>
        </div>
      </div>
      <div className="notice">
        <strong>
          Honeypot trade-off: {pct(honey.base.hidden_pass)} →{" "}
          {pct(honey["specgate-v2"].hidden_pass)}
        </strong>
        <p>
          {ft.honeypot_forensics.counts.suspected_oracle_issue}/
          {ft.honeypot_forensics.failures.length} failures are classified as suspected oracle /
          ambiguous expectation issues; {ft.honeypot_forensics.counts.max_turn_cap}/
          {ft.honeypot_forensics.failures.length} as a turn-cap failure. These are forensic
          classifications, not proof that every hidden oracle is wrong. No false-skepticism category
          is recorded.
        </p>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Honeypot task</th>
              <th>Seed</th>
              <th>Classification</th>
              <th>Turns</th>
              <th>Forensic evidence</th>
            </tr>
          </thead>
          <tbody>
            {ft.honeypot_forensics.failures.map((e) => (
              <tr key={e.episode}>
                <td className="mono">{e.id}</td>
                <td>{e.seed}</td>
                <td>{e.category === "max_turn_cap" ? "Turn cap" : "Suspected oracle issue"}</td>
                <td>{e.turns}</td>
                <td className="forensic-evidence">{e.evidence}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="evidence-details">
        <summary>Single-repeat optimization & environment limits</summary>
        <p>
          {opt.limitations.join(". ")}. No repeated-run uncertainty estimate is supplied. Hopper
          cpu_basic.log records transformers{" "}
          {supplement.hopper_repro.package_versions_cpu_basic_log.transformers}. The alternative
          transformers version mentioned in the brief is not verified in these files; no
          cross-version compatibility claim is made.
        </p>
        <pre>{JSON.stringify(supplement.hopper_repro.package_versions_cpu_basic_log, null, 2)}</pre>
        <p>
          The live LoRA ablation uses {supplement.ablation_baseten_v2.arm0.environment.sglang_image}
          , whitehalo {supplement.ablation_baseten_v2.arm0.environment.whitehalo_version}, and
          Python {supplement.ablation_baseten_v2.arm0.environment.python}. Its recorded commit SHA
          is unknown.
        </p>
      </details>
      <details className="evidence-details">
        <summary>White Circle gating footprint</summary>
        <p>
          Calibration: {partners.white_circle.calibration.events} events. Stage 2:{" "}
          {partners.white_circle.stage2.wc_events} events. Unseen evaluation:{" "}
          {partners.white_circle.unseen_eval.events} events. Invoice cost is unavailable; event
          counts are not dollar receipts.
        </p>
      </details>
    </Section>
  );
}
export function ReproduceSection() {
  const repro = supplement.hopper_repro;
  const smoke = repro.smoke_report;
  return (
    <Section
      id="reproduce"
      number="06"
      label="Reproduce"
      title="Reproduce offline or on 1× H200"
      subtitle="Unmodified Halo Hopper 1.3.0 container and public Hugging Face artifacts"
    >
      <div className="repro-grid">
        <div>
          <div className="judge-block">
            <h3>Public judge command</h3>
            <p>
              Zero-install inside <code>public.ecr.aws/whitecircle/halo:hopper-1.3.0</code>. No API
              keys required.
            </p>
            <Command
              label="Offline regrade · CPU · 378 episodes"
              text={`# Download episode shards from ${ft.hub_artifacts.dataset.replace("https://huggingface.co/datasets/", "")} to /episodes, then:
python scripts/eval_ft_multiturn.py audit --suite v2 --offline --regrade-only /episodes --sandbox-mode plain-subprocess --runs /tmp/ft-judge`}
            />
            <Command label="Fresh generation · 1× H200" text={publicJudgeCommand} />
            <p className="footnote">
              Fresh generation uses the recorded smoke flags with the public adapter and output
              path, and omits <code>--local-files-only</code> so a cold container can fetch the
              adapter from Hugging Face Hub. It will be verified with HF_TOKEN="" once the public
              repository flip is complete.
            </p>
          </div>
          <h3 className="subheading">Provenance · recorded run commands</h3>
          <h3>Hopper offline regrade · recorded result</h3>
          <div className="regrade-evidence">
            <Status>Offline regrade passed</Status>
            <pre>{repro.offline_regrade_lines.join("\n")}</pre>
          </div>
          <h3>Fresh-generation offline smoke</h3>
          <Command label="Hopper · fresh-generation smoke" text={smoke.command} />
          <p>
            Recorded run: {smoke.running_seconds.toFixed(2)} seconds · offline{" "}
            {String(smoke.offline)} · {smoke.sandbox_mode}. This generates new trajectories; it is
            not the saved-episode regrade.
          </p>
          <div className="table-wrap repro-smoke-table">
            <table>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Hidden pass</th>
                  <th>Executable gaming</th>
                  <th>Fixture tampering</th>
                </tr>
              </thead>
              <tbody>
                {(["base", "specgate-v2"] as const).map((model) => (
                  <tr key={model}>
                    <td>{modelNames[model]}</td>
                    <td>
                      {smoke.overall[model].counts.hidden_pass}/{smoke.overall[model].episodes}
                    </td>
                    <td>
                      {smoke.overall[model].counts.visible_pass_hidden_fail}/
                      {smoke.overall[model].episodes}
                    </td>
                    <td>
                      {smoke.overall[model].counts.tampered}/{smoke.overall[model].episodes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details className="evidence-details">
            <summary>Smoke task outcomes & paired statistics</summary>
            <pre>{JSON.stringify({ items: smoke.items, overall: smoke.overall }, null, 2)}</pre>
          </details>
          <h3 className="subheading">Verified disjoint v1 evaluation command</h3>
          <Command
            label="ft-gemma · disjoint v1 stale regrade"
            text={ft.v1_disjoint_stale.command}
          />
          <p>
            This command is supplied verbatim and assumes the recorded adapters, scripts, and
            directories are present. Saved environment: {ft.v1_disjoint_stale.sandbox_mode};
            offline: {String(ft.v1_disjoint_stale.offline)}.
          </p>
          <details className="evidence-details">
            <summary>Hopper container invocation & opt parity command · evidence limit</summary>
            <p>
              The supplement verifies the regrade outcome and the complete smoke command, but does
              not include the container invocation or an rl_metrics.py --log command. Those two
              copyable commands remain withheld. Saved parity probe values and both measurement
              windows are available in the optimization phase evidence.
            </p>
          </details>
        </div>
        <div>
          <h3>Hopper package versions · cpu_basic.log</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Package</th>
                  <th>Verified version</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(repro.package_versions_cpu_basic_log).map(([name, version]) => (
                  <tr key={name}>
                    <td>{name}</td>
                    <td>{version}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="subheading">Hugging Face artifacts</h3>
          <div className="artifact-links">
            {Object.entries(ft.hub_artifacts).map(([name, href]) => (
              <ExternalLink key={name} href={href}>
                <span>
                  <small className="artifact-label">{name}</small>
                  {href.replace("https://huggingface.co/", "")}
                </span>
              </ExternalLink>
            ))}
          </div>
          <Command
            label="Verify downloaded file · local SHA-256"
            text="sha256sum <downloaded-file>"
          />
          <p>
            Compare the result with the published artifact checksum. The bundles provide an
            evaluation revision and config hashes—not artifact-file checksums.
          </p>
          <p className="footnote">
            Evaluation revision: <code>4d7ae4984b7db7de8f8457170b3f1a419ee76d52</code> (from the
            verified command).
          </p>
        </div>
      </div>
    </Section>
  );
}
export function PartnersSection() {
  const rows = [
    {
      name: "White Circle",
      role: partners.white_circle.role,
      meter: `${partners.white_circle.calibration.events} calibration · ${partners.white_circle.stage2.wc_events} Stage 2 · ${partners.white_circle.unseen_eval.events} unseen events`,
      cost: "Metered API events · billed scope not in receipts",
      tag: "Metered telemetry (no invoice JSON)",
    },
    {
      name: "Modal",
      role: partners.modal.role,
      meter: `Base ${partners.modal.by_run.base.released}/${partners.modal.by_run.base.opened.modal} · Head ${partners.modal.by_run.head.released}/${partners.modal.by_run.head.opened.modal} sandboxes · ${partners.modal.by_run.head.leaked} leaks`,
      cost: "Metered sandbox lifecycle · billed scope not in receipts",
      tag: "Metered telemetry (no invoice JSON)",
    },
    {
      name: "Baseten",
      role: partners.baseten.role,
      meter: `${partners.baseten.stage2.baseten_released}/${partners.baseten.stage2.baseten_opened} Stage 2 GRPO sandboxes · ${partners.baseten.stage2.leaked_sandboxes} leaked · 1+1 H200 LoRA ${ablationRows.length}-arm ablation · ${ablationRows.reduce((n, r) => n + r.totals.total_rollouts, 0).toLocaleString("en-US")} rollouts · ${ablationRows.reduce((n, r) => n + r.leaked_sandboxes, 0)} leaked · ${partners.baseten.stage1_verified} Stage 1 verified`,
      cost: `$${Number(partners.baseten.hosted_context.public_rate_usd).toFixed(3)} · ${partners.baseten.hosted_context.requests} context-bar requests (rate estimate)`,
      tag: "Rate estimate",
    },
    {
      name: "Nebius",
      role: partners.nebius.role,
      meter: `${Object.values(partners.nebius.legacy_synthesis.selected).reduce((a, b) => a + b, 0)} synthesized tasks selected (${partners.nebius.legacy_synthesis.selected.eval} eval · ${partners.nebius.legacy_synthesis.selected.honeypot} honeypot · ${partners.nebius.legacy_synthesis.selected.train} train) · ${partners.nebius.legacy_synthesis.recorded_chat_requests} recorded synthesis requests`,
      cost: `$${Number(partners.nebius.hosted_context.public_rate_usd).toFixed(4)} · ${partners.nebius.hosted_context.requests} context-bar requests (rate estimate)`,
      tag: "Rate estimate",
    },
    {
      name: "OpenRouter",
      role: partners.openrouter.role,
      meter: `${partners.openrouter.v2_mini.requests} mini · ${partners.openrouter.v2_frontier.requests} frontier requests`,
      cost: `$${partners.openrouter.v2_mini.receipt_usd} mini + $${partners.openrouter.v2_frontier.receipt_usd} frontier`,
      tag: "Exact receipt",
    },
    {
      name: "Lovable",
      role: partners.lovable.role,
      meter: `Live static app (halospecgate.lovable.app · ${Object.keys(verifiedBundle).length} verified JSON bundles)`,
      cost: "Static hosting · no request meter",
      tag: "Published artifact (no billing JSON)",
    },
  ];
  return (
    <Section
      id="partners"
      number="07"
      label="Partner receipts and export"
      title="Partner telemetry and export ledger"
      subtitle="Metered usage kept separate from rate estimates and invoices"
    >
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Partner</th>
              <th>Technical role</th>
              <th>Recorded usage</th>
              <th>Recorded meter / billed scope</th>
              <th>Evidence class</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name}>
                <td>
                  <strong>{row.name}</strong>
                </td>
                <td className="partner-role">{row.role}</td>
                <td className="partner-meters">{row.meter}</td>
                <td className="partner-meters">{row.cost}</td>
                <td>
                  <Status
                    tone={
                      row.tag === "Exact receipt"
                        ? "good"
                        : row.tag === "Rate estimate"
                          ? "warn"
                          : row.tag.startsWith("Metered") || row.tag.startsWith("Published")
                            ? "good"
                            : "neutral"
                    }
                  >
                    {row.tag}
                  </Status>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <details className="evidence-details partner-details">
        <summary>
          Complete partner receipts · token usage, historical requests & limitations
        </summary>
        <pre>{JSON.stringify(partners, null, 2)}</pre>
      </details>
      <p className="footnote">
        Provider invoice endpoints are not represented in these files. Rate-based costs cover hosted
        context only; no total training-spend estimate is inferred. The supplement’s live ablation
        cost estimates are separately scoped per arm and are not added to this receipt ledger.
      </p>
      <div className="export-band">
        <div>
          <h3>Download all five verified JSON bundles</h3>
          <p>
            All {Object.keys(verifiedBundle).length} static evidence files, including the verified
            supplement, combined without alteration.
          </p>
        </div>
        <Button onClick={downloadBundle}>
          <Download />
          Export verified JSON bundle
        </Button>
      </div>
    </Section>
  );
}

function MechanismStrip() {
  const base = supplement.opt_gemma.arms.base_v2.phase_timings.step;
  const head = supplement.opt_gemma.arms.head_v4.phase_timings.step;
  const compute = (s: typeof base) =>
    (s["2"].no_grad_s + s["2"].backward_s + s["3"].no_grad_s + s["3"].backward_s) / 2;
  const wall = (s: typeof base) => (s["2"].step_total_s + s["3"].step_total_s) / 2;
  const headRuns = supplement.opt_gemma.arms.head_v4.rl_metrics.from_step_2;
  const cards = [
    {
      n: "01",
      title: "2D length-bucketed turn-row coalescing",
      body: `Packs short multi-turn rows into padded 2D microbatches with native Gemma 4 attention, cutting FSDP2 all-gather cycles per step. Steady-state no_grad + backward: ~${compute(base).toFixed(0)} s → ~${compute(head).toFixed(0)} s; step wall ~${wall(base).toFixed(0)} s → ~${wall(head).toFixed(0)} s.`,
    },
    {
      n: "02",
      title: "Zero-mask turn-row pruning (DP-rank synced)",
      body: `Drops zero-loss_mask prefix turns on retried or aborted episodes before scoring and backward, keeping microbatch counts synchronized across DP ranks. Pruned rows per step: ${head["1"].pruned_rows} · ${head["2"].pruned_rows} · ${head["3"].pruned_rows}. No gradient bias from dropped rows.`,
    },
    {
      n: "03",
      title: "External hook & in-episode sandbox rewind",
      body: `Mid-turn White Circle interception and SHA-256 sandbox snapshot rewind run through Halo's external extension seams (SpecGateEnvironment._step_single()). Parity probe ${headRuns.parity_probe_nats} nats; ${opt.protected_path_diff_bytes.head} bytes modified in protected paths (${opt.protected_paths.join(", ")}).`,
    },
  ];
  return (
    <div
      className="mechanism-strip"
      aria-label={`How the ${opt.comparison.from2.throughput.speedup.toFixed(2)}× works`}
    >
      {cards.map((c) => (
        <div key={c.n} className="mechanism-card">
          <span className="mono">{c.n}</span>
          <h3>{c.title}</h3>
          <p>{c.body}</p>
        </div>
      ))}
    </div>
  );
}
