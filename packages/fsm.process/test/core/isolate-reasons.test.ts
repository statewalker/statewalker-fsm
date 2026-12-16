// An isolated handler's context carries the visit's reasons, as the engine's own does (#342): the
// engine describes the context (describeContext) and the isolate's worker module builds it back.
import { describe, expect, it } from "vitest";
import { describeContext, shimSource } from "../../src/core/isolate.ts";

async function runIsolated(reasons: { previousReason?: string; enteredReason?: string }) {
  const prelude = [
    "class WorkerEntrypoint {}",
    "const mod = { handlers: { main: { Draft: (ctx) => {",
    "  ctx.variables.seen = { previous: ctx.previousReason ?? null, entered: ctx.enteredReason ?? null };",
    "} } } };",
  ].join("\n");
  const source = shimSource(prelude);
  const { default: Entrypoint } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
  );
  const ctx = {
    state: { key: "Draft" },
    visit: reasons.enteredReason ? 1 : 2,
    ...reasons,
    item: undefined,
    variables: {},
    now: () => 0,
  };
  const d = describeContext(ctx as never);
  const host = { call: async () => ({ value: undefined }) };
  return (await new Entrypoint().run("handler", "main", "Draft", d, host)).vars.set.seen;
}

describe("an isolated handler's context", () => {
  it("has the reason of the step that entered its first visit", async () => {
    expect(await runIsolated({ enteredReason: "no spec under docs/" })).toEqual({
      previous: null,
      entered: "no spec under docs/",
    });
  });

  it("has how its previous visit ended", async () => {
    expect(await runIsolated({ previousReason: "too short" })).toEqual({
      previous: "too short",
      entered: null,
    });
  });
});
