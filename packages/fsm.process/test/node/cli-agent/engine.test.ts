// The CLI adapter under the engine: an agent state runs the fake agent program in a copy of the
// instance's files; its declared outputs are kept (the file it wrote is committed with the step),
// its other changes are not, and the engine tools it lists reach it over MCP.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../../src/adapters/vcs/index.ts";
import { createAgents } from "../../../src/agents/index.ts";
import { createHistory, type History, type HistoryEntry } from "../../../src/history/index.ts";
import { cliAdapter } from "../../../src/node/cli-agent/adapter.ts";
import { engineFor, library, user } from "../../helpers.ts";

const FAKE = fileURLToPath(new URL("../../../scripts/fake-agent.mjs", import.meta.url));

function draftLibrary(steps: unknown[]) {
  return library(
    [
      {
        key: "Draft",
        inputs: { variables: [{ name: "topic" }] },
        outputs: { files: [{ path: "draft.md" }], variables: [{ name: "title" }] },
        events: { drafted: "The draft is written." },
        agent: { tools: ["read_data"], model: "fast" },
      },
    ],
    [
      ["", "*", "Draft"],
      ["Draft", "drafted", ""],
      ["Draft", "failed", ""],
    ],
    {
      "prompts/Draft.md": `Write draft.md about the topic.\nFAKE ${JSON.stringify(steps)}\n`,
      "triggers/draft.ts": `export const Draft = { watch: ["var:title", "file:/draft.md"], observe: (d: any) => (d.get("var:title") && d.get("file:/draft.md") !== undefined ? "drafted" : undefined) };\n`,
    },
  );
}

const dec = new TextDecoder();

describe("the CLI adapter under the engine", () => {
  it("keeps the declared outputs and records the call", async () => {
    let history: History | undefined;
    const env = await engineFor(
      draftLibrary([
        { tool: "read_data" },
        { write: "draft.md", text: "# Cats\n" },
        { write: "scratch.txt", text: "not kept" },
        { submit: { title: "Cats", extra: 1 } },
      ]),
      {
        agents: createAgents({
          adapters: { cli: cliAdapter({ cmd: [process.execPath, FAKE], stdin: true }) },
          models: { fast: "model-1" },
        }),
        extensions: (store) => {
          history = createHistory(store, { vcs: webrunVcs() });
          return [history.extension];
        },
      },
    );
    const run = await env.engine.start({
      process: env.hash,
      actor: user,
      runId: "r1",
      parameters: { topic: "cats" },
    });
    expect(await run.finished).toMatchObject({ status: "completed" });
    const data = "/runs/r1/instances/root/data";
    const files = env.runStore.files;
    let draft = "";
    for await (const b of files.read(`${data}/draft.md`)) draft += dec.decode(b);
    expect(draft).toBe("# Cats\n");
    expect(await files.exists(`${data}/scratch.txt`)).toBe(false);

    const entries: HistoryEntry[] = [];
    for await (const e of (history as History).entries("r1", "root")) entries.push(e);
    const agent = entries.find((e) => e.type === "agent") as Record<string, unknown> | undefined;
    expect(agent).toMatchObject({ adapter: "cli", model: "model-1", outputs: { title: "Cats" } });
    const events = agent?.events as { type: string; name?: string; text?: string }[];
    expect(events.filter((e) => e.type === "tool").map((e) => e.name)).toEqual([
      "read_data",
      "submit_outputs",
    ]);
    const said = events
      .filter((e) => e.type === "text")
      .map((e) => e.text)
      .join("");
    expect(said).toContain('"topic":"cats"');
  });

  it("fails the step check when the agent exits with an error", async () => {
    const env = await engineFor(draftLibrary([{ stderr: "rate limited" }, { exit: 1 }]), {
      agents: createAgents({
        adapters: { cli: cliAdapter({ cmd: [process.execPath, FAKE], stdin: true }) },
      }),
    });
    const run = await env.engine.start({
      process: env.hash,
      actor: user,
      parameters: { topic: "x" },
    });
    expect(await run.finished).toMatchObject({ status: "failed" });
    const failed = env.steps.find((s) => s.event === "failed");
    expect(failed?.facts).toMatchObject({ check: "agent" });
    expect(String((failed?.facts as { message?: string } | undefined)?.message)).toMatch(
      /exited with code 1: rate limited/,
    );
  });

  it("refuses the run at start where processes cannot be spawned", async () => {
    const env = await engineFor(draftLibrary([]), {
      agents: createAgents({
        adapters: { cli: cliAdapter({ cmd: [process.execPath, FAKE], canSpawn: () => false }) },
      }),
    });
    await expect(env.engine.start({ process: env.hash, actor: user })).rejects.toThrow(
      /P\/Draft needs the agent adapter "cli": this runtime cannot spawn processes/,
    );
  });
});
