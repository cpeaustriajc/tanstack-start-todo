import { Array, ConfigProvider, DateTime, Effect, Layer, Option, Schema } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";

import { NewTodo } from "#/domain/todo.ts";
import type { Todo } from "#/domain/todo.ts";
import { Database } from "#/server/db/database.ts";
import { findTodos, insertTodo, markTodoDone } from "#/server/todo/todo-queries.ts";

const fsPromises = process.getBuiltinModule("node:fs/promises");
const os = process.getBuiltinModule("node:os");
const path = process.getBuiltinModule("node:path");

const databaseLayerFor = (dir: string) => {
  const provider = ConfigProvider.fromUnknown({ TODO_DB: path.join(dir, "todos.db") });
  return Database.layer.pipe(Layer.provide(ConfigProvider.layer(provider)));
};

const withTestDatabase = <Value, Err>(effect: Effect.Effect<Value, Err, Database>) =>
  Effect.acquireUseRelease(
    Effect.promise(() => fsPromises.mkdtemp(path.join(os.tmpdir(), "todo-queries-"))),
    (dir) => Effect.provide(effect, [databaseLayerFor(dir), TestClock.layer()]),
    (dir) => Effect.promise(() => fsPromises.rm(dir, { recursive: true, force: true })),
  );

const doneAtOfFirst = (todos: readonly Todo[]) =>
  Option.flatMap(Array.head(todos), (todo) => todo.doneAt);

const markDoneTwice = (title: string) =>
  Effect.gen(function* () {
    const newTodo = yield* Schema.decodeEffect(NewTodo)({ title });
    const inserted = yield* insertTodo(newTodo);
    yield* markTodoDone({ id: inserted.id });
    const afterFirst = yield* findTodos();
    yield* TestClock.adjust("1 minute");
    yield* markTodoDone({ id: inserted.id });
    const afterSecond = yield* findTodos();
    return { afterFirst, afterSecond };
  });

describe("todo queries reading and inserting", () => {
  it("returns empty array from fresh migrated database", () => {
    expect.assertions(1);
    return Effect.runPromise(
      withTestDatabase(
        Effect.gen(function* () {
          const todos = yield* findTodos();

          expect(todos).toStrictEqual([]);
        }),
      ),
    );
  }, 5000);

  it("inserts a todo with id 1 and doneAt None", () => {
    expect.assertions(4);
    return Effect.runPromise(
      withTestDatabase(
        Effect.gen(function* () {
          const newTodo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
          const inserted = yield* insertTodo(newTodo);
          const todos = yield* findTodos();

          expect(inserted.id).toBe(1);
          expect(inserted.title).toBe("buy milk");
          expect(inserted.doneAt).toStrictEqual(Option.none());
          expect(todos).toStrictEqual([inserted]);
        }),
      ),
    );
  }, 5000);
});

describe("todo queries marking done", () => {
  it("marks a todo done with Some(Utc) and preserves original doneAt on second call", () => {
    expect.assertions(3);
    return Effect.runPromise(
      withTestDatabase(
        Effect.gen(function* () {
          const initialTime = 1_700_000_000_000;
          yield* TestClock.setTime(initialTime);
          const { afterFirst, afterSecond } = yield* markDoneTwice("buy milk");
          const firstDoneAt = doneAtOfFirst(afterFirst);
          const expectedIso = DateTime.formatIso(DateTime.makeUnsafe(initialTime));

          expect(Option.map(firstDoneAt, DateTime.formatIso)).toStrictEqual(
            Option.some(expectedIso),
          );
          expect(Option.map(firstDoneAt, DateTime.isUtc)).toStrictEqual(Option.some(true));
          expect(afterSecond).toStrictEqual(afterFirst);
        }),
      ),
    );
  }, 5000);
});
