// The apps' workerd hosts as the runtimes bundle them (statewalker/statewalker-fsm#392): run
// objects by default (workerd/runs-host.ts), the engine object (workerd/host.ts) as the second
// shape, the one CellB runs.
import { describe, expect, it } from "vitest";
import { bundleHost, ENGINE_HOST } from "./host-bundle.ts";

describe("the apps' workerd host bundled", () => {
  it("is the host of run objects by default: the run directory and the run's object", async () => {
    const script = await bundleHost();
    expect(script).toMatch(/\b(class|var) FsmDirectory\b/);
    expect(script).toMatch(/\b(class|var) FsmRun\b/);
    expect(script).not.toMatch(/\b(class|var) FsmEngine\b/);
  }, 60_000);

  it("is the engine object's host when named (CellB's shape)", async () => {
    const script = await bundleHost(ENGINE_HOST);
    expect(script).toMatch(/\b(class|var) FsmEngine\b/);
    expect(script).not.toMatch(/\b(class|var) FsmDirectory\b/);
  }, 60_000);
});
