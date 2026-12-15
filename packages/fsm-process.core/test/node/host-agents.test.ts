// The Node host's agents: an agent state runs through the agent states the host is given, made
// from its process loader (so the scripted adapter finds a bundle's `scripted/` stand-ins).
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { buildLibrary, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, type NodeHost, nodeBundler } from "../../src/node/index.ts";
import { library } from "../helpers.ts";

const me = { kind: "person" as const, id: "me" };
const roots: string[] = [];
const hosts: NodeHost[] = [];
afterEach(async () => {
  for (const host of hosts.splice(0)) await host.close();
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

const draft = () =>
  library(
    [
      {
        key: "Write",
        outputs: { variables: [{ name: "title" }] },
        events: { written: "Written." },
      },
    ],
    [
      ["", "*", "Write"],
      ["Write", "written", ""],
      ["Write", "failed", ""],
    ],
    {
      "prompts/Write.md": "Give the draft a title.\n",
      "scripted/write.ts": `export const Write = () => ({ outputs: { title: "Cats" } });\n`,
      "triggers/write.ts": `export const Write = { watch: ["var:title"], observe: (d: any) => (d.get("var:title") ? "written" : undefined) };\n`,
    },
  );

async function hostWith(agents?: Parameters<typeof createNodeHost>[0]["agents"]) {
  const dir = await mkdtemp(join(tmpdir(), "fsm-host-agents-"));
  roots.push(dir);
  const h = await createNodeHost({
    home: dir,
    actor: me,
    policy: singleUserPolicy(me),
    lease: { ttl: 1_000 },
    ...(agents ? { agents } : {}),
  });
  hosts.push(h);
  const built = await buildLibrary(draft(), { bundler: nodeBundler() });
  expect(built.valid, JSON.stringify(built.issues)).toBe(true);
  await h.publish(built.bundles);
  return h;
}

describe("createNodeHost with agents", { timeout: 20_000 }, () => {
  it("runs an agent state through the agents made from its loader", async () => {
    const h = await hostWith((loader) =>
      createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
    );
    const run = await h.start("P");
    expect(await run.handle.finished).toMatchObject({ status: "completed", event: "written" });
    const state = await h.history.restore(run.id);
    expect(state.instances[0].variables).toMatchObject({ title: "Cats" });
  });

  // statewalker/statewalker-fsm#356: Restart from here binds an alternative's agent states to the
  // host's `recorded` adapter, which replays the original run's calls; the host gives it.
  it("gives its agents a recorded adapter: Restart from here replays the agent's call", async () => {
    let calls = 0;
    const h = await hostWith((loader, { recorded }) =>
      createAgents({
        adapters: {
          scripted: scriptedAdapter({
            standIns: {
              Write: () => {
                calls++;
                return { outputs: { title: "Cats" } };
              },
            },
            loader,
          }),
          recorded,
        },
        default: "scripted",
      }),
    );
    const run = await h.start("P", { runId: "r1" });
    expect(await run.handle.finished).toMatchObject({ status: "completed" });
    const page = await h.api.history(me, "r1");
    const step0 = page.entries.find((e) => e.type === "step") as { stamp: string };
    await h.api.restartFrom(me, "r1", { at: step0.stamp, runId: "r2" });
    const alt = h.runs().find((r) => r.handle.id === "r2");
    expect(await alt?.handle.finished).toMatchObject({ status: "completed", event: "written" });
    const state = await h.history.restore("r2");
    expect(state.instances[0].variables).toMatchObject({ title: "Cats" });
    expect(calls, "the alternative replayed the recorded call").toBe(1);
  });

  it("without agents, an agent state fails its agent check", async () => {
    const h = await hostWith();
    const run = await h.start("P");
    expect(await run.handle.finished).toMatchObject({ status: "failed" });
  });
});
