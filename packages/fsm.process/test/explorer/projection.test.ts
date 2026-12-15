// The explorer's projection as plain functions over the engine API (statewalker/statewalker-root#784):
// what each surface holds for an actor, and what each action does, without a hub or a connection.
// The platform's fragment (statewalker-root#785) calls them from its own view types.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, bob, grantsPolicy } from "../../src/conformance/api-scenarios.ts";
import { greetingLibrary } from "../../src/conformance/explorer-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import {
  cursorOf,
  endRun,
  floorAfter,
  parametersFrom,
  readLibrary,
  readRun,
  readRuns,
  startForm,
} from "../../src/explorer/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

async function setup() {
  const host = { bundler: nodeBundler(), runStore: async () => filesRunStore(new MemFilesApi()) };
  const s = await apiSetup(
    host,
    greetingLibrary(),
    grantsPolicy({ alice: ["*"], bob: ["run.read"] }),
  );
  await s.api.publish(alice, s.bundles);
  return s;
}

describe("the explorer's projection", () => {
  it("library: the processes the actor may start, with their newest definition", async () => {
    const { api } = await setup();
    const [greeting] = await readLibrary(api.as(alice));
    expect(greeting).toMatchObject({
      name: "Greeting",
      version: 1,
      description: "Greet someone, once approved.",
    });
    expect(greeting.hashes).toEqual([greeting.hash]);
    expect(await readLibrary(api.as(bob))).toEqual([]);
  });

  it("start form: a draft per parameter, read back as typed parameters", async () => {
    const { api } = await setup();
    const [greeting] = await readLibrary(api.as(alice));
    const form = startForm(await api.as(alice).definition(greeting.hash));
    expect(form.process).toEqual({
      name: "Greeting",
      hash: greeting.hash,
      version: 1,
      description: "Greet someone, once approved.",
    });
    expect(form.parameters.map((p) => [p.key, p.field, p.required, p.json])).toEqual([
      ["name", "draft_name", true, false],
      ["times", "draft_times", true, false],
      ["loud", "draft_loud", false, false],
      ["tone", "draft_tone", false, false],
    ]);
    const drafts: Record<string, unknown> = {
      draft_name: "Ada",
      draft_times: "2",
      draft_loud: true,
      draft_tone: "warm",
    };
    expect(parametersFrom(form.parameters, (field) => drafts[field])).toEqual({
      name: "Ada",
      times: 2,
      loud: true,
      tone: "warm",
    });
  });

  it("runs: newest first, a page at a time, with the live runs' open requests; more lowers the floor", async () => {
    const { api, clock } = await setup();
    const as = api.as(alice);
    for (const runId of ["p1", "p2", "p3"]) {
      clock.advance(1000);
      await as.start({ process: "Greeting", runId, parameters: { name: runId, times: 1 } });
    }
    const first = await readRuns(as, { runsPage: 2 });
    expect(first.model.runs.map((r) => r.run)).toEqual(["p3", "p2"]);
    expect(first.model.page).toEqual({ total: 3, next: cursorOf(first.listed[1]) });
    const live = first.model.runs.filter((r) => r.live);
    for (const r of live) expect(r.requests.map((q) => q.key)).toEqual(["ok"]);

    const floor = floorAfter(first.listed, first.model.page.next as string, 2);
    const more = await readRuns(as, { runsPage: 2, floor });
    expect(more.model.runs.map((r) => r.run)).toEqual(["p3", "p2", "p1"]);
    expect(more.model.page).toEqual({ total: 3 });
    // a floor never rises: an older one stays
    expect(floorAfter(first.listed, first.model.page.next as string, 2, "0")).toBe("0");
    // bob may read every run, alice's included
    expect((await readRuns(api.as(bob))).model.runs).toHaveLength(3);
  });

  it("run: its instances, open requests and charts; end refused by the policy, then allowed", async () => {
    const { api } = await setup();
    const as = api.as(alice);
    await as.start({ process: "Greeting", runId: "r1", parameters: { name: "Ada", times: 1 } });
    const charts = new Map();
    const model = await readRun(as, "r1", charts);
    expect(model.run).toMatchObject({ run: "r1", process: "Greeting", live: true });
    expect(model.instances[0]).toMatchObject({ instance: "root", path: ["Greeting", "Approve"] });
    expect(model.requests).toEqual([
      expect.objectContaining({ instance: "root", state: "Approve", key: "ok", kind: "approval" }),
    ]);
    expect(Object.keys(model.charts)).toEqual([model.run.hash]);
    expect(charts.size).toBe(1);

    // bob may read but not cancel: the API's refusal is the outcome
    await expect(endRun(api.as(bob), "cancel", "r1", () => false)).rejects.toThrow();
    const outcome = await endRun(as, "cancel", "r1", () => true);
    expect("ended" in outcome).toBe(true);
    if ("ended" in outcome) await outcome.ended;
    expect((await readRun(as, "r1")).run.live).toBe(false);
    expect(await endRun(as, "cancel", "r1", () => true)).toEqual({
      refusal: "invalid",
      detail: "run r1 is not live",
    });
  });
});
