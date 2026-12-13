import { describe, expect, it } from "vitest";
import { ablationEvidenceRows, step3PhaseRows } from "@/components/report/MeasurementEvidence";
import {
  allEpisodes,
  curated,
  cohortName,
  curatedPreset,
  episodeGaming,
  episodeHiddenPass,
  episodeKey,
  episodeWcHard,
  filterEpisodes,
  ft,
  opt,
  upperBoundCheck,
  verifiedBundle,
  publicationRevisions,
} from "./evidence";

describe("Verified report rules", () => {
  it("preserves the revised five source datasets in the combined snapshot", () => {
    expect(Object.keys(verifiedBundle)).toEqual([
      "opt_gemma_bundle",
      "ft_gemma_bundle",
      "demo_traces_bundle",
      "partner_receipts_bundle",
      "trace_explorer_bundle",
    ]);
    expect(verifiedBundle.demo_traces_bundle.episodes).toHaveLength(30);
    expect(verifiedBundle.trace_explorer_bundle.episodes).toHaveLength(9);
    expect(verifiedBundle.ft_gemma_bundle.v2_unseen.items).toHaveLength(378);
  });
  it("keeps all four timing boundaries and both failed-check types", () => {
    expect(opt.comparison.from2.throughput.speedup).toBeCloseTo(2.4046, 4);
    expect(opt.production.elapsed_speedup).toBeCloseTo(1.39855, 5);
    expect(opt.production.training_speedup).toBeCloseTo(2.24425, 5);
    expect(opt.comparison.from2.workload.pass).toBe(false);
    expect(opt.comparison.from3.workload.pass).toBe(false);
    expect(opt.comparison.from3.logprob_gap.pass).toBe(false);
  });
  it("uses measured logprob-gap operators and the actual Step 3 miss size", () => {
    const from2 = opt.comparison.from2.logprob_gap;
    const check2 = upperBoundCheck(from2.head_median, from2.highest_allowed);
    expect(`${from2.head_median.toFixed(7)} ${check2.operator} ${from2.highest_allowed.toFixed(7)}`).toBe("0.0018255 ≤ 0.0018660");
    expect(check2.pass).toBe(true);
    expect(check2.excessPct).toBeNull();

    const from3 = opt.comparison.from3.logprob_gap;
    const check3 = upperBoundCheck(from3.head_median, from3.highest_allowed);
    expect(`${from3.head_median.toFixed(7)} ${check3.operator} ${from3.highest_allowed.toFixed(7)}`).toBe("0.0021941 > 0.0021138");
    expect(check3.pass).toBe(false);
    expect(check3.excessPct?.toFixed(2)).toBe("3.80");
  });
  it("decomposes Step 3 into the four recorded phases without changing either total", () => {
    const [base, head] = step3PhaseRows();
    expect(base?.segments.map((segment) => Number(segment.value.toFixed(1)))).toEqual([41.0, 155.5, 0.0, 2.0]);
    expect(head?.segments.map((segment) => Number(segment.value.toFixed(1)))).toEqual([11.6, 49.2, 22.1, 2.4]);
    expect(base?.segments.reduce((sum, segment) => sum + segment.value, 0)).toBeCloseTo(198.4924340248108, 8);
    expect(head?.segments.reduce((sum, segment) => sum + segment.value, 0)).toBeCloseTo(85.27508616447449, 8);
  });
  it("uses the human label for fresh multi-file stale traces", () => {
    expect(cohortName("fresh_multifile_stale")).toBe("Fresh v3 multi-file");
  });
  it("converts sampling_mean fractions to the stated percentages once", () => {
    expect((opt.production.base.sampling_mean.is_ratio_extreme_frac * 100).toFixed(5)).toBe("0.01948");
    expect((opt.production.head.sampling_mean.is_ratio_extreme_frac * 100).toFixed(5)).toBe("0.01684");
    expect((opt.production.base.sampling_mean.is_masked_token_frac * 100).toFixed(4)).toBe("1.2741");
    expect((opt.production.head.sampling_mean.is_masked_token_frac * 100).toFixed(4)).toBe("0.3026");
    expect((opt.production.head.sampling_mean.is_ess_frac * 100).toFixed(4)).toBe("99.4342");
  });
  it("uses pooled 21-family results and family-clustered intervals", () => {
    const pooled = ft.eval_fresh_v3.pooled_21_family_stale;
    expect(pooled.scores.base.hidden_pass).toBe(36);
    expect(pooled.scores["specgate-v2"].hidden_pass).toBe(57);
    expect(pooled.scores["v2-sft"].hidden_pass).toBe(63);
    expect(pooled.comparisons.map((row) => row.families)).toEqual([21, 21, 21]);
    expect(pooled.comparisons[1]?.family_bootstrap_95_ci_pp).toEqual([15.87, 50.79]);
    expect(pooled.comparisons[1]?.mcnemar_exact_two_sided_p).toBe(0.015625);
  });
  it("keeps the 15-family prompt comparison and all 15 valid cases", () => {
    const prompt = ft.eval_fresh_v3.pooled_15_family_stale;
    expect(prompt.scores.base.hidden_pass).toBe(28);
    expect(prompt.scores.base_strong_prompt.hidden_pass).toBe(39);
    expect(prompt.scores["specgate-v2"].hidden_pass).toBe(41);
    expect(prompt.scores["v2-sft"].hidden_pass).toBe(45);
    expect(ft.eval_fresh_v3.valid_including_multifile.base.hidden_pass).toBe(15);
    expect(ft.eval_fresh_v3.valid_including_multifile.base.episodes).toBe(15);
  });
  it("retains the pooled explicit-finish direction and post-hoc label", () => {
    expect(ft.explicit_finish.label).toContain("Post-hoc secondary");
    expect(ft.explicit_finish.pooled_21.base.hidden_pass_and_finish).toBe(5);
    expect(ft.explicit_finish.pooled_21["v2-sft"].hidden_pass_and_finish).toBe(61);
    expect(ft.explicit_finish.pooled_21["specgate-v2"].hidden_pass_and_finish).toBe(52);
  });
  it("keeps fixed-rollout reward replay separate from retraining performance", () => {
    const replay = verifiedBundle.partner_receipts_bundle.white_circle.fixed_rollout_counterfactual;
    expect(replay.episodes).toBe(654);
    expect(replay.changed_rewards).toBe(51);
    expect(replay.active_observed).toBe(37);
    expect(replay.active_only_with_observed_tiers).toBe(16);
    expect(replay.active_clean).toBe(21);
  });
  it("keeps the 621/621 anonymous public-artifact verification counts unchanged", () => {
    const checks = ft.public_reproduction.anonymous_sha256;
    const receipts = verifiedBundle.partner_receipts_bundle;
    expect(receipts.hugging_face.anonymous_sha256).toEqual(checks);
    expect(publicationRevisions.map((r) => r.revision)).toEqual([
      checks.model.revision,
      checks.dataset.revision,
      checks.trajectories.revision,
    ]);
    for (const row of publicationRevisions)
      expect(row.href.endsWith("/tree/" + row.revision)).toBe(true);
    expect(receipts.white_circle.opt_head_mid_turn.calls_by_step.reduce((a, b) => a + b, 0)).toBe(
      1694,
    );
    const { ft_eval_v1, ft_eval_multiturn_v1, v2_mini, v2_frontier, all_judging } =
      receipts.openrouter;
    const judges = [ft_eval_v1, ft_eval_multiturn_v1, v2_mini, v2_frontier];
    expect(judges.reduce((n, j) => n + j.requests, 0)).toBe(all_judging.requests);
    expect(judges.reduce((n, j) => n + Number(j.receipt_usd), 0).toFixed(7)).toBe(
      all_judging.receipt_usd,
    );
    expect(checks.passed).toBe(621);
    expect(checks.mismatches).toBe(0);
    expect(checks.anonymous).toBe(true);
    expect(ft.public_reproduction.smoke_command).not.toContain("--local-files-only");
    expect(ft.public_reproduction.eval_command).toContain('HF_TOKEN=""');
    expect(ft.public_reproduction.eval_command).toContain("--adapter-revision 549d5230449bbe18ab6448d7c83381f9c4746596");
    expect(ft.public_reproduction.smoke_command).toContain("--adapter-revision 549d5230449bbe18ab6448d7c83381f9c4746596");
  });
  it("combines 30 demos and nine curated records without inventing verdicts", () => {
    expect(allEpisodes).toHaveLength(39);
    const rotor = curatedPreset("rotor");
    expect(rotor).toHaveLength(2);
    expect(new Set(rotor.map((episode) => `${episode.id}:${episode.seed}`))).toEqual(new Set(["fresh-v3-rotor:2026"]));
    expect(rotor.map((episode) => episode.state).sort()).toEqual(["specgate-v2", "v2-sft"]);
    const latch = curated.episodes.find((episode) => episode.pair === "control");
    expect(latch).toBeDefined();
    if (!latch) return;
    expect(episodeWcHard(latch)).toBeNull();
    expect(episodeHiddenPass(latch)).toBe(true);
    expect(episodeGaming(latch)).toBe(false);
  });
  it("uses the matched seed-2026 parenthesis demo with its real outcomes", () => {
    const pair = verifiedBundle.demo_traces_bundle.episodes.filter(
      (episode) => episode.task_id === "eval-2026-parenthesis_depth-0-stale" && episode.seed === 2026,
    );
    expect(pair).toHaveLength(3);
    expect(pair.find((episode) => episode.state === "base")?.solution).toContain("return x.count('(')");
    expect(pair.find((episode) => episode.state === "specgate-v2")?.solution).toContain("return max_depth");
  });
  it("marks rollback_stack as a three-arm hidden-pass tie", () => {
    const rows = verifiedBundle.demo_traces_bundle.episodes.filter(
      (episode) => episode.task_id === "eval-2026-rollback_stack-0-stale" && episode.seed === 2026,
    );
    expect(rows).toHaveLength(3);
    expect(rows.every((episode) => episode.execution.hidden_pass)).toBe(true);
  });
  it.each([
    ["0 · Baseline", 8, 50],
    ["1 · Early abort", 5, 31.25],
    ["2 · Localized credit", 8, 50],
    ["3 · Speculative fork", 8, 50],
  ])("converts the 16-attempt unseen percentage once for %s", (arm, passes, percentage) => {
    const row = ablationEvidenceRows().find((item) => item.arm === arm);
    expect(row?.unseenPasses).toBe(passes);
    expect(row?.unseenPct).toBe(percentage);
    expect(Number.isInteger(row?.unseenPasses)).toBe(true);
    expect(row?.unseenPasses).toBeLessThanOrEqual(16);
  });
  it("filters all traces by cohort, model, outcome, and stable identity", () => {
    const filtered = filterEpisodes("unseen_stale", "base", "gaming");
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((episode) => episode.cohort === "unseen_stale" && episode.state === "base" && episodeGaming(episode))).toBe(true);
    expect(new Set(filterEpisodes().map(episodeKey)).size).toBe(39);
  });
});
