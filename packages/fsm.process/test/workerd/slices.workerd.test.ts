// A long run spread over a Durable Object's events (statewalker-fsm#226): with a slice of a few
// commits, a run object carries one slice per event, then asks for its alarm and goes on in the
// alarm's event; a run that loops longer than a slice completes with no request between, and
// completes too when a new object is loaded over the same storage in the middle (eviction).

import { ClientStub } from "@statewalker/webrun-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { shapeLibrary } from "../../src/conformance/scale-harness.ts";
import { buildLibrary, connectEngineApi, type ProcessBundle } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

const SLICE = { commits: 3, ms: 60_000 };
const ROUNDS = 12;
const parameters = { index: 0, width: 1, leaves: 0, waiting: 0, files: 0, fileBytes: 0 };

let workerd: Workerd;
beforeAll(async () => {
  const built = await buildLibrary(shapeLibrary(0), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  workerd = await startWorkerd({ slice: SLICE, library: built.bundles });
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(() => workerd?.dispose());

// A test's run and object, named with its attempt: the budget's retry starts a new run, not the
// one its first attempt left (statewalker/statewalker-fsm#354).
const named = (name: string) => (testAttempt() === 0 ? name : `${name}-${testAttempt()}`);
const status = async (run: string) =>
  (await workerd.call<{ status: string }>(`/runs/${run}/status`)).status;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** The run's status in the run directory's index, which its object tells of its changes. */
const indexed = async (run: string) =>
  (await workerd.call<Array<{ run: string; status: string }>>("/directory/runs", {})).find(
    (entry) => entry.run === run,
  )?.status;
/**
 * Waits for the run's end without a request to its object (each request is an event, which
 * begins a slice): it reads the run directory's index instead, so the end is seen within ms of
 * the object's telling, not at the next of a few doubling waits (#354).
 */
async function completes(run: string) {
  const end = Date.now() + 15_000;
  for (let now = await indexed(run); now === undefined || now === "running"; ) {
    if (Date.now() > end) break;
    await wait(20);
    now = await indexed(run);
  }
  return status(run);
}

describe("a run longer than a slice, in a run object", { timeout: 60_000 }, () => {
  it("stops after its start's slice and completes over the object's alarms", async () => {
    const run = named("sliced");
    // Held, so the alarms cannot end the run before the test reads it.
    await workerd.call(`/runs/${run}/hold-alarms`);
    await workerd.call(`/runs/${run}/start`, {
      process: "L0",
      parameters: { ...parameters, rounds: ROUNDS },
    });
    // The start's event carried one slice: the run is far from done.
    expect(await status(run)).toBe("running");
    await workerd.call(`/runs/${run}/release-alarms`);
    expect(await completes(run)).toBe("completed");
  });

  it("completes when a new object is loaded over its storage in the middle", async () => {
    const run = named("reloaded");
    // The object's alarms are held, so the run is still in its middle when the new object loads
    // it, however long this test takes to ask (under load the alarms could finish the run first).
    await workerd.call(`/runs/${run}/hold-alarms`);
    await workerd.call(`/runs/${run}/start`, {
      process: "L0",
      parameters: { ...parameters, rounds: ROUNDS },
    });
    // Longer than the alarms would take to end the run.
    await wait(500);
    // A new object over the same state (an eviction): it resumes the run from its storage.
    const again = await workerd.call<{ status: string }>(`/runs/${run}/rehydrate`);
    expect(again.status).toBe("running");
    await workerd.call(`/runs/${run}/release-alarms`);
    expect(await completes(run)).toBe("completed");
  });
});

describe("a run longer than a slice, in an engine object", { timeout: 60_000 }, () => {
  it("completes over the object's alarms after the one message that started it", async () => {
    const connection = await connectChannels(
      await webSocketTo(workerd, `/engine/${named("sliced")}/connect`),
    );
    const api = connectEngineApi(await connection.open("api"));
    await api.start({ process: "L0", runId: "e1", parameters: { ...parameters, rounds: ROUNDS } });
    // The explorer's model is pushed by the object: reading it sends no message (no event).
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    const statusOf = () =>
      (
        (explorer.model("runs") as { runs?: Array<{ run: string; status: string }> }).runs ?? []
      ).find((r) => r.run === "e1")?.status;
    for (let i = 0; i < 400 && statusOf() !== "completed"; i++) await wait(20);
    expect(statusOf()).toBe("completed");
    await connection.close();
  });
});
