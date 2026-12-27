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
- `git config core.hooksPath .githooks` — run `verify` before every commit.
- `npm run verify` — run route generation, Drizzle migration check, `oxfmt --check`, type-aware
  `oxlint`, TypeScript 7 (`tsc` + `tsrs`) with Effect diagnostics, and Vitest.
- `npm run format` — format with `oxfmt`.
- `./scripts/prove-gates.sh` — prove every architectural, NIH, style, and migration gate fails on
  a known-bad change (`gates not caught: 0`).
- `npx drizzle-kit generate` — generate a SQLite migration after changing `*-table.ts`.
