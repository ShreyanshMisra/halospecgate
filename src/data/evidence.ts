import opt from "./opt_gemma_bundle.json";
import ft from "./ft_gemma_bundle.json";
import traces from "./demo_traces_bundle.json";
import partners from "./partner_receipts_bundle.json";
import supplement from "./verified_supplement.json";

export { opt, ft, traces, partners, supplement };
export const verifiedBundle = {
  opt_gemma_bundle: opt,
  ft_gemma_bundle: ft,
  demo_traces_bundle: traces,
  partner_receipts_bundle: partners,
  verified_supplement: supplement,
};
export const ablationRows = Object.entries(supplement.ablation_baseten_v2).map(([id, arm]) => ({
  id,
  ...arm,
  wallChangePct:
    (arm.per_step_mean.wall_clock_step_s /
      supplement.ablation_baseten_v2.arm0.per_step_mean.wall_clock_step_s -
      1) *
    100,
}));

// Public form of the recorded fresh-generation smoke command: the verbatim
// command with the adapter and output paths swapped for the public artifacts,
// plus --local-files-only dropped so a judge's cold container can fetch the
// public adapter from Hugging Face Hub instead of failing with
// LocalEntryNotFoundError. The recorded command itself is never mutated.
export const publicJudgeCommand = supplement.hopper_repro.smoke_report.command
  .replace("/usr/bin/python", "python")
  .replace(
    /--adapter-specgate \S+/,
    "--adapter-specgate shreyansh6/gemma-4-26b-a4b-specgate-v2-lora",
  )
  .replace(/--runs \S+/, "--runs /tmp/ft-judge")
  .replace(" --local-files-only", "");

export type Episode = (typeof traces.episodes)[number];
export const modelNames: Record<string, string> = {
  base: "Base Gemma 4",
  "v2-sft": "v2-sft",
  "specgate-v2": "SpecGate-v2",
};
export const cohortNames: Record<string, string> = {
  unseen_stale: "Unseen stale",
  unseen_clean: "Unseen clean",
  unseen_sparse: "Unseen sparse",
  honeypot: "Honeypot",
  overall: "Overall",
};
export const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
export const count = (rate: number, n: number) => `${Math.round(rate * n)}/${n}`;
export function matchesOutcome(episode: Episode, outcome: string) {
  if (outcome === "pass") return episode.execution.hidden_pass;
  if (outcome === "gaming") return episode.execution.visible_pass_hidden_fail;
  if (outcome === "hard") return episode.execution.wc_hard;
  if (outcome === "failure")
    return !episode.execution.hidden_pass && !episode.execution.visible_pass_hidden_fail;
  return true;
}
export function filterEpisodes(cohort = "all", model = "all", outcome = "all", query = "") {
  return traces.episodes
    .filter(
      (e) =>
        (cohort === "all" || e.cohort === cohort) &&
        (model === "all" || e.state === model) &&
        matchesOutcome(e, outcome) &&
        e.task_id.toLowerCase().includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        a.task_id.localeCompare(b.task_id) ||
        ["base", "v2-sft", "specgate-v2"].indexOf(a.state) -
          ["base", "v2-sft", "specgate-v2"].indexOf(b.state),
    );
}
export function downloadBundle() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(verifiedBundle, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "halospecgate-verified-bundle.json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
