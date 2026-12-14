// The engine names children with the width their parent's process declares (statewalker-fsm#243).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup, user } from "../../src/conformance/engine-scenarios.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { filesRunStore, instancesFolder } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const tick = () => new Promise((r) => setTimeout(r, 5));
const file = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

async function fan(width: number | undefined, items: string[]) {
  const files = new MemFilesApi();
  const library = fanLibrary();
  library["Fan/process.json"] = file({
    name: "Fan",
    version: 1,
    description: "Fan out to children and join them.",
    ...(width === undefined ? {} : { childIdWidth: width }),
  });
  const s = await setup({ bundler: nodeBundler(), runStore: () => filesRunStore(files) }, library);
  const run = await s.engine.start({
    process: s.hashes.get("Fan") as string,
    actor: user,
    runId: "r1",
    parameters: { items },
  });
  for (let i = 0; i < 400 && run.snapshot()[0].status !== "completed"; i++) await tick();
  expect(run.snapshot()[0].status).toBe("completed");
  await s.history.settled("r1");
  const folders: string[] = [];
  for await (const entry of files.list(instancesFolder("r1"))) folders.push(entry.name);
  return { s, run, folders };
}

describe("childIdWidth (statewalker-fsm#243)", () => {
  it("names the children of a process that declares it with segments of that width", async () => {
    const items = Array.from({ length: 11 }, (_, i) => `i${i}`);
    const { s, run, folders } = await fan(3, items);
    const ids = items.map((_, i) => `root.${String(i + 1).padStart(3, "0")}`);
    expect(run.snapshot().map((x) => x.instance)).toEqual(["root", ...ids]);
    // The instance folders list in creation order.
    expect(folders).toEqual(["root", ...ids]);
    // A resumed run keeps them.
    const resumed = await s.another().history.restore("r1");
    expect(resumed.instances.map((x) => x.instance)).toEqual(["root", ...ids]);
  });

  it("keeps the bare numbers of today when a process declares none", async () => {
    const { run } = await fan(undefined, ["a", "b"]);
    expect(run.snapshot().map((x) => x.instance)).toEqual(["root", "root.1", "root.2"]);
  });
});
