<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Report architecture
- Import all five source-controlled JSON evidence files through `src/data/evidence.ts`; one shared evidence layer keeps formatting, filtering, and export consistent without network requests.
- Keep the requested eight-section report on `/` with in-page section navigation; this is explicitly one long scrolling research report, not separate marketing pages.
- Split research sections, trace inspection, and reusable report primitives under `src/components/report`; this keeps the evidence browser independent of the editorial shell.
- Treat missing evidence as unavailable rather than synthesizing measurements, traces, receipts, or verified commands; static source integrity is the report’s central contract.
- Keep supplement charts and ablation evidence in `src/components/report/SupplementEvidence.tsx`; logged phase components remain distinct from rounded step totals and ablation runs remain separate from full fine-tune results.
- Public judge commands are derived from the verified smoke command with only path substitutions plus dropping --local-files-only so a cold container can fetch the public adapter from the Hub; the verbatim recorded provenance command keeps the flag. Mechanism timings are computed from supplement phase logs, never typed in.
