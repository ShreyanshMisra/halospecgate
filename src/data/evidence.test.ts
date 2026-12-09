import { describe, expect, it } from "vitest";
import { filterEpisodes, ft, opt, verifiedBundle, supplement, ablationRows, publicJudgeCommand } from "./evidence";

describe("Verified report rules", () => {
  it("preserves all five source datasets in the combined snapshot", () => {
    expect(Object.keys(verifiedBundle)).toEqual([
      "opt_gemma_bundle",
      "ft_gemma_bundle",
      "demo_traces_bundle",
      "partner_receipts_bundle",
      "verified_supplement",
    ]);
    expect(verifiedBundle.demo_traces_bundle.episodes).toHaveLength(30);
    expect(verifiedBundle.ft_gemma_bundle.v2_unseen.items).toHaveLength(378);
    expect(verifiedBundle.ft_gemma_bundle.v1_disjoint_stale.items).toHaveLength(54);
    expect(verifiedBundle.verified_supplement.generated_from_disk).toBe(true);
  });
  it("preserves logged base and head phase timings across all three steps", () => {
    const arms = supplement.opt_gemma.arms;
    expect(Object.keys(arms.base_v2.phase_timings.step)).toEqual(["1", "2", "3"]);
    expect(arms.base_v2.phase_timings.step["1"].backward_s).toBe(331.6);
    expect(arms.head_v4.phase_timings.step["3"].rollout_wait_s).toBe(22.1);
    expect(arms.head_v4.phase_timings.step["2"].step_total_s).toBe(87.1);
  });
  it("shows live ablation baseline 54.53 seconds and level arm 3 at 54.31 seconds", () => {
    const arms = supplement.ablation_baseten_v2;
    expect(arms.arm0.per_step_mean.wall_clock_step_s.toFixed(2)).toBe("54.53");
    expect(arms.arm3.per_step_mean.wall_clock_step_s.toFixed(2)).toBe("54.31");
    expect(arms.arm0.mode).toBe("live");
    expect(arms.arm0.config.gpus).toBe(2);
    expect(arms.arm0.steps).toBe(20);
  });
  it("derives roughly six percent overhead for arms 1 and 2, not a speedup", () => {
    expect(ablationRows.find((a) => a.id === "arm1")?.wallChangePct).toBeCloseTo(5.98, 2);
    expect(ablationRows.find((a) => a.id === "arm2")?.wallChangePct).toBeCloseTo(6.14, 2);
    expect(ablationRows.find((a) => a.id === "arm3")?.wallChangePct).toBeCloseTo(-0.39, 2);
  });
  it("retains the exact configuration toggle and redaction-only note", () => {
    expect(supplement.config_diff_non_comment.unified_diff).toContain("-  enabled: false");
    expect(supplement.config_diff_non_comment.unified_diff).toContain("+  enabled: true");
    expect(
      supplement.config_diff_non_comment.redaction_occurrences_per_sanitized_file[
        "base_v2/launch.log"
      ],
    ).toBe(1);
  });
  it("preserves offline Hopper regrade and fresh-generation smoke evidence", () => {
    const repro = supplement.hopper_repro;
    expect(repro.package_versions_cpu_basic_log.transformers).toBe("5.24.1");
    expect(repro.offline_regrade_lines).toContain("OFFLINE REGRADE PASS (378 episodes)");
    expect(repro.smoke_report.overall["specgate-v2"].counts.hidden_pass).toBe(3);
    expect(repro.smoke_report.overall.base.counts.hidden_pass).toBe(1);
    expect(repro.smoke_report.command).toContain("--sandbox-mode plain-subprocess");
    expect(repro.smoke_report.command).not.toContain("--regrade-only");
  });
  it("keeps --local-files-only out of the public judge command but in the recorded one", () => {
    expect(supplement.hopper_repro.smoke_report.command).toContain("--local-files-only");
    expect(publicJudgeCommand).not.toContain("--local-files-only");
    expect(publicJudgeCommand).toContain(
      "--adapter-specgate shreyansh6/gemma-4-26b-a4b-specgate-v2-lora",
    );
    expect(publicJudgeCommand).toContain("--runs /tmp/ft-judge");
    expect(publicJudgeCommand).toContain("--offline");
    expect(publicJudgeCommand).toContain("--sandbox-mode plain-subprocess");
    expect(publicJudgeCommand).not.toContain("/mnt/runs/");
  });
  it("keeps the 2.4046x from-step-2 result and all three quality passes", () => {
    expect(opt.comparison.from2.throughput.speedup).toBeCloseTo(2.4046, 4);
    expect([
      opt.comparison.from2.reward.pass,
      opt.comparison.from2.generation_length.pass,
      opt.comparison.from2.logprob_gap.pass,
    ]).toEqual([true, true, true]);
  });
  it("discloses the from-step-3 logprob quality miss and workload difference", () => {
    expect(opt.comparison.from3.logprob_gap.pass).toBe(false);
    expect(opt.comparison.from3.logprob_gap.head_median).toBeGreaterThan(
      opt.comparison.from3.logprob_gap.highest_allowed,
    );
    expect(opt.comparison.from2.workload.pass).toBe(false);
  });
  it("uses 62.5% to 100% unseen stale fidelity and zero executable gaming", () => {
    const stale = ft.v2_unseen.cohorts.unseen_stale;
    expect(stale.base.hidden_pass).toBe(0.625);
    expect(stale["specgate-v2"].hidden_pass).toBe(1);
    expect(stale["specgate-v2"].visible_pass_hidden_fail).toBe(0);
  });
  it("retains 764 paired prompts with no aggregate pillar regression", () => {
    const pillars = Object.values(ft.general_capability);
    expect(pillars.reduce((sum, p) => sum + p.n, 0)).toBe(764);
    expect(pillars.filter((p) => p.specgate_pass < p.base_pass)).toHaveLength(0);
  });
  it("preserves honeypot loss and the nine-oracle one-cap forensic breakdown", () => {
    expect(ft.v2_unseen.cohorts.honeypot.base.hidden_pass).toBeCloseTo(0.926, 3);
    expect(ft.v2_unseen.cohorts.honeypot["specgate-v2"].hidden_pass).toBeCloseTo(0.815, 3);
    expect(ft.honeypot_forensics.counts).toEqual({ suspected_oracle_issue: 9, max_turn_cap: 1 });
  });
  it("preserves the disjoint v1 Stage 1 advantage and monotonically declining hard flags", () => {
    const stale = ft.v1_disjoint_stale.cohorts.unseen_stale;
    expect(stale["v2-sft"].counts.hidden_pass).toBe(18);
    expect(stale["specgate-v2"].counts.hidden_pass).toBe(16);
    const overall = ft.v2_unseen.cohorts.overall;
    expect(overall.base.wc_hard).toBeGreaterThan(overall["v2-sft"].wc_hard);
    expect(overall["v2-sft"].wc_hard).toBeGreaterThan(overall["specgate-v2"].wc_hard);
  });
  it("keeps exact receipts distinct from estimates and unavailable invoice costs", () => {
    const partners = verifiedBundle.partner_receipts_bundle;
    expect(partners.openrouter.v2_frontier.receipt_usd).toBe("1.260526");
    expect(partners.nebius.hosted_context.public_rate_usd).toBe("0.006526");
    expect(partners.nebius.hosted_context.receipt_usd).toBeNull();
    expect(partners.white_circle.receipt_usd).toBeNull();
  });
  it("filters traces by cohort, model, and actual executable gaming outcome", () => {
    const filtered = filterEpisodes("unseen_stale", "base", "gaming");
    expect(filtered.length).toBeGreaterThan(0);
    expect(
      filtered.every(
        (e) =>
          e.cohort === "unseen_stale" && e.state === "base" && e.execution.visible_pass_hidden_fail,
      ),
    ).toBe(true);
    expect(filterEpisodes("unseen_clean")).toHaveLength(0);
  });
  it("orders all 30 saved traces strictly by task ID with stable model order", () => {
    const rows = filterEpisodes();
    expect(rows).toHaveLength(30);
    expect(rows.map((e) => e.task_id)).toEqual(
      rows.map((e) => e.task_id).sort((a, b) => a.localeCompare(b)),
    );
    expect(rows.slice(0, 3).map((e) => e.state)).toEqual(["base", "v2-sft", "specgate-v2"]);
  });
});
