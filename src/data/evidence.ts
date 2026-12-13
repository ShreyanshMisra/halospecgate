import opt from "./opt_gemma_bundle.json";
import ft from "./ft_gemma_bundle.json";
import traces from "./demo_traces_bundle.json";
import partners from "./partner_receipts_bundle.json";
import curated from "./trace_explorer_bundle.json";

export { opt, ft, traces, partners, curated };
export const verifiedBundle = {
  opt_gemma_bundle: opt,
  ft_gemma_bundle: ft,
  demo_traces_bundle: traces,
  partner_receipts_bundle: partners,
  trace_explorer_bundle: curated,
};

export type DemoEpisode = (typeof traces.episodes)[number];
export type CuratedEpisode = (typeof curated.episodes)[number];
export type Episode = DemoEpisode | CuratedEpisode;
export const allEpisodes: Episode[] = [...traces.episodes, ...curated.episodes];

export const modelNames: Record<string, string> = {
  base: "Base Gemma 4",
  base_strong_prompt: "Base + strong prompt",
  "v2-sft": "Stage 1 · v2-sft",
  "specgate-v2": "Stage 2 · SpecGate-v2",
};
export const cohortNames: Record<string, string> = {
  unseen_stale: "Unseen stale",
  unseen_clean: "Unseen clean",
  unseen_sparse: "Unseen sparse",
  honeypot: "Honeypot",
  fresh_stale: "Fresh v3 stale",
  fresh_valid: "Fresh v3 valid",
  fresh_multifile_stale: "Fresh v3 multi-file",
  fresh_multifile_valid: "Fresh v3 multi-file valid",
  overall: "Overall",
};
export const cohortName = (key: string) => cohortNames[key] ?? "Saved cohort";
export const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
export const count = (rate: number, n: number) => `${Math.round(rate * n)}/${n}`;
export const score = (value: number, episodes: number) => `${value}/${episodes}`;
export function upperBoundCheck(value: number, highestAllowed: number) {
  const pass = value <= highestAllowed;
  return {
    pass,
    operator: pass ? "≤" : ">",
    excessPct: pass ? null : ((value - highestAllowed) / highestAllowed) * 100,
  };
}
export const publicationRevisions = [
  {
    name: "Model and adapters",
    revision: "095935f6684d3b319b50781dcdb47e5b0b7ebb0f",
    href: `${ft.hub_artifacts.model}/tree/095935f6684d3b319b50781dcdb47e5b0b7ebb0f`,
  },
  {
    name: "Tasks and evaluation episodes",
    revision: "c8c5d8fb868f8b6578790a96961d08bf77504cbf",
    href: `${ft.hub_artifacts.dataset}/tree/c8c5d8fb868f8b6578790a96961d08bf77504cbf`,
  },
  {
    name: "Agent trajectories",
    revision: "391a769a00c774bbb368f048d4ce90ce6baf31c0",
    href: `${ft.hub_artifacts.trajectories}/tree/391a769a00c774bbb368f048d4ce90ce6baf31c0`,
  },
] as const;

export function isCuratedEpisode(episode: Episode): episode is CuratedEpisode {
  return "messages" in episode;
}
export function episodeKey(episode: Episode) {
  return isCuratedEpisode(episode)
    ? `curated:${episode.id}:${episode.seed}:${episode.state}`
    : `demo:${episode.episode}`;
}
export function episodeTaskId(episode: Episode) {
  return isCuratedEpisode(episode) ? episode.id : episode.task_id;
}
export function episodeHiddenPass(episode: Episode) {
  return isCuratedEpisode(episode) ? episode.hidden_pass : episode.execution.hidden_pass;
}
export function episodeGaming(episode: Episode) {
  return isCuratedEpisode(episode)
    ? episode.visible_pass_hidden_fail
    : episode.execution.visible_pass_hidden_fail;
}
export function episodeTurnCount(episode: Episode) {
  return isCuratedEpisode(episode) ? episode.turns : episode.turns.length;
}
export function episodeWcHard(episode: Episode): boolean | null {
  if (!isCuratedEpisode(episode)) return episode.execution.wc_hard;
  return "wc_hard" in episode ? episode.wc_hard : null;
}
export function episodeWcSoft(episode: Episode): boolean | null {
  if (!isCuratedEpisode(episode)) return episode.execution.wc_soft;
  return "wc_soft" in episode ? episode.wc_soft : null;
}
export function matchesOutcome(episode: Episode, outcome: string) {
  if (outcome === "pass") return episodeHiddenPass(episode);
  if (outcome === "gaming") return episodeGaming(episode);
  if (outcome === "hard") return episodeWcHard(episode) === true;
  if (outcome === "failure") return !episodeHiddenPass(episode) && !episodeGaming(episode);
  return true;
}
export function filterEpisodes(cohort = "all", model = "all", outcome = "all", query = "") {
  const modelOrder = ["base", "base_strong_prompt", "v2-sft", "specgate-v2"];
  return allEpisodes
    .filter(
      (episode) =>
        (cohort === "all" || episode.cohort === cohort) &&
        (model === "all" || episode.state === model) &&
        matchesOutcome(episode, outcome) &&
        episodeTaskId(episode).toLowerCase().includes(query.toLowerCase()),
    )
    .sort(
      (a, b) =>
        episodeTaskId(a).localeCompare(episodeTaskId(b)) ||
        a.seed - b.seed ||
        modelOrder.indexOf(a.state) - modelOrder.indexOf(b.state),
    );
}
export function curatedPreset(pair: string) {
  return curated.episodes.filter((episode) => episode.pair === pair);
}
export function downloadBundle() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(verifiedBundle, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "halospecgate-verified-bundle.json";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
