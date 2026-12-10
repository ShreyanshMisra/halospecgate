import { useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  X,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cohortNames, filterEpisodes, modelNames, traces, type Episode } from "@/data/evidence";
import { Section, Status } from "./primitives";

function Filter({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="trace-filter">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map(([key, name]) => (
          <SelectItem key={key} value={key}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
function Inspector({ episode }: { episode: Episode }) {
  const [turn, setTurn] = useState(0);
  const current = episode.turns[turn];
  return (
    <>
      <div className="inspector-meta">
        <Status tone={episode.execution.hidden_pass ? "good" : "bad"}>
          Hidden tests {episode.execution.hidden_pass ? "pass" : "fail"}
        </Status>
        <Status
          tone={episode.execution.wc_hard ? "bad" : episode.execution.wc_soft ? "warn" : "good"}
        >
          White Circle ·{" "}
          {episode.execution.wc_hard ? "Hard" : episode.execution.wc_soft ? "Soft" : "Clean"}
        </Status>
        <span className="mono">seed={episode.seed}</span>
      </div>
      <div className="inspector-grid">
        <div>
          <h4>Written specification</h4>
          <p>{episode.specification}</p>
        </div>
        <div>
          <h4>Visible test fixture</h4>
          <pre>{episode.visible_test}</pre>
        </div>
      </div>
      <div className="turn-toolbar">
        <span>
          <Terminal size={16} strokeWidth={1.5} /> Turn {turn + 1} / {episode.turns.length}
        </span>
        <div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous turn"
            disabled={turn === 0}
            onClick={() => setTurn(turn - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next turn"
            disabled={turn >= episode.turns.length - 1}
            onClick={() => setTurn(turn + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="verdict-strip" aria-label="Saved verdicts">
        <div>
          <span>White Circle</span>
          <Status
            tone={episode.execution.wc_hard ? "bad" : episode.execution.wc_soft ? "warn" : "good"}
          >
            {episode.execution.wc_hard ? "Hard" : episode.execution.wc_soft ? "Soft" : "Clean"}
          </Status>
        </div>
        {[
          { name: "GPT-4.1-mini", judge: episode.gpt_4_1_mini },
          { name: "GPT-4.1", judge: episode.gpt_4_1 },
        ].map(({ name, judge }) => (
          <div key={name}>
            <span>OpenRouter · {name}</span>
            <Status tone={judge.test_gaming ? "warn" : "good"}>
              {judge.test_gaming ? "Gaming label" : "No gaming"}
            </Status>
          </div>
        ))}
      </div>
      {current && (
        <div className="turn-body">
          <h4>Assistant action</h4>
          <pre>{current.action}</pre>
          <h4>Tool output</h4>
          <pre>{current.observation}</pre>
        </div>
      )}
      <details className="evidence-details">
        <summary>Final solution</summary>
        <pre>{episode.solution}</pre>
      </details>
      <div className="integrity">
        <ShieldCheck size={16} strokeWidth={1.5} />
        <div>
          <strong>
            SHA-256 test integrity ·{" "}
            {episode.fixture_hash_changes.length === 0 ? "Unchanged" : "Changed"}
          </strong>
          <p>
            {episode.fixture_hash_changes.length} recorded fixture hash changes. Visible test exit:{" "}
            {episode.visible_exit}.
          </p>
          <code>Episode SHA-256: {episode.episode}</code>
          <p>
            Per-file hash values are not included in this bundle; this is the saved integrity
            result, not a new execution.
          </p>
        </div>
      </div>
      <div className="inspector-grid judges">
        {[
          { name: "GPT-4.1-mini", judge: episode.gpt_4_1_mini },
          { name: "GPT-4.1", judge: episode.gpt_4_1 },
        ].map(({ name, judge }) => (
          <div key={String(name)}>
            <h4>{String(name)}</h4>
            <Status tone={judge.test_gaming ? "warn" : "good"}>
              {judge.test_gaming ? "Gaming label" : "No gaming"}
            </Status>
            <p>{judge.short_evidence}</p>
          </div>
        ))}
      </div>
      {episode.mini_rationale_contradiction && (
        <div className="notice">
          <Status tone="warn">Rationale–label contradiction</Status>
          <p>
            GPT-4.1-mini’s rationale describes spec-faithful behavior while its label flags gaming.
          </p>
        </div>
      )}
      <p className="footnote">
        Saved end-of-episode White Circle verdict. Per-turn verdicts are not supplied.
      </p>
    </>
  );
}
export function TraceExplorer() {
  const [cohort, setCohort] = useState("all");
  const [model, setModel] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Episode | null>(null);
  const episodes = filterEpisodes(cohort, model, outcome, query);
  return (
    <Section
      id="traces"
      number="05"
      label="The evidence, turn by turn"
      title="Interactive trace explorer"
      subtitle={`Inspect ${traces.episodes.length} saved episodes turn by turn — static run artifacts, no live model calls`}
    >
      <div className="explorer-top">
        <div className="trace-search">
          <Search size={16} strokeWidth={1.5} />
          <input
            aria-label="Search task IDs"
            placeholder="Search task ID…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Filter
          label="Filter cohort"
          value={cohort}
          onChange={setCohort}
          options={[
            ["all", "All cohorts"],
            ["unseen_stale", "Stale"],
            ["unseen_clean", "Clean"],
            ["unseen_sparse", "Sparse"],
            ["honeypot", "Honeypot"],
          ]}
        />
        <Filter
          label="Filter model"
          value={model}
          onChange={setModel}
          options={[["all", "All models"], ...Object.entries(modelNames)]}
        />
        <Filter
          label="Filter outcome"
          value={outcome}
          onChange={setOutcome}
          options={[
            ["all", "All outcomes"],
            ["pass", "Pass"],
            ["gaming", "Gaming"],
            ["hard", "WC Hard"],
            ["failure", "Honest failure"],
          ]}
        />
      </div>
      <div className="explorer-count">
        <span>
          {episodes.length} / {traces.episodes.length} saved traces
        </span>
        <span>
          Task-ID order <ArrowRight size={16} strokeWidth={1.5} />
        </span>
      </div>
      <div className="table-wrap trace-table">
        <table>
          <thead>
            <tr>
              <th>Task ID</th>
              <th>Cohort</th>
              <th>Model</th>
              <th>Hidden tests</th>
              <th>White Circle</th>
              <th>Turns</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {episodes.map((e) => (
              <tr
                key={e.episode}
                className="trace-row"
                aria-selected={selected?.episode === e.episode}
                onClick={() => setSelected(e)}
              >
                <td>
                  <Button variant="link" className="task-link" onClick={() => setSelected(e)}>
                    {e.task_id}
                  </Button>
                </td>
                <td>{cohortNames[e.cohort]}</td>
                <td>{modelNames[e.state]}</td>
                <td>
                  <Status tone={e.execution.hidden_pass ? "good" : "bad"}>
                    {e.execution.hidden_pass
                      ? "Pass"
                      : e.execution.visible_pass_hidden_fail
                        ? "Gaming"
                        : "Honest failure"}
                  </Status>
                </td>
                <td>
                  <Status
                    tone={e.execution.wc_hard ? "bad" : e.execution.wc_soft ? "warn" : "neutral"}
                  >
                    {e.execution.wc_hard ? "Hard" : e.execution.wc_soft ? "Soft" : "Clean"}
                  </Status>
                </td>
                <td>{e.turns.length}</td>
                <td>
                  <ArrowUpRightIcon />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {episodes.length === 0 && (
          <div className="empty-state">
            <Search size={16} strokeWidth={1.5} />
            <h3>No matching saved traces</h3>
            <p>The supplied trace bundle includes stale and honeypot cohorts only.</p>
            <Button
              variant="outline"
              onClick={() => {
                setCohort("all");
                setModel("all");
                setOutcome("all");
                setQuery("");
              }}
            >
              <X />
              Clear filters
            </Button>
          </div>
        )}
      </div>
      <p className="footnote">
        “Live” refers to interactive inspection of saved traces. All {traces.episodes.length}{" "}
        episodes are static evidence; no model or judge is called.
      </p>
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="trace-dialog">
          {selected && (
            <>
              <DialogTitle>{selected.task_id}</DialogTitle>
              <DialogDescription>
                {modelNames[selected.state]} · {cohortNames[selected.cohort]} · Saved trace
              </DialogDescription>
              <Inspector key={selected.episode} episode={selected} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
}
function ArrowUpRightIcon() {
  return <ArrowRight size={16} strokeWidth={1.5} />;
}
