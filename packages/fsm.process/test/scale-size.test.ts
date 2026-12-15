// The scale scenario's size per host (src/conformance/scale-scenarios.ts): the host's scale, or,
// in the replay-everything mode, which reloads the run at every checkpoint, the replay size
// (`REPLAY_SCALE_SIZE`, core/budgets.ts; statewalker-root#773).
import { describe, expect, it } from "vitest";
import { type Replay, scaleSize, scaleSizeOf } from "../src/conformance/index.ts";
import { CI_SCALE, REPLAY_SCALE_SIZE } from "../src/core/index.ts";

describe("scaleSizeOf", () => {
  it("is the host's scale outside the replay-everything mode", () => {
    expect(scaleSizeOf({ scale: CI_SCALE })).toEqual(scaleSize(CI_SCALE));
    expect(scaleSizeOf({})).toEqual(scaleSize(1));
  });

  it("is the replay size in the replay-everything mode, smaller than the CI size's floors", () => {
    const replay = {} as Replay;
    expect(scaleSizeOf({ scale: CI_SCALE, replay })).toEqual(REPLAY_SCALE_SIZE);
    const floors = scaleSize(0);
    expect(REPLAY_SCALE_SIZE.entries).toBeLessThan(floors.entries);
    expect(REPLAY_SCALE_SIZE.waiting).toBeLessThan(floors.waiting);
    // Still a waiting child to evict and reload, and one that ends at once.
    expect(REPLAY_SCALE_SIZE.waiting).toBeGreaterThanOrEqual(1);
    expect(REPLAY_SCALE_SIZE.children).toBeGreaterThan(REPLAY_SCALE_SIZE.waiting);
  });
});
