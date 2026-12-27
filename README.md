# todo

A todo list with three entrypoints backed by one SQLite file:

| Entry    | Usage                                                                     |
| -------- | ------------------------------------------------------------------------- |
| Web page | `npm run dev`, then <http://localhost:3000>                               |
| JSON API | `GET /api/todos`, `POST /api/todos` (`{"title": "..."}`) -> `201` / `400` |
| CLI      | `node src/cli.ts add <title>`, `list`, `done <id>`                        |

Set `TODO_DB` to choose the SQLite file (default `todos.db`). Migrations in
`src/server/db/migrations` apply automatically when the server or CLI starts.

## Commands

- `npm ci` — install dependencies (Node `>=26`).
- `git config core.hooksPath .githooks` — run routes, migrations, check, knip, and tests on every commit.
- `npm run check` — format check (`oxfmt --check`), type-aware lint (`oxlint`), and TypeScript 7 (`tsc` + `tsrs`) with Effect diagnostics.
- `npm run format` / `npm run format:check` — format or check with `oxfmt`.
- `npm run lint` — run type-aware `oxlint`.
- `npm run typecheck` — run `effect-tsgo tsc` and `effect-tsgo tsrs`.
- `npm run knip` — check for unused files, exports, and dependencies.
- `npm run test` — run Vitest unit and integration tests.
- `npm run routes` — regenerate TanStack Router route tree (`tsr generate`).
- `npm run migrations:check` — verify Drizzle migrations match `*-table.ts` and pass `drizzle-kit check`.
- `npx drizzle-kit generate` — generate a SQLite migration after changing `*-table.ts`.
- `./scripts/prove-gates.sh` — prove every architectural, NIH, style, dead-code, and migration gate fails on a known-bad change (`gates not caught: 0`).
