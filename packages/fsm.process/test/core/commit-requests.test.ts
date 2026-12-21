// `commit: "on-write"` on a pattern entry (statewalker-fsm#428): a write to any file it matches
// asks for a run commit.
import { describe, expect, it } from "vitest";
import { CommitRequests } from "../../src/core/commit-requests.ts";
import type { ProcessState } from "../../src/definitions/index.ts";

const chart: ProcessState = {
  key: "P",
  states: [
    {
      key: "Split",
      outputs: { files: [{ path: "issues/*.md", commit: "on-write" }, { path: "plan.md" }] },
    },
  ],
};

describe("CommitRequests, a pattern entry", () => {
  it("asks for a commit when a matching file is written, not for another file", () => {
    const requests = new CommitRequests(chart);
    requests.wrote("plan.md", "p");
    requests.wrote("issues/deep/1.md", "x");
    expect(requests.take()).toBe(false);
    requests.wrote("issues/01-a.md", "A");
    expect(requests.take()).toBe(true);
    requests.wrote("issues/01-a.md", "A");
    expect(requests.take()).toBe(false);
    requests.wrote("issues/02-b.md", "B");
    expect(requests.take()).toBe(true);
  });
});
