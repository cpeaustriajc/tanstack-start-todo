# AGENTS.md

Write domain code only (Not-Invented-Here). Use the installed stack (`effect`, `drizzle-orm`,
`@tanstack/react-start`, `react-aria-components`, `commander`) and follow existing file shapes
rather than inventing custom parsers, validators, state managers, form helpers, or UI primitives.

- Compose the standalone checks (`npm run check`, `npm run knip`, `npm run test`,
  `npm run migrations:check`) and keep them exiting `0`. Never get a pass by weakening
  `.oxlintrc.json`, `tsconfig.json`, `.oxfmtrc.json`, `knip.json`, or tests.
- After editing any `*-table.ts`, run `npx drizzle-kit generate` and stage/commit the migration.
- Always pass a scratch `TODO_DB` when running the app, API, or CLI; never touch `todos.db`.
- Keep one source of truth per layer: Effect `Schema` for domain types and edge validation,
  `SqlSchema` queries in `*-queries.ts` behind `createServerFn` in `*-functions.ts`, pure
  `Data.TaggedEnum` statecharts in `*-model.ts` driven by one `useReducer` and semantic hooks in
  `*-provider.tsx`, and domain-free React Aria wrappers in `src/components/ui/`.
- Open every file with its main export, with helpers below in call order; name for domain intent
  with one word per concept.
