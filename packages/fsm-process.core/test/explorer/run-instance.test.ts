// The explorer's row of a run's instance (statewalker-root#695): a cleanup that failed for good is
// shown in the explorer's data, with its error; pending and active ones are not.
import { describe, expect, it } from "vitest";
import type { InstanceSnapshot } from "../../src/core/index.ts";
import { runInstanceOf } from "../../src/explorer/explorer.ts";

describe("an explorer's run instance", () => {
  it("lists the cleanups that failed, with their errors", () => {
    const snapshot = {
      instance: "root",
      process: "P",
      hash: "h",
      step: 2,
      status: "completed",
      machine: { path: [] },
      visits: {},
      variables: {},
      cleanups: [
        { state: "Work", visit: 1, key: "a", kind: "k", params: {}, attempts: 1, error: "x" },
        {
          state: "Work",
          visit: 1,
          key: "b",
          kind: "unlock",
          params: {},
          attempts: 3,
          error: "down",
          failed: true,
        },
      ],
    } as InstanceSnapshot;
    expect(runInstanceOf(snapshot)).toEqual({
      instance: "root",
      process: "P",
      hash: "h",
      status: "completed",
      path: [],
      failedCleanups: [{ state: "Work", visit: 1, key: "b", kind: "unlock", error: "down" }],
    });
  });
});
