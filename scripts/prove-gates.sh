#!/bin/sh
set -u
cd "$(dirname "$0")/.."

MIGRATIONS=src/server/db/migrations
TABLE=src/server/todo/todo-table.ts

if [ -n "$(git status --porcelain -- "$MIGRATIONS" "$TABLE")" ]; then
  echo "Commit or stash changes in $MIGRATIONS and $TABLE first."
  exit 2
fi

failures=0

expect_fail() {
  name=$1
  marker=$2
  shift 2
  output=$("$@" 2>&1)
  status=$?
  if [ "$status" -ne 0 ] && printf '%s\n' "$output" | grep -qF -- "$marker"; then
    echo "FAILS AS IT MUST $name"
  else
    echo "NOT CAUGHT       $name"
    failures=$((failures + 1))
  fi
  printf '%s\n' "$output" | grep -F -- "$marker" | awk '!seen[$0]++' | sed 's/^/    /'
}

lint() {
  npx effect-tsgo oxlint --type-aware "$1"
}

probe() {
  name=$1
  marker=$2
  file=$3
  content=$4
  printf '%s\n' "$content" > "$file"
  expect_fail "$name" "$marker" lint "$file"
  rm -f "$file"
}

probe "1 hooks outside a provider" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { useEffect, useReducer, useState } from "react";
export { useEffect, useReducer, useState };'

probe "2 Match.orElse" "no-restricted-properties" src/domain/probe.ts \
  'import { Match } from "effect";
const fallback = Match.orElse;
export { fallback };'

probe "3 model imports react, the server, Todo" "no-restricted-imports" src/features/todo/probe-model.ts \
  'import type { ReactNode } from "react";
import type { Todo, TodoList } from "#/domain/todo.ts";
import type { addTodo } from "#/server/todo/todo-functions.ts";
export type { ReactNode, Todo, TodoList, addTodo };'

probe "4 feature view imports the server" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { listTodos } from "#/server/todo/todo-functions.ts";
export { listTodos };'

probe "5 server and domain import features or react" "no-restricted-imports" src/server/todo/probe.ts \
  'import { TodoEvent } from "#/features/todo/todo-model.ts";
import { createElement } from "react";
export { TodoEvent, createElement };'

probe "5 server and domain import features or react" "no-restricted-imports" src/domain/probe.ts \
  'import { TodoEvent } from "#/features/todo/todo-model.ts";
export { TodoEvent };'

probe "6 database driver outside src/server/db" "no-restricted-imports" src/server/todo/probe.ts \
  'import { make } from "drizzle-orm/effect-sqlite-node";
import { SqliteClient } from "@effect/sql-sqlite-node";
import Database from "better-sqlite3";
export { Database, SqliteClient, make };'

probe "7 sqlite-core outside a table file" "no-restricted-imports" src/server/todo/probe.ts \
  'import { sqliteTable } from "drizzle-orm/sqlite-core";
export { sqliteTable };'

probe "8 drizzle-orm in a feature view" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { eq } from "drizzle-orm";
export { eq };'

probe "8 drizzle-orm in a route view" "no-restricted-imports" src/routes/probe.tsx \
  'import { eq } from "drizzle-orm";
export { eq };'

probe "10 max-depth > 2" "max-depth" src/domain/probe.ts \
  'export const deep = (flag: boolean) => {
  if (flag) {
    if (flag) {
      if (flag) {
        return 1;
      }
    }
  }
  return 0;
};'

probe "11 nested ternary" "no-nested-ternary" src/domain/probe.ts \
  'export const nested = (x: number) => (x > 0 ? (x > 1 ? 2 : 1) : 0);'

probe "12 param reassign" "no-param-reassign" src/domain/probe.ts \
  'export const reassign = (count: number) => {
  count = 1;
  return count;
};'

probe "13 id-denylist" "id-denylist" src/domain/probe.ts \
  'const helper = 1;
export { helper };'

probe "14 useMemo/useCallback in views" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { useCallback, useMemo } from "react";
export { useCallback, useMemo };'

probe "15 useMemo/useCallback in provider" "no-restricted-imports" src/features/todo/probe-provider.tsx \
  'import { useCallback, useMemo } from "react";
export { useCallback, useMemo };'

probe "16 useState in provider" "no-restricted-imports" src/features/todo/probe-provider.tsx \
  'import { useState } from "react";
export { useState };'

probe "17 react-aria-components in features" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { Button } from "react-aria-components";
export { Button };'

probe "18 raw html form controls in features" "react(forbid-elements)" src/features/todo/probe-view.tsx \
  'export const RawControls = () => (
  <form>
    <input type="text" />
    <select />
    <textarea />
    <button type="submit">Save</button>
  </form>
);'

probe "19 ui imports domain or features" "no-restricted-imports" src/components/ui/probe.tsx \
  'import type { Todo } from "#/domain/todo.ts";
import { TodoCard } from "#/features/todo/todo-card.tsx";
export { TodoCard };
export type { Todo };'

probe "20 provider imports queries, db, or runtime" "no-restricted-imports" src/features/todo/probe-provider.tsx \
  'import { Database } from "#/server/db/database.ts";
import { runtime } from "#/server/runtime.ts";
import { findTodos } from "#/server/todo/todo-queries.ts";
export { Database, findTodos, runtime };'

probe "21 route imports queries or runtime" "no-restricted-imports" src/routes/probe.tsx \
  'import { runtime } from "#/server/runtime.ts";
import { findTodos } from "#/server/todo/todo-queries.ts";
export { findTodos, runtime };'

probe "22 domain imports server, drizzle-orm, or node built-in" "no-restricted-imports" src/domain/probe.ts \
  'import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { runtime } from "#/server/runtime.ts";
export { eq, readFileSync, runtime };'

probe "23 server functions import drizzle-orm or db" "no-restricted-imports" src/server/todo/probe-functions.ts \
  'import { eq } from "drizzle-orm";
import { Database } from "#/server/db/database.ts";
export { Database, eq };'

probe "24 api route imports react, features, or drizzle-orm" "no-restricted-imports" src/routes/api/probe.ts \
  'import { eq } from "drizzle-orm";
import { createElement } from "react";
import { TodoCard } from "#/features/todo/todo-card.tsx";
export { TodoCard, createElement, eq };'

probe "25 ManagedRuntime imported in queries" "no-restricted-imports" src/server/todo/probe-queries.ts \
  'import { ManagedRuntime } from "effect";
export { ManagedRuntime };'

probe "26 Effect.runSync outside serialization" "no-restricted-properties" src/features/todo/probe-model.ts \
  'import { Effect } from "effect";
const value = Effect.runSync(Effect.succeed(1));
export { value };'

probe "26 Effect.runSync outside serialization" "no-restricted-properties" src/features/todo/probe-provider.tsx \
  'import { Effect } from "effect";
const value = Effect.runSync(Effect.succeed(1));
export { value };'

probe "27 DateTime.fromDateUnsafe in domain" "no-restricted-properties" src/domain/probe.ts \
  'import { DateTime } from "effect";
const fromDate = DateTime.fromDateUnsafe;
export { fromDate };'

probe "28 chrono-node in domain or features" "no-restricted-imports" src/domain/probe.ts \
  'import { parseDate } from "chrono-node";
export { parseDate };'

probe "28 chrono-node in domain or features" "no-restricted-imports" src/features/todo/probe-view.tsx \
  'import { parseDate } from "chrono-node";
export { parseDate };'

cp "$TABLE" "$TABLE.bak"
sed -i.tmp 's/  title: text().notNull(),/  note: text(),\n  title: text().notNull(),/' "$TABLE" && rm -f "$TABLE.tmp"
expect_fail "9 schema change without a committed migration" "migration.sql" npm run --silent migrations:check
mv "$TABLE.bak" "$TABLE"
git clean -fdq -- "$MIGRATIONS"

cp "$TABLE" "$TABLE.bak"
sed -i.tmp 's/  title: text().notNull(),/  title: text(),/' "$TABLE" && rm -f "$TABLE.tmp"
expect_fail "table select type differs from Todo.Encoded" "todo-table.test-d.ts" npx effect-tsgo tsc -p tsconfig.json
mv "$TABLE.bak" "$TABLE"

first=$(ls -d "$MIGRATIONS"/*/ | head -1)
printf '%s\n' "-- edited" >> "${first}migration.sql"
expect_fail "9 edited migration" "+-- edited" npm run --silent migrations:check
git checkout -q -- "$MIGRATIONS"

copy="$MIGRATIONS/29991231000000_branch_copy"
cp -R "$first" "$copy"
sed -i.tmp 's/"id": "[^"]*"/"id": "00000000-0000-4000-8000-000000000001"/' "$copy/snapshot.json" && rm -f "$copy/snapshot.json.tmp"
expect_fail "9 drizzle-kit check: two migrations from one parent" "create_table" npx drizzle-kit check
rm -rf "$copy"

if [ -n "$(git status --porcelain -- "$MIGRATIONS" "$TABLE")" ]; then
  echo "Probe left changes behind:"
  git status --porcelain -- "$MIGRATIONS" "$TABLE"
  exit 1
fi

echo "gates not caught: $failures"
[ "$failures" -eq 0 ]
