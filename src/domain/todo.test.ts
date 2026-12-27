import { DateTime, Effect, Option, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { TodoId } from "#/domain/todo-id.ts";
import { todoSerialization } from "#/domain/todo-serialization.ts";
import { NewTodo, Todo, TodoRef } from "#/domain/todo.ts";

const serializeLabel = (value: unknown) => (todoSerialization.test(value) ? "todo" : "other");

describe("valid todo domain schemas", () => {
  it("decodes TodoId, NewTodo, TodoRef, and Todo without doneAt", () => {
    expect.assertions(5);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const newTodo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
        const ref = yield* Schema.decodeEffect(TodoRef)({ id: 1 });
        const todo = yield* Schema.decodeEffect(Schema.fromJsonString(Todo))(
          '{"id":1,"title":"buy milk","doneAt":null}',
        );

        expect(id).toBe(1);
        expect(newTodo).toStrictEqual({ title: "buy milk" });
        expect(ref).toStrictEqual({ id: 1 });
        expect(todo.title).toBe("buy milk");
        expect(todo.doneAt).toStrictEqual(Option.none());
      }),
    );
  }, 5000);

  it("decodes Todo with ISO doneAt timestamp", () => {
    expect.assertions(2);
    return Effect.runPromise(
      Effect.gen(function* () {
        const iso = "2026-11-07T16:32:14.864Z";
        const todo = yield* Schema.decodeEffect(Todo)({
          id: 2,
          title: "walk dog",
          doneAt: iso,
        });

        expect(todo.id).toBe(2);
        expect(Option.map(todo.doneAt, DateTime.formatIso)).toStrictEqual(Option.some(iso));
      }),
    );
  }, 5000);
});

describe("invalid todo domain schemas", () => {
  it("rejects empty title in NewTodo", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const outcome = yield* Schema.decodeEffect(NewTodo)({ title: "" }).pipe(
          Effect.match({ onFailure: () => "failure", onSuccess: () => "success" }),
        );

        expect(outcome).toBe("failure");
      }),
    );
  }, 5000);

  it.each([0, -1, 1.5])(
    "rejects invalid TodoId %s",
    (badId) => {
      expect.assertions(1);
      return Effect.runPromise(
        Effect.gen(function* () {
          const outcome = yield* Schema.decodeEffect(TodoId)(badId).pipe(
            Effect.match({ onFailure: () => "failure", onSuccess: () => "success" }),
          );

          expect(outcome).toBe("failure");
        }),
      );
    },
    5000,
  );

  it.each([0, -1, 1.5])(
    "rejects invalid TodoRef id %s",
    (badId) => {
      expect.assertions(1);
      return Effect.runPromise(
        Effect.gen(function* () {
          const outcome = yield* Schema.decodeEffect(TodoRef)({ id: badId }).pipe(
            Effect.match({ onFailure: () => "failure", onSuccess: () => "success" }),
          );

          expect(outcome).toBe("failure");
        }),
      );
    },
    5000,
  );
});

describe("serialization test predicate", () => {
  it("matches Todo instances and rejects plain objects", () => {
    expect.assertions(2);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const title = yield* Schema.decodeEffect(Schema.NonEmptyString)("buy milk");
        const todo = Todo.make({ id, title, doneAt: Option.none() });
        const encoded = todoSerialization.toSerializable(todo);

        expect(serializeLabel(todo)).toBe("todo");
        expect(serializeLabel(encoded)).toBe("other");
      }),
    );
  }, 5000);
});

describe("serialization round-trip without doneAt", () => {
  it("round-trips Todo with doneAt None", () => {
    expect.assertions(4);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const title = yield* Schema.decodeEffect(Schema.NonEmptyString)("buy milk");
        const todo = Todo.make({ id, title, doneAt: Option.none() });
        const encoded = todoSerialization.toSerializable(todo);
        const decoded = todoSerialization.fromSerializable(encoded);

        expect(encoded.id).toBe(1);
        expect(encoded.title).toBe("buy milk");
        expect(encoded.doneAt).toBeNull();
        expect(decoded).toStrictEqual(todo);
      }),
    );
  }, 5000);
});

describe("serialization round-trip with doneAt", () => {
  it("round-trips Todo with doneAt Some(DateTime)", () => {
    expect.assertions(3);
    return Effect.runPromise(
      Effect.gen(function* () {
        const iso = "2026-11-07T16:32:14.864Z";
        const todo = yield* Schema.decodeEffect(Todo)({
          id: 2,
          title: "walk dog",
          doneAt: iso,
        });
        const encoded = todoSerialization.toSerializable(todo);
        const decoded = todoSerialization.fromSerializable(encoded);

        expect(encoded).toStrictEqual({ id: 2, title: "walk dog", doneAt: iso });
        expect(decoded).toStrictEqual(todo);
        expect(Option.map(decoded.doneAt, DateTime.formatIso)).toStrictEqual(Option.some(iso));
      }),
    );
  }, 5000);
});
