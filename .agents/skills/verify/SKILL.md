---
name: verify
description: Verify changes at the rigor level matching the change's risk — from Level 1 static analysis up through Level 2 unit/contract checks, Level 3 empirical E2E, and Level 4 chaos, adversarial, invariant, and gate-mutation verification.
---

# Leveled Verification

Match verification depth to the blast radius of the change. Each level includes all lower levels.
Never get a pass by weakening `.oxlintrc.json`, `tsconfig.json`, `.oxfmtrc.json`, `knip.json`, or
existing tests.

| Level                                | When to use                                                                         | Commands / Proofs                                                                         |
| ------------------------------------ | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **L1: Static**                       | Formatting, copy/CSS tweaks, docs, dead-code cleanup, type-only refactors           | `npm run check && npm run knip`                                                           |
| **L2: Contract & Unit**              | Domain schemas, statecharts, queries/tables, CLI/API validation (pre-commit bar)    | L1 + `npm run routes && npm run migrations:check && npm run test`                         |
| **L3: Empirical E2E**                | New features, routes, forms, SSR/serialization, cross-layer behavior                | L2 + `npm run build` + live CLI, HTTP API, and real browser check on scratch `TODO_DB`    |
| **L4: Chaos, Invariants & Mutation** | Error recovery, migrations/data integrity, concurrency, or changes to gates/configs | L3 + fault injection, adversarial/TZ stress, invariant checks, `./scripts/prove-gates.sh` |

## Level 1 — Static analysis

```sh
npm run check && npm run knip
```

Checks `oxfmt --check`, type-aware `oxlint` (including layer/NIH boundaries), `effect-tsgo tsc` +
`tsrs`, and `knip` (unused files, exports, dependencies).

## Level 2 — Contract, migration, and unit tests

If any `*-table.ts` changed, generate and stage the migration first (`npx drizzle-kit generate &&
git add -A`), then run:

```sh
npm run routes && npm run migrations:check && npm run check && npm run knip && npm run test
```

## Level 3 — Empirical end-to-end (scratch `TODO_DB`)

Run `npm run build` to prove the production bundle builds cleanly, then drive all three entrypoints
against an isolated temporary SQLite file (`TODO_DB=/tmp/verify-$$.db`) and delete it afterward:

- **CLI**: valid paths and invalid-input edge rejections (confirm non-zero exit with Schema error).
- **JSON API**: `GET` and `POST` `/api/todos` valid (`200`/`201`) and invalid (`400`) payloads.
- **Web page (real browser)**: exercise the changed UI flow and confirm state persists across a
  full page reload. Stop any dev server before finishing.

## Level 4 — Chaos, invariants, and mutation proof

Required when changing statecharts, failure recovery, migrations, persistence invariants, or any
gate/config file (`.oxlintrc.json`, `tsconfig.json`, `knip.json`, `*-table.ts`):

- **Chaos / fault injection**: intercept `/_serverFn/` in the browser so requests fail (500 /
  network abort), trigger the action, assert the `role="alert"` error and that user draft state is
  intact, restore requests, click **Retry**, and assert clean recovery. Test concurrent/external
  updates (e.g. mutate via `POST /api/todos` while a form draft is open) and rapid double-triggers
  for idempotency.
- **Adversarial & invariant checks**: probe boundary and malformed inputs (empty strings, invalid
  calendar dates, out-of-range IDs, non-UTC `TZ=Pacific/Kiritimati` and `TZ=America/Los_Angeles`),
  and verify statechart exhaustiveness across every `(State, Event)` pair and repeated-action
  idempotency.
- **Mutation proof**:
  - Run `./scripts/prove-gates.sh` (expect `gates not caught: 0`).
  - For any new contract, schema invariant, or gate, deliberately inject a known-bad mutation once
    and confirm the test or gate rejects it before reverting the mutation.
