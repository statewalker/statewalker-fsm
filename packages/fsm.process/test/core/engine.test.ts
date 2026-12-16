import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  createEngine,
  filesRunStore,
  importLoader,
  manualClock,
  type Ports,
  singleUserPolicy,
} from "../../src/core/index.ts";

function ports(): Ports {
  return {
    runStore: filesRunStore(new MemFilesApi()),
    clock: manualClock(0),
    loader: importLoader(async () => undefined),
    policy: singleUserPolicy(),
  };
}

describe("createEngine", () => {
  for (const name of ["runStore", "clock", "loader", "policy"] as const) {
    it(`refuses to start without the ${name} port`, () => {
      const given: Partial<Ports> = ports();
      delete given[name];
      expect(() => createEngine(given as Ports)).toThrow(name);
    });
  }

  it("starts with the four required ports", () => {
    expect(createEngine(ports()).bus).toBeDefined();
  });
});
