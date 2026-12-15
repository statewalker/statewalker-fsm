// A run written by the engine of layout 1 (before statewalker-fsm#243) is read as that engine read
// it, and resumes: `fixtures/layout1-run.json` holds its files and what that engine read of them.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup } from "../../src/conformance/engine-scenarios.ts";
import {
  dataPath,
  filesRunStore,
  jobStore,
  RUN_RECORD,
  runFilePath,
  snapshotPath,
} from "../../src/core/index.ts";
import { LAYOUT_VERSION } from "../../src/history/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { HOLD_RUN, holdLibrary } from "./fixtures/layout1-library.ts";
import fixture from "./fixtures/layout1-run.json" with { type: "json" };

const tick = () => new Promise((r) => setTimeout(r, 5));
const text = (s: string) => new TextEncoder().encode(s);

async function load() {
  const files = new MemFilesApi();
  for (const [path, base64] of Object.entries(fixture.files)) {
    await files.write(path, [new Uint8Array(Buffer.from(base64, "base64"))]);
  }
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(files) },
    holdLibrary(),
  );
  return { files, s };
}

async function read(files: MemFilesApi, path: string) {
  const chunks: Uint8Array[] = [];
  for await (const c of files.read(path)) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

describe("a layout 1 run (statewalker-fsm#243)", () => {
  it("reads as the layout 1 engine read it: history page, restored state, job records", async () => {
    const { s } = await load();
    expect(JSON.parse(JSON.stringify(await s.history.page(HOLD_RUN)))).toEqual(
      fixture.expected.page,
    );
    expect(JSON.parse(JSON.stringify(await s.history.restore(HOLD_RUN)))).toEqual(
      fixture.expected.restored,
    );
    for (const [instance] of fixture.expected.snapshot) {
      // The same records; their version is the stored one's, which the decoder does not keep.
      const unversioned = (records: unknown) =>
        (records as { version: number }[]).map(({ version: _v, ...r }) => r);
      const jobs = await jobStore(s.runStore.files, HOLD_RUN, instance as string).list();
      expect(unversioned(JSON.parse(JSON.stringify(jobs)))).toEqual(
        unversioned((fixture.expected.jobs as Record<string, unknown>)[instance as string]),
      );
    }
  });

  it("resumes and ends; what it writes from then on is the current layout", async () => {
    const { files, s } = await load();
    const run = await s.history.resume(HOLD_RUN);
    // Moved to the current layout before anything of it is written: an older engine refuses it.
    expect(JSON.parse(await read(files, runFilePath(HOLD_RUN, RUN_RECORD))).layout).toBe(
      LAYOUT_VERSION,
    );
    expect(run.snapshot().map((x) => [x.instance, x.status, x.machine.path.join("/")])).toEqual(
      fixture.expected.snapshot,
    );
    await files.write(runFilePath(HOLD_RUN, dataPath("root", "go.txt")), [text("go")]);
    await run.notify(["file:/go.txt"], { instance: "root" });
    for (let i = 0; i < 200 && run.snapshot()[0].status !== "completed"; i++) await tick();
    expect(run.snapshot()[0].status).toBe("completed");
    await s.history.settled(HOLD_RUN);
    expect(JSON.parse(await read(files, runFilePath(HOLD_RUN, RUN_RECORD))).layout).toBe(
      LAYOUT_VERSION,
    );
    // The root's snapshot is written again, without its instance (its folder names it).
    expect(
      JSON.parse(await read(files, runFilePath(HOLD_RUN, snapshotPath("root")))),
    ).not.toHaveProperty("instance");
    // The whole history still reads, old lines and new.
    const page = await s.another().history.page(HOLD_RUN);
    expect(page.entries.slice(0, fixture.expected.page.entries.length).map((e) => e.stamp)).toEqual(
      fixture.expected.page.entries.map((e) => e.stamp),
    );
    expect(page.entries.at(-1)).toMatchObject({ type: "end", instance: "root" });
    expect(page.entries.every((e) => typeof e.instance === "string")).toBe(true);
  });
});
