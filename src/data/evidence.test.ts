import { describe, expect, it } from "vitest";
import { filterEpisodes, ft, opt, verifiedBundle } from "./evidence";

describe("Verified report rules", () => {
  it("preserves all four source datasets in the combined snapshot", () => {
    expect(Object.keys(verifiedBundle)).toEqual([
      "opt_gemma_bundle",
      "ft_gemma_bundle",
      "demo_traces_bundle",
      "partner_receipts_bundle",
    ]);
    expect(verifiedBundle.demo_traces_bundle.episodes).toHaveLength(30);
    expect(verifiedBundle.ft_gemma_bundle.v2_unseen.items).toHaveLength(378);
    expect(verifiedBundle.ft_gemma_bundle.v1_disjoint_stale.items).toHaveLength(54);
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
