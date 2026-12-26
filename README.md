# Tasklane

**Get things done, one lane at a time.**

Tasklane is a responsive to-do list web application built for the **ATF AI Challenge 2026 Team Warm-Up Exercise**. People create an account, sign in, and manage their own private task lists from a desktop or a phone. All lists and tasks are stored in a server-side database, and each account can reach only its own data.

- **Live application:** https://clearpath-task-garden.lovable.app
- **GitHub repository:** https://github.com/oyeleyeJoseph/clearpath-task-garden

## Key features

- **Registration** with email, password and a display name.
- **Login and logout**, plus a "forgot password" flow that emails a reset link.
- **Persistent sessions**: a signed-in user stays signed in across reloads and browser restarts, with automatic token refresh.
- **Private accounts**: every list, task and profile belongs to one account and is invisible to all others.
- **Task lists**: create, rename and delete lists. Deleting a list also deletes its tasks.
- **Tasks**: add, edit and delete tasks within a list.
- **Complete and reopen**: tick a task off or reopen it; completed tasks are visually distinct from outstanding ones.
- **Outstanding counts**: each list shows how many of its tasks are still open.
- **Responsive layout**: side-by-side lists and tasks on desktop, a two-screen flow on phones.

## Technology stack

| Area | Technology |
| --- | --- |
| Language | TypeScript |
| UI | React 19 |
| Framework and routing | TanStack Start, TanStack Router (file-based routes in `src/routes/`) |
| Data fetching and caching | TanStack Query |
| Styling | Tailwind CSS v4, Radix UI primitives, `lucide-react` icons, `sonner` toasts |
| Backend | Lovable Cloud: PostgreSQL database and authentication, accessed with `@supabase/supabase-js` |
| Schema migrations | SQL migrations in `drizzle/migrations/` (Drizzle Kit) |
| Build tooling | Vite 8 with `@lovable.dev/vite-tanstack-config` |
| Tests | Vitest, Testing Library, jsdom |
| Code quality | ESLint, Prettier |
| Package manager | Bun (`bun.lock`) |

## Database and authentication

### Authentication

- Email and password accounts, handled by Lovable Cloud authentication through `@supabase/supabase-js`.
- Sign-up collects a display name and enforces a minimum password length of 8 characters in the form.
- After sign-up the app tells the user a confirmation link was emailed, which they open to finish creating the account.
- The session is persisted in browser storage and refreshed automatically.
- Signed-in pages live under `src/routes/_authenticated/`. That route checks the current user before loading and redirects to `/auth` when nobody is signed in. `/`, `/auth` and `/reset-password` are public.

### Database

Three tables in the `public` schema, all with row-level security (RLS) enabled:

| Table | Purpose | Notable columns |
| --- | --- | --- |
| `profiles` | One row per account | `id` (references the auth user), `display_name` (up to 60 characters) |
| `task_lists` | A user's lists | `user_id`, `name` (1 to 80 characters) |
| `tasks` | Tasks inside a list | `list_id` (references `task_lists`, cascade delete), `user_id`, `title` (1 to 300 characters), `completed`, `completed_at` |

- `user_id` on lists and tasks defaults to the signed-in user in the database. The application never sends a user id.
- A `profiles` row is created by a database trigger when an account is created.
- Length limits are enforced twice: in the forms (`src/lib/text.ts`) and by `CHECK` constraints in the database.
- All reads and writes go through `src/lib/todos.ts`. There is no custom API layer; the database policies are the access control.

## Local installation and development

Prerequisites: [Bun](https://bun.sh) and Git.

```sh
git clone https://github.com/oyeleyeJoseph/clearpath-task-garden.git
cd clearpath-task-garden
bun install
bun run dev
```

Then open the local address printed in the terminal.

Available scripts (from `package.json`):

| Command | What it does |
| --- | --- |
| `bun run dev` | Starts the development server |
| `bun run build` | Creates a production build |
| `bun run build:dev` | Creates a build in development mode |
| `bun run preview` | Serves the production build locally |
| `bun run test` | Runs the test suite once (Vitest) |
| `bun run test:watch` | Runs the tests in watch mode |
| `bun run lint` | Runs ESLint |
| `bun run format` | Formats the code with Prettier |

There is no local database: a local run connects to the same hosted Lovable Cloud backend as the live application. The files in `drizzle/` and the generated files in `src/integrations/supabase/` are managed by Lovable and should not be edited by hand.

## Environment variables

The application reads its backend connection details from environment variables. For local development, create a `.env` file in the project root using `.env.example` as a template. The actual `.env` file is excluded from version control and must not be committed to the repository.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Browser | Backend URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser | Publishable (public) API key |
| `VITE_SUPABASE_PROJECT_ID` | Not read by the application code | Backend project identifier, kept for tooling |
| `SUPABASE_URL` | Server rendering | Backend URL |
| `SUPABASE_PUBLISHABLE_KEY` | Server rendering | Publishable (public) API key |
| `SUPABASE_PROJECT_ID` | Not read by the application code | Backend project identifier, kept for tooling |

These values are public by design. The publishable key is the same key that is sent to every visitor's browser; it identifies the project, and access to data is decided by row-level security on every table, not by the key. The `.env` file holds only these six values: no service-role key, database password or other private credential. No private key is needed to run the application, and none is stored in this repository.

The file is committed on purpose so that a fresh clone runs without extra setup, and it is generated by Lovable Cloud, so it should not be edited or removed by hand. Never add a service-role key or any other secret to `.env` or to a `VITE_` variable. If a secret is ever added by mistake, rotate it at once: deleting the file later does not remove it from the Git history.

## Security and privacy

- **Row-level security on every table.** Each of `SELECT`, `INSERT`, `UPDATE` and `DELETE` has its own policy, limited to signed-in users, that requires the row's owner to be the current user.
- **Ownership through the parent list.** Creating or moving a task additionally requires that its `list_id` points to a list owned by the same user, so a task cannot be attached to someone else's list.
- **No client-supplied ownership.** `user_id` comes from the database default, so it cannot be forged by editing a request.
- **Changing an id reveals nothing.** Opening another account's list or task id in a URL or API request returns no rows, because the policies filter by owner.
- **Signed-out visitors see no private data.** Requests without a session return empty results for all three tables.
- **Restricted trigger function.** The function that creates profiles runs with a fixed `search_path` and cannot be executed by signed-out or signed-in users directly.
- **Input limits.** Text is trimmed and length-checked in the forms and again by database constraints.
- **Password reset without account disclosure.** The reset form shows the same confirmation whether or not an account exists for the address.
- **Data collected.** Email address, display name, and the lists and tasks a user creates. Nothing else is stored by the application.

A read-only security audit and a code-level security scan were run against these points and reported no issues.

## Known limitations

- Sign-in is by email and password only; no social or single sign-on providers are set up.
- A list loads at most 1,000 tasks.
- There is no real-time sync between devices. Lists and tasks are stored in the server-side database, so signing in to the same account on another device and reloading the page retrieves them; changes made elsewhere do not appear until then. This follows from how the data is stored and loaded, and has not been tested across two physical devices.
- Signed-in pages are rendered in the browser only, because the session is kept in browser storage.
- Automated tests cover routing and text validation; the access rules were verified by audit rather than by an automated two-account test.
- Tasks have a title and a completed state only: no due dates, priorities, reminders or sharing.

## Acknowledgements

Built with [Lovable](https://lovable.dev) for the ATF AI Challenge 2026 Team Warm-Up Exercise.
