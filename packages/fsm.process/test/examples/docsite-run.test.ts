// DocSite's registered run (statewalker/statewalker-fsm#356): one real run kept in git, its
// scenarios alternatives of it (branches of its repository) whose agent states replay the calls
// the run recorded, so no agent is called again.
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  DOCSITE_OWNER,
  docSiteScenario,
  readDocSiteFixture,
  seedDocSiteRun,
} from "../../examples/docsite-run.ts";
import { type AgentAdapter, createAgents } from "../../src/agents/index.ts";
import { type AnswerWrite, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, type NodeHost } from "../../src/node/index.ts";

const homes: string[] = [];
const hosts: NodeHost[] = [];
afterEach(async () => {
  for (const host of hosts.splice(0)) await host.close();
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** An agent that must not be called: a scenario's agents replay the recordings. */
const calls: string[] = [];
const live: AgentAdapter = {
  // biome-ignore lint/correctness/useYield: it fails before it yields anything
  async *run(call) {
    calls.push(`${call.source.instance}/${call.source.state}`);
    throw new Error("a scenario called a live agent");
  },
};

async function seeded() {
  const home = await mkdtemp(join(tmpdir(), "fsm-docsite-run-"));
  homes.push(home);
  const fixture = await seedDocSiteRun(home);
  const host = await createNodeHost({
    home,
    actor: DOCSITE_OWNER,
    policy: singleUserPolicy(DOCSITE_OWNER),
    agents: (_loader, { recorded }) =>
      createAgents({ adapters: { live, recorded }, default: "live" }),
  });
  hosts.push(host);
  return { home, host, fixture };
}

const accept = (value: Record<string, unknown>): AnswerWrite => ({ action: "accept", value });

describe("DocSite's registered run", { timeout: 30_000 }, () => {
  it("is one repository: the run on main, each scenario a branch of it", async () => {
    const { home, fixture } = await seeded();
    const heads = join(home, "runs", fixture.run, ".git", "refs", "heads");
    expect((await readdir(join(heads, "alternatives"))).sort()).toEqual(
      fixture.scenarios.map((s) => s.id).sort(),
    );
    expect(await readdir(heads)).toContain("main");
  });

  it("replays a scenario's agent calls from the recordings: the approval, then its end", async () => {
    calls.length = 0;
    const { host } = await seeded();
    const run = await host.open("scenario-approval");
    expect(await run.settle({ idle: 100 })).toBe("waiting");
    expect(run.openRequests().map((r) => r.key)).toEqual(["publish"]);
    await run.answer("publish", accept({ decision: "approve" }));
    expect(await run.handle.finished).toMatchObject({ status: "completed", event: "approve" });
    expect(calls).toEqual([]);
  });

  it("replays a failed section's retry from the recordings", async () => {
    calls.length = 0;
    const { host } = await seeded();
    const run = await host.open("scenario-recovery");
    // The sections that failed in the run fail again (their errors are recorded), each into Stuck.
    expect(await run.settle({ idle: 100 })).toBe("waiting");
    const stuck = run.openRequests().filter((r) => r.key === "recover");
    expect(stuck.length).toBeGreaterThan(0);
    for (const r of stuck) {
      await run.answer(`${r.instance}/${r.state}/${r.key}`, accept({ choice: "retry" }));
    }
    for (;;) {
      expect(await run.settle({ idle: 100 })).toBe("waiting");
      const open = run.openRequests();
      if (open.some((r) => r.key === "publish")) break;
      for (const r of open.filter((o) => o.key === "recover")) {
        await run.answer(`${r.instance}/${r.state}/${r.key}`, accept({ choice: "retry" }));
      }
    }
    expect(calls).toEqual([]);
  });

  // A test that changes a scenario and goes over the time budget runs once more: its retry must
  // find the scenario as its first attempt did, not as that attempt left it (#435).
  it("seeds each scenario once per attempt: a retry opens its own copy, as fresh", async () => {
    const home = await mkdtemp(join(tmpdir(), "fsm-docsite-run-"));
    homes.push(home);
    const fixture = await seedDocSiteRun(home, { attempts: 2 });
    const heads = join(home, "runs", fixture.run, ".git", "refs", "heads", "alternatives");
    expect((await readdir(heads)).sort()).toEqual(
      fixture.scenarios.flatMap((s) => [docSiteScenario(s.id, 0), docSiteScenario(s.id, 1)]).sort(),
    );
    // A paused scenario's copy opens paused too.
    await expect(
      readdir(join(home, "debug", "runs", docSiteScenario("scenario-sections", 1))),
    ).resolves.toEqual(["control.json"]);
    const host = await createNodeHost({
      home,
      actor: DOCSITE_OWNER,
      policy: singleUserPolicy(DOCSITE_OWNER),
      agents: (_loader, { recorded }) =>
        createAgents({ adapters: { live, recorded }, default: "live" }),
    });
    hosts.push(host);
    const first = await host.open(docSiteScenario("scenario-approval", 0));
    expect(await first.settle({ idle: 100 })).toBe("waiting");
    await first.answer("publish", accept({ decision: "approve" }));
    expect(await first.handle.finished).toMatchObject({ status: "completed" });
    const retry = await host.open(docSiteScenario("scenario-approval", 1));
    expect(retry.id).not.toBe(first.id);
    expect(await retry.settle({ idle: 100 })).toBe("waiting");
    expect(retry.openRequests().map((r) => r.key)).toEqual(["publish"]);
  });

  it("lists its scenarios, each from a stamp of the run", async () => {
    const fixture = await readDocSiteFixture();
    expect(fixture.scenarios.map((s) => s.id)).toEqual([
      "scenario-sections",
      "scenario-recovery",
      "scenario-approval",
    ]);
  });
});
