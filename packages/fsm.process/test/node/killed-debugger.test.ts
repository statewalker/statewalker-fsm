// A debugger's Run control and Debug session survive its host being killed (SIGKILL): another host
// opens the run through its engine API and finds them as they were (statewalker/statewalker-fsm#118).
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import { buildLibrary, type RunControlState, singleUserPolicy } from "../../src/index.ts";
import { createNodeHost, nodeBundler } from "../../src/node/index.ts";
import { bundleHost } from "./fixtures/bundle-host.ts";
import { pastKilledLease } from "./fixtures/killed-lease.ts";

const me = { kind: "person" as const, id: "me" };
const dirs: string[] = [];
// The host script, bundled once for the file: the test times the host, not esbuild.
let hostScript = "";
beforeAll(async () => {
  const scratch = await mkdtemp(join(tmpdir(), "fsm-killed-debug-bin-"));
  dirs.push(scratch);
  hostScript = await bundleHost(scratch, "debugger-host.ts");
});
afterAll(async () => {
  for (const dir of dirs) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

describe("a debugged run whose host was killed", { timeout: 60_000 }, () => {
  it("comes back paused, with its breakpoints and Debug session, on another host", async () => {
    const home = await mkdtemp(join(tmpdir(), "fsm-killed-debug-"));
    dirs.push(home);
    const built = await buildLibrary(stepsLibrary(), { bundler: nodeBundler() });
    expect(built.issues).toEqual([]);
    const publisher = await createNodeHost({ home, actor: me, policy: singleUserPolicy(me) });
    await publisher.publish(built.bundles);
    await publisher.close();

    const child = spawn(process.execPath, [hostScript, home], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let err = "";
    child.stderr.on("data", (d) => {
      err += d;
    });
    const left = await new Promise<{ control: RunControlState; session: string }>(
      (resolve, reject) => {
        let out = "";
        child.stdout.on("data", (d) => {
          out += d;
          const line = out.split("\n").find((l) => l.startsWith("{"));
          if (line && out.includes("\n")) resolve(JSON.parse(line));
        });
        child.on("exit", (code) => reject(new Error(`the host exited (${code}): ${err}`)));
      },
    );
    const exited = new Promise((r) => child.on("exit", r));
    child.kill("SIGKILL");
    await exited;

    // Another host, once the killed host's lease expired.
    await pastKilledLease();
    const next = await createNodeHost({
      home,
      actor: me,
      policy: singleUserPolicy(me),
      // Its own lease is a normal one: it finishes the run, on a runner that may be busy.
      lease: { ttl: 1_000 },
    });
    try {
      const api = next.api.as(me);
      expect((await api.open("d1")).live).toBe(true);
      const control = await api.control("d1");
      expect(control.status).toBe("paused");
      expect(control.stopped).toEqual(left.control.stopped);
      expect(control.breakpoints).toEqual(left.control.breakpoints);
      const session = await api.attach("d1");
      expect(session.id).toBe(left.session);
      expect(session.focus).toBe("root");
      expect(session.watches.map((w) => w.expression)).toEqual(["state"]);
      // Its breakpoint is armed: continuing stops on entering B.
      await api.continue("d1");
      for (let i = 0; i < 2000; i++) {
        const state = await api.control("d1");
        if (state.stopped?.breakpoint === "atB") break;
        await new Promise((r) => setTimeout(r, 5));
      }
      expect((await api.control("d1")).stopped?.breakpoint).toBe("atB");
      const run = next.runs().find((r) => r.id === "d1");
      await api.continue("d1");
      expect(await run?.handle.finished).toMatchObject({ status: "completed" });
    } finally {
      await next.close();
    }
  });
});
