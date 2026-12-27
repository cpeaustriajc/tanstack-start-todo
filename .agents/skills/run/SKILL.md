---
name: run
description: Run the web dev server, JSON API, or CLI locally against an isolated scratch SQLite database without touching todos.db or leaving background servers behind.
---

# Run the app locally

Always set `TODO_DB` to a temporary scratch path (for example `/tmp/todo-run.db`) so local runs
never mutate `todos.db`. Migrations in `src/server/db/migrations` apply automatically on startup.

## Entrypoints

- **Web page and JSON API**:
  ```sh
  TODO_DB=/tmp/todo-run.db npm run dev
  ```
  Serves the page at `http://localhost:3000` and the JSON API at `http://localhost:3000/api/todos`.
  Pass `-- --port <port>` if port `3000` is busy.
- **CLI**:
  ```sh
  TODO_DB=/tmp/todo-run.db node src/cli.ts add "buy milk"
  TODO_DB=/tmp/todo-run.db node src/cli.ts list
  TODO_DB=/tmp/todo-run.db node src/cli.ts done 1
  ```
- **Production build**:
  ```sh
  npm run build
  ```

## Cleanup

Stop any dev server process you started and remove scratch database files (`rm -f /tmp/todo-run.db*`)
before finishing.
