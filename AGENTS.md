# AGENTS.md

Write domain code only. Use the installed stack (`effect`, `drizzle-orm`, `@tanstack/react-start`,
`react-aria-components`, `commander`) rather than inventing custom parsers, validators, state
managers, form helpers, or UI frameworks.

## Commands and verification

- Check everything: `npm run verify` (must exit 0; never edit `.oxlintrc.json`, `tsconfig.json`,
  or `.oxfmtrc.json` to silence a failure).
- After changing a `*-table.ts`: run `npx drizzle-kit generate` and stage/commit the migration.
- Always pass a scratch `TODO_DB` when driving the app, API, or CLI; never touch `todos.db`.
- After a UI or server change, prove behavior end-to-end (browser page, JSON API, CLI), including
  the failure path: reject `/_serverFn/` calls in the browser, verify the error alert and
  preserved draft, restore requests, and verify Retry succeeds.

## Framework usage (what gates cannot check)

- **Domain (`src/domain/`)**: Effect `Schema` is the single source of truth for types and codecs.
  Validate untrusted input once through the shared schema at every edge (API, CLI, server
  functions) rather than splitting parsing across entrypoints. Model IDs, calendar dates, and
  statuses with dedicated/branded schemas (`Schema.brand`, `OptionFromNullOr`), never bare
  primitives; distinguish calendar dates (`YYYY-MM-DD`) from UTC timestamps (`DateTime.Utc`).
- **Database and server (`src/server/`)**: Declare tables in `*-table.ts` (keep
  `todo-table.test-d.ts` aligned with `Todo.Encoded`). Write queries in `*-queries.ts` using
  `SqlSchema` (`findAll`, `findOne`, `void`) + `createSelectSchema` piped into the domain schema.
  Expose server endpoints only via `createServerFn` with `.validator(Schema.toStandardSchemaV1(...))`
  in `*-functions.ts`.
- **Client state (`src/features/*/*-model.ts`, `*-provider.tsx`)**: Server data flows from the
  route loader (`useLoaderData`); never copy it into client state. Keep each feature's statechart
  pure in `*-model.ts`: types, then the exhaustive `Match.valueTags` transition table in user-flow
  order, then helpers (`stay` keeps state, `to` transitions with an optional command). Run commands
  in `*-provider.tsx`, log `Schema.TaggedError` causes via `Effect.logError`, and expose semantic
  hooks (`useAdding`, `useCompletion`) so views hold no dispatch plumbing.
- **UI primitives (`src/components/ui/`)**: Extend existing React Aria wrappers (using React Aria
  `<Label>`, `<TextField>`, `<Input>`, `<Button>`) with domain-free, layout-free props rather than
  creating single-caller wrappers or leaking page-specific flex classes into primitives.

## Judgment calls

- Open every file with its main export; place helpers below in call order.
- Name for domain intent (`refreshTodos`, not `invalidateLoader`); one word per concept across
  schema, table, API, UI, and CLI; booleans start with `is`, `has`, or `can`.
- One job per function; extract a helper only when its name says more than its body. Duplication
  beats a wrong abstraction.
- Keep Vitest tests (`src/**/*.test.ts`) covering new domain edge cases, statechart transitions
  (including failure/retry draft preservation), queries, and CLI commands.
