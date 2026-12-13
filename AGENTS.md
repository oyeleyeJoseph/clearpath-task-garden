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

## Project rules

- Lists, tasks and profiles are read and written from the browser with the Lovable Cloud client in `src/lib/todos.ts`; row-level security is the access control, and `user_id` comes from the database default, never from client input. Why: one enforcement point, no duplicated server checks.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate); `/`, `/auth` and `/reset-password` stay public. Why: the session lives in browser storage.
- The open list is the `list` search param on `/lists`. Why: shareable, back-button friendly, and it drives the phone's two-screen layout.
- Text limits and cleaning live in `src/lib/text.ts` and mirror the database CHECK constraints. Why: keep form limits and stored limits in step.
- `src/routes/__root.tsx` holds the only `onAuthStateChange` listener. Why: extra listeners thrash the cache on token refresh.
