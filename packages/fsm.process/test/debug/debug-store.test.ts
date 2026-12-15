// The debug store: a run's Run control and Debug sessions beside it (statewalker/statewalker-fsm#118).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup } from "../../src/conformance/api-scenarios.ts";
import { heldIn, stepsLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore, type RunFiles } from "../../src/core/index.ts";
import { debugStore } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const encoder = new TextEncoder();
const text = async (files: RunFiles, path: string) => {
  let out = "";
  for await (const bytes of files.read(path)) out += new TextDecoder().decode(bytes);
  return out;
};

describe("the debug store", () => {
  it("reads back what it wrote; a record of another layout or not JSON reads as absent", async () => {
    const { files } = filesRunStore(new MemFilesApi());
    const store = debugStore(files);
    expect(await store.readControl("r1")).toBeUndefined();
    await store.writeControl({ run: "r1", paused: true, breakpoints: [] });
    expect(await store.readControl("r1")).toEqual({
      layout: 1,
      run: "r1",
      paused: true,
      breakpoints: [],
    });
    await files.write("/debug/runs/r1/control.json", [encoder.encode('{"layout":2}')]);
    expect(await store.readControl("r1")).toBeUndefined();
    await files.write("/debug/runs/r1/control.json", [encoder.encode("{not json")]);
    expect(await store.readControl("r1")).toBeUndefined();
  });

  it("writes one file in order, the latest value winning", async () => {
    const { files } = filesRunStore(new MemFilesApi());
    const store = debugStore(files);
    const writes = [1, 2, 3, 4].map((n) =>
      store.writeControl({ run: "r1", paused: n % 2 === 0, breakpoints: [] }),
    );
    await Promise.all(writes);
    expect((await store.readControl("r1"))?.paused).toBe(true);
    expect(await text(files, "/debug/runs/r1/control.json")).toContain('"paused": true');
  });

  it("lists a run's sessions and refuses a session id that is not a file name", async () => {
    const { files } = filesRunStore(new MemFilesApi());
    const store = debugStore(files);
    const session = {
      id: "s1",
      run: "r1",
      owner: alice,
      used: 1,
      watches: ["state"],
      window: { follow: true as const, limit: 10 },
    };
    await store.writeSession(session);
    await files.write("/debug/runs/r1/sessions/other.txt", [encoder.encode("x")]);
    expect(await store.readSessions("r1")).toEqual([{ layout: 1, ...session }]);
    expect(await store.readSessions("r2")).toEqual([]);
    await expect(store.writeSession({ ...session, id: "../x" })).rejects.toThrow(RangeError);
  });
});

describe("Run control over a debug store that fails to read", () => {
  it("is read again by the next caller", async () => {
    const base = filesRunStore(new MemFilesApi());
    let failures = 1;
    // The base files, but the first look for a stored Run control fails.
    const files = new Proxy(base.files, {
      get(target, name) {
        if (name === "exists") {
          return async (path: string) => {
            if (path.endsWith("control.json") && failures > 0) {
              failures--;
              throw new Error("the store is down");
            }
            return target.exists(path);
          };
        }
        const value = Reflect.get(target, name);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const host = { bundler: nodeBundler(), runStore: () => ({ ...base, files }) };
    const { api, bundles } = await apiSetup(host, stepsLibrary());
    await api.publish(alice, bundles);
    await expect(api.start(alice, { process: "Steps", runId: "r1", paused: true })).rejects.toThrow(
      "the store is down",
    );
    const state = await heldIn(api, alice, "r1");
    expect(state.status).toBe("paused");
    await api.continue(alice, "r1");
  });
});
