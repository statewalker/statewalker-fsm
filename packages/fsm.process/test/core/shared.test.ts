// The run's shared data: versioned writes, the first against a version wins.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { type EngineEvents, filesRunStore } from "../../src/core/index.ts";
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

async function runWriter(
  body: string[],
  history = false,
  runStore?: ReturnType<typeof filesRunStore>,
) {
  const setup = await engineFor(writer(body), {
    runStore,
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

  // statewalker/statewalker-fsm#173: a slow store (the Node one, on disk) read a file's old
  // content, then the version of a write that ended meanwhile; a write on that version then won
  // over the newer content, and a child's count in the fan-out scenario was lost.
  it("a read gives a file's content with its own version while a write runs", async () => {
    const files = new MemFilesApi();
    const read = files.read.bind(files);
    const write = files.write.bind(files);
    let written: (() => void) | undefined;
    // The store reads `a.txt`'s bytes, then holds them until a write of it ends (or 20 ms pass).
    files.read = (path, ...rest) => {
      if (!path.endsWith("/shared/a.txt") || written) return read(path, ...rest);
      return (async function* () {
        const chunks: Uint8Array[] = [];
        for await (const chunk of read(path, ...rest)) chunks.push(chunk);
        await new Promise<void>((resolve) => {
          written = resolve;
          setTimeout(resolve, 20);
        });
        // The rest of the write (its event and its version) runs in microtasks.
        await new Promise((resolve) => setTimeout(resolve, 0));
        yield* chunks;
      })();
    };
    files.write = async (path, ...rest) => {
      const result = await write(path, ...rest);
      if (path.endsWith("/shared/a.txt")) written?.();
      return result;
    };
    const { variables } = await runWriter(
      [
        `const v1 = await ctx.shared.write("a.txt", "1");`,
        `const pending = ctx.shared.read("a.txt");`,
        `const v2 = await ctx.shared.write("a.txt", "2", { version: v1 });`,
        `const seen = await pending;`,
        `const lost = await attempt(() =>`,
        `  ctx.shared.write("a.txt", String(Number(seen.content) + 1), { version: seen.version }),`,
        `);`,
        `ctx.variables.result = {`,
        `  seen: seen.content,`,
        `  own: seen.version === (seen.content === "1" ? v1 : v2),`,
        `  lost,`,
        `};`,
      ],
      false,
      filesRunStore(files),
    );
    expect(variables.own).toBe(true);
    // Read at "1", the increment is stale: "2" is not overwritten by "2" again.
    if (variables.seen === "1")
      expect(variables.lost).toEqual({ error: "SharedWriteError", code: "stale" });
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

describe("a trigger that watches a whole root (#539)", () => {
  it.each([
    ["shared:/", "all.txt"],
    ["file:/", "own.txt"],
  ])("lists %s, and sees a file written there", async (root, name) => {
    const files = library(
      [
        { key: "Write", events: { done: "Done." }, outputs: { files: [{ path: "own.txt" }] } },
        { key: "Check", events: { found: "It is there." } },
      ],
      [
        ["", "*", "Write"],
        ["Write", "done", "Check"],
        ["Check", "found", ""],
      ],
      {
        "handlers/actions/write.ts": [
          `export async function Write(ctx: any) {`,
          `  await ctx.files.write("own.txt", "one");`,
          `  await ctx.shared.write("all.txt", "one");`,
          `}`,
          ``,
        ].join("\n"),
        "triggers/write.ts": `export const Write = { watch: [], observe: () => "done" };\n`,
        "triggers/check.ts": [
          `export const Check = {`,
          `  watch: ["${root}*"],`,
          `  observe: (d: any) => (d.list("${root}").some((e: any) => e.name === "${name}") ? "found" : undefined),`,
          `};`,
          ``,
        ].join("\n"),
      },
    );
    const setup = await engineFor(files);
    const run = await setup.engine.start({ process: setup.hash, actor: user });
    expect((await run.finished).event).toBe("found");
  });
});
