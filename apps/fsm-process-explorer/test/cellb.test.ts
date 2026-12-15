// The cellb runtime's process (test/cellb.ts), where CellB is (statewalker/statewalker-root#777);
// skipped elsewhere, as this repository's CI is.
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, inject, it } from "vitest";
import { WebSocket } from "ws";
import {
  buildCellbProject,
  type CellbProcess,
  cachedCellbProject,
  cellbEntry,
  prepareServedCellb,
  servedCellb,
  startCellb,
} from "./cellb.ts";
import { buildTab } from "./cellb-browser.ts";
import { prebuildCellb } from "./cellb-prebuild.ts";
import scaleSetup from "./global-setup-scale.ts";
import { bundleHost } from "./host-bundle.ts";
import { RUNTIMES } from "./runtime-names.ts";
import { SEED_HOST } from "./scale/seed-host-entry.ts";

const entry = cellbEntry();
/** A host Worker binding what the apps' host binds: "host" to a request, a socket to an upgrade. */
const HOST = `export class FsmEngine { fetch() { return new Response("engine"); } }
export default {
  fetch(request) {
    if (request.headers.get("upgrade") !== "websocket") return new Response("host");
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    return new Response(null, { status: 101, webSocket: client });
  },
};`;

let folders: string[] = [];
let cellb: CellbProcess | undefined;
afterEach(async () => {
  await cellb?.close();
  for (const dir of folders) await rm(dir, { recursive: true, force: true });
  folders = [];
});

const folder = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-cellb-test-"));
  folders.push(dir);
  return dir;
};

describe.skipIf(!entry)("the cellb runtime's process", () => {
  it("serves after two restarts in flight, a connection opened then left open", async () => {
    const project = await buildCellbProject(entry as string, await folder(), HOST);
    cellb = await startCellb({ entry: entry as string, project, data: await folder(), port: 0 });
    const order: number[] = [];
    await Promise.all([
      cellb.restart().then(() => order.push(1)),
      cellb.restart().then(() => order.push(2)),
    ]);
    expect(order).toEqual([1, 2]);
    expect(await (await fetch(`http://127.0.0.1:${cellb.port}/`)).text()).toBe("host");
    // A connection opened once both resolved is not ended by a restart still under way.
    const socket = new WebSocket(`ws://127.0.0.1:${cellb.port}/connect`);
    await new Promise((resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    });
    let closed = false;
    socket.once("close", () => {
      closed = true;
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(closed).toBe(false);
    socket.close();
  });

  it("serves from a process started ahead, each with its own data, removed on close", async () => {
    const project = await buildCellbProject(entry as string, await folder(), HOST);
    await prepareServedCellb(entry as string, project);
    const first = await servedCellb(entry as string, project);
    const second = await servedCellb(entry as string, project);
    try {
      expect(second.port).not.toBe(first.port);
      expect(second.data).not.toBe(first.data);
      for (const served of [first, second]) {
        expect(await (await fetch(`http://127.0.0.1:${served.port}/`)).text()).toBe("host");
      }
    } finally {
      await first.close();
      await second.close();
    }
    expect(existsSync(first.data)).toBe(false);
    expect(existsSync(second.data)).toBe(false);
  });

  it("ends the spare process and removes its data when the test process ends", async () => {
    const project = await buildCellbProject(entry as string, await folder(), HOST);
    // A test process of its own: takes a served project (a spare is then started for the next
    // one), prints the spare's process id and data folder once it runs, then is killed, as
    // Vitest ends its workers: no exit hook of its own runs.
    const script = `
      const { servedCellb, spareCellb } = await import(${JSON.stringify(new URL("./cellb.ts", import.meta.url).href)});
      const served = await servedCellb(${JSON.stringify(entry)}, ${JSON.stringify(project)});
      await served.close();
      const spare = await spareCellb();
      console.log(JSON.stringify({ pid: spare.pid, data: spare.data }));
      process.kill(process.pid, "SIGKILL");`;
    const stdout = await new Promise<string>((done) =>
      execFile(
        process.execPath,
        ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", script],
        (_error, out) => done(String(out)),
      ),
    );
    const spare = JSON.parse(stdout.trim().split("\n").at(-1) as string) as {
      pid: number;
      data: string;
    };
    // Ended: gone, or a zombie its new parent has not reaped yet (Linux's /proc says which).
    const alive = () => {
      try {
        process.kill(spare.pid, 0);
      } catch {
        return false;
      }
      try {
        return !/^\d+ \(.*\) Z /.test(readFileSync(`/proc/${spare.pid}/stat`, "utf8"));
      } catch {
        return true;
      }
    };
    for (let i = 0; i < 50 && alive(); i++) await new Promise((r) => setTimeout(r, 20));
    expect(alive()).toBe(false);
    expect(existsSync(spare.data)).toBe(false);
  });

  it("builds in the run's folder, which the run's global setup removes (statewalker/statewalker-fsm#322)", async () => {
    // The global setup's teardown runs in Vitest's main process; a test process's exit hook does
    // not run, since Vitest ends its workers by a signal.
    const run = inject("cellbRun");
    expect(run).toBeTypeOf("string");
    const project = await buildCellbProject(entry as string, await folder(), HOST);
    expect(project.startsWith(`${run}/`)).toBe(true);
    expect((await buildTab(entry as string)).startsWith(`${run}/`)).toBe(true);
  });

  it("makes the run's folder in the global setup and removes it, with what is in it, in its teardown", async () => {
    let provided: string | undefined;
    const project = {
      config: { watch: true },
      provide: (key: string, value: string) => {
        if (key === "cellbRun") provided = value;
      },
    };
    const teardown = await prebuildCellb(project as never, await folder());
    expect(provided && existsSync(provided)).toBe(true);
    writeFileSync(join(provided as string, "left"), "");
    await teardown();
    expect(existsSync(provided as string)).toBe(false);
  });

  it("makes and removes the run's folder in the scale runs' global setup too", async () => {
    // Both apps' vitest.scale.config.ts name it.
    for (const setup of [scaleSetup]) {
      let provided: string | undefined;
      const project = {
        config: { watch: false },
        provide: (key: string, value: string) => {
          if (key === "cellbRun") provided = value;
        },
      };
      const teardown = await setup(project as never);
      expect(provided && existsSync(provided)).toBe(true);
      await teardown();
      expect(existsSync(provided as string)).toBe(false);
    }
  });

  // The run's cache: there only where a CellB runtime runs, out of watch mode (cellb-prebuild.ts).
  const cache = inject("cellbCache");

  it.skipIf(!cache)(
    "finds the seeding host bundled in the run's cache (statewalker/statewalker-fsm#329)",
    async () => {
      // The CI-scale suites start their runtime over it in their setup: bundling it there took
      // 0.6 s of a 3 s limit.
      const started = performance.now();
      const script = await bundleHost(SEED_HOST, cache);
      expect(performance.now() - started).toBeLessThan(100);
      expect(script).toContain("__seed");
    },
  );

  it.runIf(cache && RUNTIMES.includes("cellb-browser"))(
    "finds cellb-browser's tab files bundled in the run's cache",
    async () => {
      const started = performance.now();
      const tab = await buildTab(entry as string, cache);
      expect(performance.now() - started).toBeLessThan(100);
      expect(tab.startsWith(`${cache}/`)).toBe(true);
    },
  );

  it("builds a project into the run's cache once, reused by every later build of it", async () => {
    const cache = await folder();
    const app = await folder();
    const built = await cachedCellbProject(cache, entry as string, app, HOST);
    expect(built.startsWith(cache)).toBe(true);
    writeFileSync(join(built, "seen"), "");
    expect(await cachedCellbProject(cache, entry as string, app, HOST)).toBe(built);
    expect(existsSync(join(built, "seen"))).toBe(true);
    // Another host script is another project.
    const other = await cachedCellbProject(cache, entry as string, app, `${HOST}\n// other`);
    expect(other).not.toBe(built);
  });
});
