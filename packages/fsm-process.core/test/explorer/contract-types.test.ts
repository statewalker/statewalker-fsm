// The explorer's contract names the engine's own types, so renderers never redefine them
// (statewalker/statewalker-root#669: one definition per contract). Checked by the typecheck.
import { describe, expectTypeOf, it } from "vitest";
import type {
  ExplorerModels,
  HistoryEntry,
  ProcessState,
  VariableChanges,
} from "../../src/index.ts";

describe("the explorer contract's types", () => {
  it("a run's charts are process charts", () => {
    expectTypeOf<ExplorerModels["run"]["charts"]>().toEqualTypeOf<Record<string, ProcessState>>();
  });

  it("a history entry's variable changes are the engine's VariableChanges", () => {
    expectTypeOf<Extract<HistoryEntry, { type: "write" }>["variables"]>().toEqualTypeOf<
      VariableChanges | undefined
    >();
  });
});
