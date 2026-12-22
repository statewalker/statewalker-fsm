// Restart from here across objects, and a file the original removed after its head commit
// (statewalker-fsm#498): the shallow copy (#491) checks the head out as the bundle copy does, so
// both copies hold the file again; neither alternative reads it (a restart reads the commit at or
// before its point and the log after it, never the copy's folder).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ActorApi, buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const observe = (state: string, watch: string[], body: string) =>
  [
    `import { observe } from "@statewalker/fsm.process/triggers";`,
    `export const ${state} = observe({ watch: ${JSON.stringify(watch)} }, (d) => ${body});`,
    ``,
  ].join("\n");
const library: Record<string, string> = {
  "Gone/process.json": file({ name: "Gone", version: 1, description: "Gone." }),
  "Gone/process.fsm.json": file({
    key: "Gone",
    description: "Gone.",
    outcome: "Done.",
    transitions: [
      ["", "*", "Write"],
      ["Write", "next", "Remove"],
      ["Remove", "next", "Hold"],
      ["Hold", "done", ""],
    ],
    states: [
      {
        key: "Write",
        description: "W.",
        outcome: "W.",
        commit: "on-exit",
        outputs: { files: [{ path: "gone.txt", description: "g" }] },
        events: { next: "n" },
      },
      {
        key: "Remove",
        description: "R.",
        outcome: "R.",
        outputs: { files: [{ path: "gone.txt", description: "g" }] },
        events: { next: "n" },
      },
      { key: "Hold", description: "H.", outcome: "H.", events: { done: "d" } },
    ],
  }),
  "Gone/handlers/main/gone.ts": [
    `export async function Write(ctx: any) { await ctx.files.write("gone.txt", "here\\n"); }`,
    `export async function Remove(ctx: any) { await ctx.files.remove("gone.txt"); }`,
    ``,
  ].join("\n"),
  "Gone/triggers/write.ts": observe(
    "Write",
    ["file:/gone.txt"],
    `d.get("file:/gone.txt") ? "next" : undefined`,
  ),
  "Gone/triggers/remove.ts": observe(
    "Remove",
    ["file:/gone.txt"],
    `d.get("file:/gone.txt") ? undefined : "next"`,
  ),
  "Gone/triggers/hold.ts": observe("Hold", ["var:go"], `d.get("var:go") ? "done" : undefined`),
};

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(library, { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles });
});
afterAll(() => workerd?.dispose());

const until = async (ready: () => boolean | Promise<boolean>, ms = 10_000) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};
const get = async <T>(path: string): Promise<T> =>
  (await (await workerd.mf.dispatchFetch(`http://workerd/runs/${path}`)).json()) as T;
const requestsOf = async (object: string) =>
  (await get<{ requests: string[] }>(`${object}/object-requests`)).requests;
const filesOf = async (object: string, run: string) =>
  (await get<{ files: Record<string, string> }>(`${object}/run-files?run=${run}`)).files;
const inHold = async (api: ActorApi, run: string) =>
  ((await api.instances(run))[0]?.machine.path ?? []).includes("Hold");
const historyOf = async (api: ActorApi, run: string, at: string) =>
  (await api.history(run)).entries.map((e) =>
    JSON.stringify({
      ...e,
      run: undefined,
      ...(e.stamp > at ? { stamp: undefined, triggers: undefined } : {}),
    }),
  );

describe("a file removed after the original's head commit", { timeout: 60_000 }, () => {
  it("comes back in both copies, and no alternative reads it", async () => {
    const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
    const api = connectEngineApi(await connection.open("api"));
    await api.start({ process: "Gone", runId: "g1" });
    expect(await until(() => inHold(api, "g1"))).toBe(true);
    const steps = (await api.history("g1")).entries
      .filter((e) => e.type === "step")
      .map((e) => e.stamp);
    const at = steps[steps.length - 1];
    const original = await filesOf("g1", "g1");
    expect(Object.keys(original).some((p) => p.endsWith("/data/gone.txt"))).toBe(false);
    await api.restartFrom("g1", { at, runId: "g1-alt" });
    await api.restartFrom("g1", { at, runId: "g1-alt-bundle" });
    for (const alt of ["g1-alt", "g1-alt-bundle"])
      expect(await until(() => inHold(api, alt))).toBe(true);
    expect((await requestsOf("g1-alt")).some((r) => r.includes("/runs/g1/git/"))).toBe(true);
    const shallowCopy = await filesOf("g1-alt", "g1");
    const bundleCopy = await filesOf("g1-alt-bundle", "g1");
    // Both copies hold it again (the checkout of the head).
    expect(Object.keys(shallowCopy).some((p) => p.endsWith("/data/gone.txt"))).toBe(true);
    expect(Object.keys(bundleCopy).some((p) => p.endsWith("/data/gone.txt"))).toBe(true);
    // No alternative holds it, and both are the same.
    const data = (files: Record<string, string>) =>
      Object.fromEntries(Object.entries(files).filter(([p]) => p.includes("/data/")));
    const s = data(await filesOf("g1-alt", "g1-alt"));
    expect(s).toEqual(data(await filesOf("g1-alt-bundle", "g1-alt-bundle")));
    expect(Object.keys(s).some((p) => p.endsWith("gone.txt"))).toBe(false);
    expect(await api.files("g1-alt", "root")).toEqual([]);
    expect(await historyOf(api, "g1-alt", at)).toEqual(await historyOf(api, "g1-alt-bundle", at));
    await connection.close();
  });
});
