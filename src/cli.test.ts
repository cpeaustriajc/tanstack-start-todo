import { Effect } from "effect";
import { describe, expect, it } from "vitest";

const childProcess = process.getBuiltinModule("node:child_process");
const events = process.getBuiltinModule("node:events");
const fsPromises = process.getBuiltinModule("node:fs/promises");
const os = process.getBuiltinModule("node:os");
const path = process.getBuiltinModule("node:path");
const consumers = process.getBuiltinModule("node:stream/consumers");

const runCli = (dbPath: string, args: readonly string[]) =>
  Effect.tryPromise({
    try: () => {
      const child = childProcess.spawn(process.execPath, ["src/cli.ts", ...args], {
        env: { TODO_DB: dbPath },
      });
      return Promise.all([
        events.once(child, "close"),
        consumers.text(child.stdout),
        consumers.text(child.stderr),
      ]).then(([[exitCode], stdout, stderr]) => ({
        exitCode: typeof exitCode === "number" ? exitCode : 1,
        stdout,
        stderr,
      }));
    },
    catch: (cause) => (cause instanceof Error ? cause.message : "spawn failed"),
  });

const withTempDatabase = <Value, Err>(use: (dbPath: string) => Effect.Effect<Value, Err>) =>
  Effect.acquireUseRelease(
    Effect.promise(() => fsPromises.mkdtemp(path.join(os.tmpdir(), "todo-cli-"))),
    (dir) => use(path.join(dir, "todos.db")),
    (dir) => Effect.promise(() => fsPromises.rm(dir, { force: true, recursive: true })),
  );

describe("todo cli adding", () => {
  it("prints added id and lists the new todo", () => {
    expect.assertions(4);
    return Effect.runPromise(
      withTempDatabase((dbPath) =>
        Effect.gen(function* () {
          const added = yield* runCli(dbPath, ["add", "buy milk"]);
          const listed = yield* runCli(dbPath, ["list"]);

          expect(added.exitCode).toBe(0);
          expect(added.stdout).toContain("added #1");
          expect(listed.exitCode).toBe(0);
          expect(listed.stdout).toContain("[ ] #1 buy milk");
        }),
      ),
    );
  }, 15_000);

  it("rejects empty title with non-zero exit", () => {
    expect.assertions(1);
    return Effect.runPromise(
      withTempDatabase((dbPath) =>
        Effect.gen(function* () {
          const result = yield* runCli(dbPath, ["add", ""]);

          expect(result.exitCode).not.toBe(0);
        }),
      ),
    );
  }, 10_000);
});

describe("todo cli completing", () => {
  it("marks a todo done and shows [x] in list", () => {
    expect.assertions(3);
    return Effect.runPromise(
      withTempDatabase((dbPath) =>
        Effect.gen(function* () {
          yield* runCli(dbPath, ["add", "buy milk"]);
          const completed = yield* runCli(dbPath, ["done", "1"]);
          const listed = yield* runCli(dbPath, ["list"]);

          expect(completed.exitCode).toBe(0);
          expect(listed.exitCode).toBe(0);
          expect(listed.stdout).toContain("[x] #1 buy milk");
        }),
      ),
    );
  }, 15_000);

  it.each(["abc", "0"])(
    "rejects invalid id %s with non-zero exit",
    (badId) => {
      expect.assertions(1);
      return Effect.runPromise(
        withTempDatabase((dbPath) =>
          Effect.gen(function* () {
            const result = yield* runCli(dbPath, ["done", badId]);

            expect(result.exitCode).not.toBe(0);
          }),
        ),
      );
    },
    10_000,
  );
});
