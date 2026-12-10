// The run's shared data: versioned writes, the first against a version wins.
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import type { EngineEvents } from "../../src/core/index.ts";
import { createHistory } from "../../src/history/index.ts";
import { engineFor, library, user } from "../helpers.ts";

/** `Write` runs `body` (a handler's code), logs what it returns, and ends. */
function writer(body: string[]) {
  return library(
    [{ key: "Write", outputs: { variables: [{ name: "result" }] }, events: { done: "Done." } }],
    [
      ["", "*", "Write"],
      ["Write", "done", ""],
    ],
    {
      "handlers/actions/write.ts": [
        `export async function Write(ctx: any) {`,
        `  const attempt = async (f: () => Promise<unknown>) => {`,
        `    try {`,
        `      return await f();`,
        `    } catch (error: any) {`,
        `      return { error: error.name, code: error.code };`,
        `    }`,
        `  };`,
        ...body.map((line) => `  ${line}`),
        `}`,
        ``,
      ].join("\n"),
      "triggers/write.ts": `export const Write = { watch: [], observe: () => "done" };\n`,
    },
  );
}

async function runWriter(body: string[], history = false) {
  const setup = await engineFor(writer(body), {
    extensions: history
      ? (store) => [createHistory(store, { vcs: webrunVcs() }).extension]
      : undefined,
  });
  const written: EngineEvents["data.written"][] = [];
  setup.engine.bus.on("data.written", (e) => {
    written.push({ ...e });
  });
  const run = await setup.engine.start({ process: setup.hash, actor: user });
  await run.finished;
  return { variables: run.snapshot()[0].variables.result as Record<string, unknown>, written };
}

describe("shared data", () => {
  it("refuses a write on an old version, and a create when the file exists", async () => {
    const { variables } = await runWriter([
      `const v1 = await ctx.shared.write("a.txt", "one");`,
      `const read = await ctx.shared.read("a.txt");`,
      `const v2 = await ctx.shared.write("a.txt", "two", { version: v1 });`,
      `const stale = await attempt(() => ctx.shared.write("a.txt", "late", { version: v1 }));`,
      `const create = await attempt(() => ctx.shared.write("a.txt", "again"));`,
      `const missing = await attempt(() => ctx.shared.write("b.txt", "x", { version: v1 }));`,
      `ctx.variables.result = {`,
      `  read,`,
      `  v1Matches: read.version === v1,`,
      `  changed: v2 !== v1,`,
      `  final: await ctx.shared.read("a.txt"),`,
      `  v2Matches: (await ctx.shared.read("a.txt")).version === v2,`,
      `  stale, create, missing,`,
      `};`,
    ]);
    expect(variables).toMatchObject({
      read: { content: "one" },
      v1Matches: true,
      changed: true,
      final: { content: "two" },
      v2Matches: true,
      stale: { error: "SharedWriteError", code: "stale" },
      create: { error: "SharedWriteError", code: "stale" },
      missing: { error: "SharedWriteError", code: "stale" },
    });
  });

  it("of two writes on the same version, the first wins", async () => {
    const { variables } = await runWriter([
      `await ctx.shared.write("a.txt", "zero");`,
      `const { version } = await ctx.shared.read("a.txt");`,
      `const results = await Promise.all([`,
      `  attempt(() => ctx.shared.write("a.txt", "first", { version })),`,
      `  attempt(() => ctx.shared.write("a.txt", "second", { version })),`,
      `]);`,
      `ctx.variables.result = {`,
      `  second: results[1],`,
      `  content: (await ctx.shared.read("a.txt")).content,`,
      `};`,
    ]);
    expect(variables).toEqual({
      second: { error: "SharedWriteError", code: "stale" },
      content: "first",
    });
  });

  it("keeps paths inside the shared folder", async () => {
    const { variables } = await runWriter([
      `ctx.variables.result = {`,
      `  up: await attempt(() => ctx.shared.write("../root/data/x.txt", "x")),`,
      `  absolute: await attempt(() => ctx.shared.write("/x.txt", "x")),`,
      `};`,
    ]);
    expect(variables).toEqual({ up: { error: "Error" }, absolute: { error: "Error" } });
  });

  it("with a history, a version is the stamp of the write entry that made it", async () => {
    const { variables, written } = await runWriter(
      [`ctx.variables.result = { version: await ctx.shared.write("a.txt", "one") };`],
      true,
    );
    expect(written).toEqual([
      expect.objectContaining({ path: "a.txt", shared: true, version: variables.version }),
    ]);
    expect(variables.version).toMatch(/^\d/);
  });

  it("an alias of a path is the same file, with the same version", async () => {
    const { variables } = await runWriter([
      `const v1 = await ctx.shared.write("a.txt", "zero");`,
      `const alias = await ctx.shared.read("./a.txt");`,
      `await ctx.shared.write("a.txt", "first", { version: v1 });`,
      `const late = await attempt(() => ctx.shared.write("./a.txt", "second", { version: v1 }));`,
      `ctx.variables.result = {`,
      `  same: alias.version === v1,`,
      `  late,`,
      `  content: (await ctx.shared.read("a.txt")).content,`,
      `};`,
    ]);
    expect(variables).toEqual({
      same: true,
      late: { error: "SharedWriteError", code: "stale" },
      content: "first",
    });
  });

  it("restore keeps an instance's variables in its own order around shared writes", async () => {
    const files = writer([
      `ctx.variables.result = 2;`,
      `await ctx.shared.write("a.txt", "one");`,
      `ctx.variables.result = 3;`,
      `await ctx.files.write("own.txt", "o");`,
    ]);
    const history = { current: undefined as ReturnType<typeof createHistory> | undefined };
    const setup = await engineFor(files, {
      extensions: (store) => {
        history.current = createHistory(store, { vcs: webrunVcs() });
        return [history.current.extension];
      },
    });
    const run = await setup.engine.start({ process: setup.hash, actor: user, runId: "r1" });
    await run.finished;
    const h = history.current as ReturnType<typeof createHistory>;
    for await (const e of h.entries("r1", "root")) {
      const state = await h.restore("r1", e.stamp);
      expect(state.instances[0].stamp).toBe(e.stamp);
      if (e.type === "write" && e.path === "own.txt") {
        expect(state.instances[0].variables.result).toBe(3);
        expect(await state.readShared("a.txt")).toBe("one");
      }
    }
  });
});
