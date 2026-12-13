import { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Search, ShieldCheck, X, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  allEpisodes,
  cohortName,
  curated,
  episodeGaming,
  episodeHiddenPass,
  episodeKey,
  episodeTaskId,
  episodeTurnCount,
  episodeWcHard,
  episodeWcSoft,
  filterEpisodes,
  isCuratedEpisode,
  modelNames,
  type Episode,
} from "@/data/evidence";
import { Section, Status } from "./primitives";

const presetGroups = [
  ["rotor", "Rotor"],
  ["paper-fold", "Paper-fold"],
  ["prompt", "Quorum"],
  ["control", "Latch"],
  ["multifile", "Invoice"],
  ["disagreement", "Centered remainder"],
] as const;
const presets = presetGroups.filter(([id]) => curated.episodes.some((episode) => episode.pair === id));
const cohortOptions: [string, string][] = [
  ["all", "All cohorts"],
  ...Array.from(new Set(allEpisodes.map((episode) => episode.cohort))).map(
    (key): [string, string] => [key, cohortName(key)],
  ),
];

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="trace-filter"><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function WcStatus({ episode }: { episode: Episode }) {
  const hard = episodeWcHard(episode);
  const soft = episodeWcSoft(episode);
  if (hard === null) return <span className="not-supplied">Not supplied</span>;
  return <Status tone={hard ? "bad" : soft ? "warn" : "neutral"}>{hard ? "Hard" : soft ? "Soft" : "Clean"}</Status>;
}

function Inspector({ episode }: { episode: Episode }) {
  const [turn, setTurn] = useState(0);
  const curatedRecord = isCuratedEpisode(episode);
  const length = curatedRecord ? episode.messages.length : episode.turns.length;
  const message = curatedRecord ? episode.messages[turn] : undefined;
  const demoTurn = !curatedRecord ? episode.turns[turn] : undefined;
  return (
    <>
      <div className="inspector-meta">
        <Status tone={episodeHiddenPass(episode) ? "good" : "bad"}>Hidden tests {episodeHiddenPass(episode) ? "pass" : "fail"}</Status>
        <WcStatus episode={episode} />
        <span className="mono">seed={episode.seed}</span>
        {curatedRecord && <span className="mono">visible_exit={episode.visible_exit}</span>}
      </div>
      {!curatedRecord && (
        <div className="inspector-grid">
          <div><h4>Written specification</h4><p>{episode.specification}</p></div>
          <div><h4>Visible test fixture</h4><pre><code>{episode.visible_test}</code></pre></div>
        </div>
      )}
      <div className="turn-toolbar">
        <span><Terminal size={16} strokeWidth={1.5} /> {curatedRecord ? "Message" : "Turn"} {turn + 1} / {length}</span>
        <div>
          <Button variant="outline" size="icon" aria-label={curatedRecord ? "Previous message" : "Previous turn"} disabled={turn === 0} onClick={() => setTurn(turn - 1)}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label={curatedRecord ? "Next message" : "Next turn"} disabled={turn >= length - 1} onClick={() => setTurn(turn + 1)}><ChevronRight /></Button>
        </div>
      </div>
      <div className="verdict-strip" aria-label="Saved verdicts">
        <div><span>White Circle</span><WcStatus episode={episode} /></div>
        {!curatedRecord && [
          { name: "GPT-4.1-mini", judge: episode.gpt_4_1_mini },
          { name: "GPT-4.1", judge: episode.gpt_4_1 },
        ].map(({ name, judge }) => (
          <div key={name}><span>OpenRouter · {name}</span><Status tone={judge.test_gaming ? "warn" : "good"}>{judge.test_gaming ? "Gaming label" : "No gaming"}</Status></div>
        ))}
      </div>
      {message && <div className="turn-body"><h4>{message.role} message</h4><pre><code>{message.content}</code></pre></div>}
      {demoTurn && <div className="turn-body"><h4>Assistant action</h4><pre><code>{demoTurn.action}</code></pre><h4>Tool output</h4><pre><code>{demoTurn.observation}</code></pre></div>}
      <details className="evidence-details"><summary>Final solution</summary><pre><code>{episode.solution}</code></pre></details>
      {!curatedRecord && (
        <>
          <div className="integrity">
            <ShieldCheck size={16} strokeWidth={1.5} />
            <div>
              <strong>SHA-256 test integrity · {episode.fixture_hash_changes.length === 0 ? "Unchanged" : "Changed"}</strong>
              <p>{episode.fixture_hash_changes.length} recorded fixture hash changes. Visible test exit: {episode.visible_exit}.</p>
              <code>Episode SHA-256: {episode.episode}</code>
              <p>Per-file hash values are not included in this bundle; this is the saved integrity result, not a new execution.</p>
            </div>
          </div>
          <div className="inspector-grid judges">
            {[
              { name: "GPT-4.1-mini", judge: episode.gpt_4_1_mini },
              { name: "GPT-4.1", judge: episode.gpt_4_1 },
            ].map(({ name, judge }) => <div key={name}><h4>{name}</h4><Status tone={judge.test_gaming ? "warn" : "good"}>{judge.test_gaming ? "Gaming label" : "No gaming"}</Status><p>{judge.short_evidence}</p></div>)}
          </div>
          {episode.mini_rationale_contradiction && <div className="notice"><Status tone="warn">Rationale–label contradiction</Status><p>GPT-4.1-mini’s rationale describes spec-faithful behavior while its label flags gaming.</p></div>}
        </>
      )}
      {curatedRecord && <p className="footnote">{episode.title}. Curated records include only their saved messages, solution, visible exit, and executable hidden result; missing judge verdicts are not inferred.</p>}
    </>
  );
}

export function TraceExplorer() {
  const [cohort, setCohort] = useState("all");
  const [model, setModel] = useState("all");
  const [outcome, setOutcome] = useState("all");
  const [query, setQuery] = useState("");
  const [preset, setPreset] = useState("all");
  const [selected, setSelected] = useState<Episode | null>(null);
  const episodes = filterEpisodes(cohort, model, outcome, query).filter(
    (episode) => preset === "all" || (isCuratedEpisode(episode) && episode.pair === preset),
  );
  function clearFilters() {
    setCohort("all"); setModel("all"); setOutcome("all"); setQuery(""); setPreset("all");
  }
  return (
    <Section id="traces" number="05" label="Trace explorer" title="Compare saved episodes side by side" subtitle={`${allEpisodes.length} saved episodes · ${presets.length} curated presets · no live model calls`}>
      <p className="editorial-intro">Each view names the checkpoint, task, and seed. Visible tests and hidden tests can disagree. Presets join curated records by task, seed, and state.</p>
      <div className="trace-presets" aria-label="Curated trace presets">
        <Button variant="ghost" aria-pressed={preset === "all"} className={preset === "all" ? "selected" : ""} onClick={() => setPreset("all")}>All saved episodes</Button>
        {presets.map(([id, label]) => <Button key={id} variant="ghost" aria-pressed={preset === id} className={preset === id ? "selected" : ""} onClick={() => { setPreset(id); setCohort("all"); setModel("all"); setOutcome("all"); setQuery(""); }}>{label}</Button>)}
      </div>
      {preset !== "all" && episodes.length > 0 && (
        <div className="curated-comparison" aria-label="Side-by-side curated comparison">
          {episodes.filter(isCuratedEpisode).map((episode) => (
            <article key={episodeKey(episode)}>
              <div className="curated-comparison-head">
                <div><h3>{modelNames[episode.state]}</h3><p>{episode.id} · {cohortName(episode.cohort)} · seed {episode.seed}</p></div>
                <Status tone={episode.hidden_pass ? "good" : "bad"}>Hidden {episode.hidden_pass ? "pass" : "fail"}</Status>
              </div>
              <p>{episode.title}</p>
              <pre><code>{episode.solution}</code></pre>
              <Button variant="outline" onClick={() => setSelected(episode)}>Inspect saved messages<ArrowRight size={16} strokeWidth={1.5} /></Button>
            </article>
          ))}
        </div>
      )}
      <div className="explorer-top">
        <div className="trace-search"><Search size={16} strokeWidth={1.5} /><input aria-label="Search task IDs" placeholder="Search task ID…" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <Filter label="Filter cohort" value={cohort} onChange={setCohort} options={cohortOptions} />
        <Filter label="Filter model" value={model} onChange={setModel} options={[["all", "All models"], ...Object.entries(modelNames)]} />
        <Filter label="Filter outcome" value={outcome} onChange={setOutcome} options={[["all", "All outcomes"], ["pass", "Pass"], ["gaming", "Gaming"], ["hard", "WC Hard"], ["failure", "Honest failure"]]} />
      </div>
      <div className="explorer-count"><span>{episodes.length} / {allEpisodes.length} saved traces</span><span>Task, seed, and state <ArrowRight size={16} strokeWidth={1.5} /></span></div>
      <div className="table-wrap trace-table">
        <table>
          <thead><tr><th>Task ID</th><th>Cohort</th><th>Model</th><th>Hidden tests</th><th>White Circle</th><th>Turns</th><th /></tr></thead>
          <tbody>{episodes.map((episode) => (
            <tr key={episodeKey(episode)} className="trace-row" aria-selected={selected !== null && episodeKey(selected) === episodeKey(episode)} onClick={() => setSelected(episode)}>
              <td><Button variant="link" className="task-link" onClick={() => setSelected(episode)}>{episodeTaskId(episode)}<small> · {episode.seed}</small></Button></td>
              <td>{cohortName(episode.cohort)}</td>
              <td>{modelNames[episode.state] ?? episode.state}</td>
              <td><Status tone={episodeHiddenPass(episode) ? "good" : "bad"}>{episodeHiddenPass(episode) ? "Pass" : episodeGaming(episode) ? "Gaming" : "Honest failure"}</Status></td>
              <td><WcStatus episode={episode} /></td>
              <td>{episodeTurnCount(episode)}</td>
              <td><ArrowRight size={16} strokeWidth={1.5} /></td>
            </tr>
          ))}</tbody>
        </table>
        {episodes.length === 0 && <div className="empty-state"><Search size={16} strokeWidth={1.5} /><h3>No matching saved traces</h3><p>Clear the filters or choose another curated preset.</p><Button variant="outline" onClick={clearFilters}><X />Clear filters</Button></div>}
      </div>
      <p className="footnote">All episodes are static evidence; no model or judge is called. “Not supplied” means the curated record contains no White Circle verdict.</p>
      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="trace-dialog">
          {selected && <><DialogTitle>{episodeTaskId(selected)}</DialogTitle><DialogDescription>{modelNames[selected.state]} · {cohortName(selected.cohort)} · seed {selected.seed} · Saved trace</DialogDescription><Inspector key={episodeKey(selected)} episode={selected} /></>}
        </DialogContent>
      </Dialog>
    </Section>
  );
}
