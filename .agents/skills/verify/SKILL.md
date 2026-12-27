---
name: verify
description: Verify changes end-to-end in this template — composable static checks, knip, unit/integration tests, Drizzle migrations, gate mutation probes, and live browser, JSON API, and CLI checks including the server failure and retry path.
---

# Verify changes end-to-end

Never get a pass by weakening `.oxlintrc.json`, `tsconfig.json`, `.oxfmtrc.json`, `knip.json`, or
existing tests.

## 1. Automated checks

1. If you changed any `*-table.ts`, generate and stage the Drizzle migration first:
   ```sh
   npx drizzle-kit generate && git add -A
   ```
2. Compose the standalone checks (or run `.githooks/pre-commit` directly):
   ```sh
   npm run routes && npm run migrations:check && npm run check && npm run knip && npm run test
   ```
   - `npm run check` runs `format:check`, `lint`, and `typecheck`.
   - `npm run knip` catches unused files, exports, and dependencies.
   - `npm run test` runs the Vitest suite.
3. If you changed `.oxlintrc.json`, `tsconfig.json`, `knip.json`, or a `*-table.ts`, ensure
   migrations and tables are clean and run:
   ```sh
   ./scripts/prove-gates.sh
   ```
   Expect `gates not caught: 0`.

## 2. Live behavior proof (always use a scratch `TODO_DB`)

Static checks and unit tests prove structure, types, and isolated behavior, not the full live UX.
Drive all three entrypoints against a temporary SQLite file (`TODO_DB=/tmp/verify-$$.db`) and
delete it afterward:

- **CLI**: test happy paths and invalid-input edge rejections (`add`, `list`, `done`, and any new
  subcommands/flags). Confirm invalid input exits non-zero with a Schema validation message.
- **JSON API**: test `GET` and `POST` `/api/todos` (and any new endpoints) with valid payloads
  (`200`/`201`) and invalid payloads (`400` JSON error).
- **Web page (real browser)**:
  1. Test valid flows and confirm state persists across a full page reload.
  2. Test the failure path: intercept `/_serverFn/` requests so they reject, trigger the mutation,
     verify the visible `role="alert"` error and that user draft state is preserved, restore
     requests, click **Retry**, and verify recovery succeeds.
- Stop any dev server started during verification before finishing.
