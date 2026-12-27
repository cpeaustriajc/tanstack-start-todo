import { Effect, Option, Schema } from "effect";
import { describe, expect, it } from "vitest";

import { TodoId } from "#/domain/todo-id.ts";
import { NewTodo } from "#/domain/todo.ts";
import {
  AddingCommand,
  AddingEvent,
  AddingState,
  titleOf,
  transitionAdding,
} from "#/features/todo/adding-model.ts";
import {
  CompletionCommand,
  CompletionEvent,
  CompletionState,
  transitionCompletion,
} from "#/features/todo/completion-model.ts";
import {
  TodoEvent,
  completionOf,
  initialTodoState,
  transitionTodo,
} from "#/features/todo/todo-model.ts";

describe("adding editing and submit transitions", () => {
  it("updates draft on Edit", () => {
    expect.assertions(1);
    const step = transitionAdding({
      state: AddingState.Editing({ title: "" }),
      event: AddingEvent.Edit({ title: "buy milk" }),
    });

    expect(step).toStrictEqual([AddingState.Editing({ title: "buy milk" }), Option.none()]);
  }, 5000);

  it("stays in Editing with no command when Submit has empty title", () => {
    expect.assertions(1);
    const step = transitionAdding({
      state: AddingState.Editing({ title: "" }),
      event: AddingEvent.Submit(),
    });

    expect(step).toStrictEqual([AddingState.Editing({ title: "" }), Option.none()]);
  }, 5000);

  it("moves to Submitting and emits SaveTodo on non-empty Submit", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const todo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
        const step = transitionAdding({
          state: AddingState.Editing({ title: "buy milk" }),
          event: AddingEvent.Submit(),
        });
        const saveCommand = Option.some(AddingCommand.SaveTodo({ todo }));

        expect(step).toStrictEqual([AddingState.Submitting({ todo }), saveCommand]);
      }),
    );
  }, 5000);
});

describe("adding saved and failure transitions", () => {
  it("clears draft and emits RefreshTodos on Saved", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const todo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
        const step = transitionAdding({
          state: AddingState.Submitting({ todo }),
          event: AddingEvent.Saved(),
        });
        const refreshCommand = Option.some(AddingCommand.RefreshTodos());

        expect(step).toStrictEqual([AddingState.Editing({ title: "" }), refreshCommand]);
      }),
    );
  }, 5000);

  it("moves to AddFailed preserving draft on SaveFailed", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const todo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
        const step = transitionAdding({
          state: AddingState.Submitting({ todo }),
          event: AddingEvent.SaveFailed(),
        });

        expect(step).toStrictEqual([AddingState.AddFailed({ todo }), Option.none()]);
      }),
    );
  }, 5000);
});

describe("adding retry and title selector", () => {
  it("retries SaveTodo with preserved draft from AddFailed", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const todo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });
        const step = transitionAdding({
          state: AddingState.AddFailed({ todo }),
          event: AddingEvent.Retry(),
        });
        const saveCommand = Option.some(AddingCommand.SaveTodo({ todo }));

        expect(step).toStrictEqual([AddingState.Submitting({ todo }), saveCommand]);
      }),
    );
  }, 5000);

  it("returns title across Editing, Submitting, and AddFailed", () => {
    expect.assertions(3);
    return Effect.runPromise(
      Effect.gen(function* () {
        const todo = yield* Schema.decodeEffect(NewTodo)({ title: "buy milk" });

        expect(titleOf(AddingState.Editing({ title: "draft" }))).toBe("draft");
        expect(titleOf(AddingState.Submitting({ todo }))).toBe("buy milk");
        expect(titleOf(AddingState.AddFailed({ todo }))).toBe("buy milk");
      }),
    );
  }, 5000);
});

describe("completion idle and completing transitions", () => {
  it("moves from Idle to Completing and emits CompleteTodo on Complete", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const step = transitionCompletion({
          id,
          state: CompletionState.Idle(),
          event: CompletionEvent.Complete(),
        });
        const completeCommand = Option.some(CompletionCommand.CompleteTodo({ id }));

        expect(step).toStrictEqual([CompletionState.Completing(), completeCommand]);
      }),
    );
  }, 5000);

  it("moves from Completing to Idle and emits RefreshTodos on Completed", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const step = transitionCompletion({
          id,
          state: CompletionState.Completing(),
          event: CompletionEvent.Completed(),
        });
        const refreshCommand = Option.some(CompletionCommand.RefreshTodos());

        expect(step).toStrictEqual([CompletionState.Idle(), refreshCommand]);
      }),
    );
  }, 5000);
});

describe("completion failure and retry transitions", () => {
  it("moves from Completing to CompleteFailed on CompletionFailed", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const step = transitionCompletion({
          id,
          state: CompletionState.Completing(),
          event: CompletionEvent.CompletionFailed(),
        });

        expect(step).toStrictEqual([CompletionState.CompleteFailed(), Option.none()]);
      }),
    );
  }, 5000);

  it("moves from CompleteFailed to Completing and emits CompleteTodo on Retry", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(1);
        const step = transitionCompletion({
          id,
          state: CompletionState.CompleteFailed(),
          event: CompletionEvent.Retry(),
        });
        const completeCommand = Option.some(CompletionCommand.CompleteTodo({ id }));

        expect(step).toStrictEqual([CompletionState.Completing(), completeCommand]);
      }),
    );
  }, 5000);
});

describe("todo model routing and defaults", () => {
  it("defaults completionOf to Idle for unknown TodoId", () => {
    expect.assertions(1);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(99);

        expect(completionOf({ id, state: initialTodoState })).toStrictEqual(CompletionState.Idle());
      }),
    );
  }, 5000);

  it("routes Adding events through transitionTodo", () => {
    expect.assertions(1);
    const [state, command] = transitionTodo({
      state: initialTodoState,
      event: TodoEvent.Adding({ event: AddingEvent.Edit({ title: "walk dog" }) }),
    });

    expect([state, command]).toStrictEqual([
      { adding: AddingState.Editing({ title: "walk dog" }), completions: {} },
      Option.none(),
    ]);
  }, 5000);

  it("routes Completion events per TodoId through transitionTodo", () => {
    expect.assertions(2);
    return Effect.runPromise(
      Effect.gen(function* () {
        const id = yield* Schema.decodeEffect(TodoId)(7);
        const otherId = yield* Schema.decodeEffect(TodoId)(8);
        const [state, command] = transitionTodo({
          state: initialTodoState,
          event: TodoEvent.Completion({ id, event: CompletionEvent.Complete() }),
        });
        const completeCommand = Option.some(CompletionCommand.CompleteTodo({ id }));

        expect(completionOf({ id, state })).toStrictEqual(CompletionState.Completing());
        expect([completionOf({ id: otherId, state }), command]).toStrictEqual([
          CompletionState.Idle(),
          completeCommand,
        ]);
      }),
    );
  }, 5000);
});
