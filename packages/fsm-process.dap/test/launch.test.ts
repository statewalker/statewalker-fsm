// The adapter as an IDE sees it: a DAP client launches a process run through the stdio framing and
// debugs it against the engine API in the adapter's own process (statewalker-root#646).
import { afterEach, describe, expect, it } from "vitest";
import { nodeConnector } from "../src/node.ts";
import { type DapClient, type DapEvent, dapClient } from "./client.ts";
import { countProcess, stepsProcess, workspace } from "./fixtures.ts";

type Frame = { id: number; name: string; line: number; source?: { sourceReference?: number } };
type Variable = { name: string; value: string; variablesReference: number };

const cleanups: Array<() => unknown> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** A client that launched `process` from a fresh library, stopped on entry. */
async function launched(
  files: Record<string, string>,
  process: string,
  options: { breakpoints?: string[]; stopOnEntry?: boolean } = {},
): Promise<DapClient> {
  const ws = await workspace(files);
  cleanups.push(ws.remove);
  const client = dapClient(nodeConnector());
  cleanups.push(async () => {
    await client.send("disconnect", {}).catch(() => undefined);
    client.close();
  });
  const capabilities = await client.request("initialize", { adapterID: "fsm-process" });
  expect(capabilities).toMatchObject({
    supportsConfigurationDoneRequest: true,
    supportsFunctionBreakpoints: true,
    supportsDataBreakpoints: true,
    supportsStepBack: true,
  });
  await client.request("launch", {
    home: ws.home,
    library: ws.library,
    process,
    runId: "r1",
    stopOnEntry: options.stopOnEntry ?? true,
  });
  await client.event("initialized");
  if (options.breakpoints)
    await client.request("setFunctionBreakpoints", {
      breakpoints: options.breakpoints.map((name) => ({ name })),
    });
  await client.request("configurationDone");
  return client;
}

/** The stack of the stopped thread, innermost first. */
async function stack(client: DapClient, stopped: DapEvent): Promise<Frame[]> {
  const { stackFrames } = await client.request<{ stackFrames: Frame[] }>("stackTrace", {
    threadId: stopped.body?.threadId,
  });
  return stackFrames;
}

const names = (frames: Frame[]) => frames.map((f) => f.name.replace(/ #\d+$/, ""));

/** Waits for the next `stopped` event after the events received so far. */
const nextStop = (client: DapClient, from = client.events.length) =>
  client.event("stopped", () => true, from);

describe("launching a run", { timeout: 20_000 }, () => {
  it("stops on entry and shows the instance as a thread, its active states as frames", async () => {
    const client = await launched(stepsProcess(), "Steps");
    const stopped = await client.event("stopped");
    expect(stopped.body).toMatchObject({ reason: "entry", allThreadsStopped: true });
    const { threads } = await client.request<{ threads: Array<{ id: number; name: string }> }>(
      "threads",
    );
    expect(threads).toHaveLength(1);
    expect(threads[0]?.name).toContain("root");
    expect(names(await stack(client, stopped))).toEqual(["Prep", "Main", "Steps"]);
  });

  it("steps one event at a time: into, then over and out of composite states", async () => {
    const client = await launched(stepsProcess(), "Steps");
    const entry = await client.event("stopped");
    const threadId = entry.body?.threadId;
    let from = client.events.length;
    await client.request("stepIn", { threadId });
    let stopped = await nextStop(client, from);
    expect(stopped.body?.reason).toBe("step");
    expect(names(await stack(client, stopped))).toEqual(["A", "Inner", "Main", "Steps"]);
    from = client.events.length;
    await client.request("stepOut", { threadId });
    stopped = await nextStop(client, from);
    expect(names(await stack(client, stopped))).toEqual(["Final", "Main", "Steps"]);
  });

  it("stops at a function breakpoint on a state's entry, and reports which one", async () => {
    const client = await launched(stepsProcess(), "Steps", {
      breakpoints: ["state:B", "nope:x"],
    });
    const entry = await client.event("stopped");
    const from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    const stopped = await nextStop(client, from);
    expect(stopped.body).toMatchObject({ reason: "function breakpoint" });
    expect(stopped.body?.hitBreakpointIds).toHaveLength(1);
    expect(names(await stack(client, stopped))[0]).toBe("B");
  });

  it("answers each function breakpoint verified or not, with why", async () => {
    const client = await launched(stepsProcess(), "Steps");
    await client.event("stopped");
    const { breakpoints } = await client.request<{
      breakpoints: Array<{ id?: number; verified: boolean; message?: string }>;
    }>("setFunctionBreakpoints", {
      breakpoints: [
        { name: "Steps/state:B", condition: "state == 'B'", hitCondition: ">= 1" },
        { name: "event:a" },
        { name: "state:A", condition: "state ==" },
        { name: "unknown:A" },
      ],
    });
    expect(breakpoints.map((b) => b.verified)).toEqual([true, true, false, false]);
    expect(breakpoints[2]?.message).toBeTruthy();
    expect(breakpoints[3]?.message).toMatch(/kind/);
  });

  it("keeps a breakpoint's id and hit count when the IDE sends the list again (#352)", async () => {
    const client = await launched(countProcess(5), "Count", { breakpoints: ["state:Loop"] });
    const entry = await client.event("stopped");
    let from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    await nextStop(client, from);
    type Control = { breakpoints: Array<{ id: string; hits: number }> };
    const before = (await client.request<Control>("fsm/runControl")).breakpoints;
    expect(before.map((b) => b.hits)).toEqual([1]);
    // An edit in the IDE: the whole list again, with one more.
    const { breakpoints } = await client.request<{ breakpoints: Array<{ id: number }> }>(
      "setFunctionBreakpoints",
      { breakpoints: [{ name: "state:Loop" }, { name: "event:done" }] },
    );
    const after = (await client.request<Control>("fsm/runControl")).breakpoints;
    expect(after[0]).toMatchObject({ id: before[0]?.id, hits: 1 });
    expect(after[1]?.hits).toBe(0);
    from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    const stopped = await nextStop(client, from);
    expect(stopped.body?.hitBreakpointIds).toEqual([breakpoints[0]?.id]);
    expect((await client.request<Control>("fsm/runControl")).breakpoints[0]?.hits).toBe(2);
  });

  it("shows the instance's variables, and stops when one changes (a data breakpoint)", async () => {
    const client = await launched(countProcess(4), "Count");
    const entry = await client.event("stopped");
    const [top] = await stack(client, entry);
    const info = await client.request<{ dataId: string | null }>("dataBreakpointInfo", {
      name: "n",
      frameId: top?.id,
    });
    expect(info.dataId).toBeTruthy();
    const set = await client.request<{ breakpoints: Array<{ verified: boolean }> }>(
      "setDataBreakpoints",
      { breakpoints: [{ dataId: info.dataId, hitCondition: "2" }] },
    );
    expect(set.breakpoints).toEqual([expect.objectContaining({ verified: true })]);
    const from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    const stopped = await nextStop(client, from);
    expect(stopped.body?.reason).toBe("data breakpoint");
    const [frame] = await stack(client, stopped);
    const { scopes } = await client.request<{
      scopes: Array<{ name: string; variablesReference: number }>;
    }>("scopes", { frameId: frame?.id });
    expect(scopes.map((s) => s.name)).toContain("Variables");
    const ref = scopes.find((s) => s.name === "Variables")?.variablesReference;
    const { variables } = await client.request<{ variables: Variable[] }>("variables", {
      variablesReference: ref,
    });
    expect(variables).toEqual([expect.objectContaining({ name: "n", value: "2" })]);
  });

  it("evaluates a CEL expression in the frame's instance", async () => {
    const client = await launched(countProcess(4), "Count", { breakpoints: ["state:Loop"] });
    const entry = await client.event("stopped");
    const from = client.events.length;
    await client.request("continue", { threadId: entry.body?.threadId });
    const stopped = await nextStop(client, from);
    const [frame] = await stack(client, stopped);
    const result = await client.request<{ result: string }>("evaluate", {
      expression: "variables.n >= 1 && size(variables) == 1",
      frameId: frame?.id,
      context: "watch",
    });
    expect(result.result).toBe("true");
  });

  it("steps back through the recorded steps and returns to the live edge", async () => {
    const client = await launched(stepsProcess(), "Steps", { breakpoints: ["state:Final"] });
    const entry = await client.event("stopped");
    const threadId = entry.body?.threadId;
    let from = client.events.length;
    await client.request("continue", { threadId });
    let stopped = await nextStop(client, from);
    expect(names(await stack(client, stopped))[0]).toBe("Final");

    from = client.events.length;
    await client.request("stepBack", { threadId });
    stopped = await nextStop(client, from);
    expect(stopped.body?.reason).toBe("step");
    expect(names(await stack(client, stopped))[0]).toBe("B");

    from = client.events.length;
    await client.request("stepBack", { threadId });
    stopped = await nextStop(client, from);
    expect(names(await stack(client, stopped))[0]).toBe("A");

    from = client.events.length;
    await client.request("next", { threadId });
    stopped = await nextStop(client, from);
    expect(names(await stack(client, stopped))[0]).toBe("B");

    // Continue behind the live edge goes back to it, firing nothing.
    from = client.events.length;
    await client.request("continue", { threadId });
    stopped = await nextStop(client, from);
    expect(names(await stack(client, stopped))[0]).toBe("Final");
    const control = await client.request<{ status: string }>("fsm/runControl");
    expect(control.status).toBe("paused");
  });

  it("goes back to the step where a breakpoint's state was entered (reverseContinue)", async () => {
    const client = await launched(stepsProcess(), "Steps", { breakpoints: ["state:Final"] });
    const entry = await client.event("stopped");
    const threadId = entry.body?.threadId;
    let from = client.events.length;
    await client.request("continue", { threadId });
    await nextStop(client, from);
    await client.request("setFunctionBreakpoints", {
      breakpoints: [{ name: "state:Final" }, { name: "state:A" }],
    });
    from = client.events.length;
    await client.request("reverseContinue", { threadId });
    const stopped = await nextStop(client, from);
    expect(stopped.body?.reason).toBe("function breakpoint");
    expect(names(await stack(client, stopped))[0]).toBe("A");
  });

  it("ends the session when the run ends", async () => {
    const client = await launched(stepsProcess(), "Steps", { stopOnEntry: false });
    const exited = await client.event("exited");
    expect(exited.body).toEqual({ exitCode: 0 });
    await client.event("terminated");
  });

  it("shows the process chart as the frames' source, each frame on its state's line", async () => {
    const client = await launched(stepsProcess(), "Steps");
    const stopped = await client.event("stopped");
    const frames = await stack(client, stopped);
    const ref = frames[0]?.source?.sourceReference;
    expect(ref).toBeGreaterThan(0);
    const { content } = await client.request<{ content: string }>("source", {
      sourceReference: ref,
    });
    const lines = content.split("\n");
    for (const frame of frames) {
      const name = frame.name.replace(/ #\d+$/, "");
      expect(lines[frame.line - 1]).toContain(`"key": "${name}"`);
    }
  });

  it("forces an event through a custom request", async () => {
    const client = await launched(stepsProcess(), "Steps");
    const entry = await client.event("stopped");
    const forced = await client.request<{ committed: boolean }>("fsm/force", {
      event: "fin",
      threadId: entry.body?.threadId,
    });
    expect(forced.committed).toBe(true);
    await client.event("terminated");
  });

  it("refuses a launch without a process", async () => {
    const client = dapClient(nodeConnector());
    cleanups.push(() => client.close());
    await client.request("initialize", { adapterID: "fsm-process" });
    const response = await client.send("launch", {});
    expect(response.success).toBe(false);
    expect(response.message).toMatch(/process/);
  });
});
