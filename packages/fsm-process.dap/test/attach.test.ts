// Attaching to a run that exists: on an engine server over its WebSocket (the engine API's `api`
// channel), and a stopped run of a home, opened in the adapter's process (statewalker-root#646).

import { buildLibrary, debugStore, singleUserPolicy } from "@statewalker/fsm-process.core";
import {
  createNodeHost,
  type NodeHost,
  nodeBundler,
  nodeRunStore,
  readLibrary,
  serveEngine,
} from "@statewalker/fsm-process.core/node";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocketServer } from "ws";
import { nodeConnector } from "../src/node.ts";
import { type DapClient, dapClient } from "./client.ts";
import { stepsProcess, workspace } from "./fixtures.ts";

const me = { kind: "person" as const, id: "user" };
const cleanups: Array<() => unknown> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** A home with `Steps` published, and a host over it. */
async function hostWithSteps(): Promise<{ host: NodeHost; home: string }> {
  const ws = await workspace(stepsProcess());
  cleanups.push(ws.remove);
  const host = await createNodeHost({ home: ws.home, actor: me, policy: singleUserPolicy(me) });
  cleanups.push(() => host.close());
  const built = await buildLibrary(await readLibrary(ws.library), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await host.publish(built.bundles);
  return { host, home: ws.home };
}

async function attached(args: Record<string, unknown>): Promise<DapClient> {
  const client = dapClient(nodeConnector({ actor: me }));
  cleanups.push(() => client.close());
  await client.request("initialize", { adapterID: "fsm-process" });
  await client.request("attach", args);
  await client.event("initialized");
  return client;
}

describe("attaching to a run", { timeout: 20_000 }, () => {
  it("debugs a run of an engine server over its WebSocket, and resumes it on disconnect", async () => {
    const { host } = await hostWithSteps();
    const server = await serveEngine({
      host,
      port: 0,
      webSockets: new WebSocketServer({ noServer: true }),
    });
    cleanups.push(() => server.close());
    const api = host.api.as(me);
    await api.start({ process: "Steps", runId: "w1", paused: true });

    const client = await attached({
      engine: new URL("connect", server.url).href.replace(/^http/, "ws"),
      run: "w1",
    });
    await client.request("setFunctionBreakpoints", { breakpoints: [{ name: "state:B" }] });
    await client.request("configurationDone");
    const entry = await client.event("stopped");
    expect(entry.body?.reason).toBe("entry");
    // Another debugger's breakpoint stays when this one sets its own.
    const before = (await api.control("w1")).breakpoints;
    expect(before).toHaveLength(1);
    await api.setBreakpoints("w1", [...before, { id: "theirs", kind: "state", state: "Final" }]);
    await client.request("setFunctionBreakpoints", { breakpoints: [{ name: "state:B" }] });
    expect((await api.control("w1")).breakpoints.map((b) => b.id)).toContain("theirs");

    const from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    const stopped = await client.event("stopped", () => true, from);
    expect(stopped.body?.reason).toBe("function breakpoint");

    await client.request("disconnect", {});
    const after = await api.control("w1");
    expect(after.breakpoints.map((b) => b.id)).toEqual(["theirs"]);
    // Resumed: it runs on to the other debugger's breakpoint.
    for (let i = 0; i < 400; i++) {
      const control = await api.control("w1");
      if (control.stopped?.breakpoint === "theirs") break;
      await new Promise((r) => setTimeout(r, 5));
    }
    expect((await api.control("w1")).stopped?.breakpoint).toBe("theirs");
  });

  it("opens a stopped run of a home in the adapter's process", async () => {
    const { host, home } = await hostWithSteps();
    const api = host.api.as(me);
    await api.start({ process: "Steps", runId: "h1", paused: true });
    await host.close();

    const client = await attached({ home, run: "h1" });
    await client.request("configurationDone");
    const stopped = await client.event("stopped");
    const { stackFrames } = await client.request<{ stackFrames: Array<{ name: string }> }>(
      "stackTrace",
      { threadId: stopped.body?.threadId },
    );
    expect(stackFrames[0]?.name).toMatch(/^Prep/);
  });

  it("opens a stopped run that was left running paused, so nothing commits before the IDE's breakpoints", async () => {
    const { host, home } = await hostWithSteps();
    const api = host.api.as(me);
    await api.start({ process: "Steps", runId: "h2", paused: true });
    await host.close();
    // Its debugger had let it run: its stored Run control is not paused.
    const store = debugStore(nodeRunStore(home).files);
    const stored = await store.readControl("h2");
    if (!stored) throw new Error("no stored control");
    const { layout: _, stopped: __, ...rest } = stored;
    await store.writeControl({ ...rest, paused: false });

    const client = await attached({ home, run: "h2" });
    await new Promise((r) => setTimeout(r, 200));
    await client.request("configurationDone");
    const stopped = await client.event("stopped");
    const { stackFrames } = await client.request<{ stackFrames: Array<{ name: string }> }>(
      "stackTrace",
      { threadId: stopped.body?.threadId },
    );
    expect(stackFrames[0]?.name).toMatch(/^Prep/);
  });

  it("refuses an engine it cannot reach", async () => {
    const client = dapClient(nodeConnector({ actor: me }));
    cleanups.push(() => client.close());
    await client.request("initialize", { adapterID: "fsm-process" });
    const response = await client.send("attach", { engine: "ws://127.0.0.1:1/connect", run: "x" });
    expect(response.success).toBe(false);
    expect(response.message).toMatch(/cannot connect/);
  });
});
