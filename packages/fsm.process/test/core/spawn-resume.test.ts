// Resuming a run with children: what the spawning visits already did stays done.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup, user } from "../../src/conformance/engine-scenarios.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };
const file = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const tick = () => new Promise((r) => setTimeout(r, 5));
const shape = (s: { instance: string; status: string; machine: { path: string[] } }) => [
  s.instance,
  s.status,
  s.machine.path.join("/"),
];

describe("resume of a run with children", () => {
  it("does not start the waiting children of a spawning visit that ended", async () => {
    // A failing first child moves Fan to Recover, which waits: Spread's exit cancels root.2,
    // which was running, and root.3 and root.4, which never start.
    const files = {
      ...fanLibrary(),
      "Fan/triggers/recover.ts": `export const Recover = { watch: [], observe: () => undefined };\n`,
    };
    const first = await setup(host, files, { limits: { concurrency: 1 } });
    const run = await first.engine.start({
      process: first.hashes.get("Fan") as string,
      actor: user,
      runId: "r1",
      parameters: { items: ["bad", "b", "c", "d"] },
    });
    for (let i = 0; i < 200 && run.activePath().join("/") !== "Fan/Recover"; i++) await tick();
    for (let i = 0; i < 20; i++) await tick();
    const before = run.snapshot().map(shape);
    expect(before.filter(([, status]) => status === "cancelled")).toEqual([
      ["root.2", "cancelled", ""],
      ["root.3", "cancelled", ""],
      ["root.4", "cancelled", ""],
    ]);
    const resumed = await first.another().history.resume("r1");
    for (let i = 0; i < 50; i++) await tick();
    expect(resumed.snapshot().map(shape)).toEqual(before);
  });

  it("does not deliver a child's failure the parent already received", async () => {
    const files: Record<string, string> = Object.fromEntries(
      Object.entries(fanLibrary()).filter(([k]) => !k.startsWith("Fan/")),
    );
    files["Fan/process.json"] = file({ name: "Fan", version: 1, description: "Fan." });
    files["Fan/process.fsm.json"] = file({
      key: "Fan",
      description: "Fan.",
      outcome: "Done.",
      transitions: [
        ["", "*", "Spread"],
        ["Spread", "joined", ""],
        ["*", "failed", "Failed"],
        ["Failed", "failed", ""],
      ],
      states: [
        {
          key: "Spread",
          description: "Spread.",
          outcome: "Done.",
          spawns: ["Child"],
          events: { joined: "Joined." },
          transitions: [
            ["", "*", "Wait"],
            ["Wait", "childFailed", "Noted"],
          ],
          states: [
            { key: "Wait", description: "Wait.", outcome: "Done.", events: {} },
            { key: "Noted", description: "Noted.", outcome: "Done.", events: {} },
          ],
        },
        { key: "Failed", description: "Fail.", outcome: "Failed.", events: { failed: "Failed." } },
      ],
    });
    files["Fan/handlers/actions/spread.ts"] =
      `export async function Spread(ctx: any) {\n  ctx.spawn("bad", { process: "Child", parameters: { prefix: "r" }, item: "bad" });\n}\n`;
    files["Fan/triggers/spread.ts"] = [
      `export const Failed = { watch: [], observe: () => "failed" };`,
      `export const Wait = { watch: [], observe: () => undefined };`,
      `export const Noted = { watch: [], observe: () => undefined };`,
      ``,
    ].join("\n");
    const first = await setup(host, files);
    const run = await first.engine.start({
      process: first.hashes.get("Fan") as string,
      actor: user,
      runId: "r1",
    });
    for (let i = 0; i < 200 && !run.activePath().includes("Noted"); i++) await tick();
    for (let i = 0; i < 20; i++) await tick();
    const second = first.another();
    const resumed = await second.history.resume("r1");
    for (let i = 0; i < 50; i++) await tick();
    expect(resumed.activePath()).toEqual(["Fan", "Spread", "Noted"]);
    const events: string[] = [];
    for await (const e of second.history.entries("r1", "root")) {
      if (e.type === "step") events.push(e.event);
    }
    expect(events).toEqual(["", "childFailed"]);
  });

  it("cancels a running child whose spawning visit had ended (statewalker/statewalker-fsm#106)", async () => {
    // Spread spawns Child and moves on to Done; Child waits forever. A snapshot taken between
    // Spread's exit and its child's cancel has the child running with no spawning visit.
    const files: Record<string, string> = {
      "Parent/process.json": file({ name: "Parent", version: 1, description: "Parent." }),
      "Parent/process.fsm.json": file({
        key: "Parent",
        description: "Parent.",
        outcome: "Done.",
        transitions: [
          ["", "*", "Spread"],
          ["Spread", "spread", "Done"],
        ],
        states: [
          {
            key: "Spread",
            description: "Spread.",
            outcome: "Done.",
            spawns: ["Child"],
            events: { spread: "Spread." },
          },
          { key: "Done", description: "Done.", outcome: "Done.", events: {} },
        ],
      }),
      "Child/process.json": file({ name: "Child", version: 1, description: "Child." }),
      "Child/process.fsm.json": file({
        key: "Child",
        description: "Child.",
        outcome: "Done.",
        transitions: [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        states: [
          { key: "Work", description: "Work.", outcome: "Done.", events: { done: "Done." } },
        ],
      }),
      // Triggers that never propose: only the snapshot moves this run.
      "Parent/triggers/parent.ts": `export const Spread = { watch: [], observe: () => undefined };\nexport const Done = { watch: [], observe: () => undefined };\n`,
      "Child/triggers/work.ts": `export const Work = { watch: [], observe: () => undefined };\n`,
    };
    const s = await setup(host, files);
    const parent = s.hashes.get("Parent") as string;
    const child = s.hashes.get("Child") as string;
    const run = await s.engine.resume({
      run: "r1",
      owner: user,
      snapshot: [
        {
          instance: "root",
          process: "Parent",
          hash: parent,
          step: 1,
          status: "running",
          machine: { event: "spread", path: ["Parent", "Done"] },
          visits: { Parent: 1, Spread: 1, Done: 1 },
          variables: {},
        },
        {
          instance: "root.1",
          process: "Child",
          hash: child,
          step: 0,
          status: "running",
          machine: { path: ["Child", "Work"] },
          visits: { Child: 1, Work: 1 },
          variables: {},
          parent: { instance: "root", state: "Spread", visit: 1 },
        },
      ],
    });
    for (let i = 0; i < 50; i++) await tick();
    expect(run.snapshot().map(shape)).toEqual([
      ["root", "running", "Parent/Done"],
      ["root.1", "cancelled", ""],
    ]);
  });
});
