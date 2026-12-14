// A long run spread over a Durable Object's events (statewalker-fsm#226): with a slice of a few
// commits, a run object carries one slice per event, then asks for its alarm and goes on in the
// alarm's event; a run that loops longer than a slice completes with no request between, and
// completes too when a new object is loaded over the same storage in the middle (eviction).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { shapeLibrary } from "../../src/conformance/scale-harness.ts";
import { buildLibrary, connectEngineApi, type ProcessBundle } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";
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

const status = async (run: string) =>
  (await workerd.call<{ status: string }>(`/runs/${run}/status`)).status;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Waits without a request to the object (each request is an event, which begins a slice). */
async function completes(run: string) {
  for (let ms = 250; ms <= 8_000; ms *= 2) {
    await wait(ms);
    if ((await status(run)) !== "running") break;
  }
  return status(run);
}

describe("a run longer than a slice, in a run object", { timeout: 60_000 }, () => {
  it("stops after its start's slice and completes over the object's alarms", async () => {
    await workerd.call("/runs/sliced/start", {
      process: "L0",
      parameters: { ...parameters, rounds: ROUNDS },
    });
    // The start's event carried one slice: the run is far from done.
    expect(await status("sliced")).toBe("running");
    expect(await completes("sliced")).toBe("completed");
  });

  it("completes when a new object is loaded over its storage in the middle", async () => {
    await workerd.call("/runs/reloaded/start", {
      process: "L0",
      parameters: { ...parameters, rounds: ROUNDS },
    });
    // A new object over the same state (an eviction): it resumes the run from its storage.
    const again = await workerd.call<{ status: string }>("/runs/reloaded/rehydrate");
    expect(again.status).toBe("running");
    expect(await completes("reloaded")).toBe("completed");
  });
});

describe("a run longer than a slice, in an engine object", { timeout: 60_000 }, () => {
  it("completes over the object's alarms after the one message that started it", async () => {
    const connection = await connectChannels(await webSocketTo(workerd, "/engine/sliced/connect"));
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
