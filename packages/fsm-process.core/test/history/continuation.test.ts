// A continuation whose start is refused (statewalker-root#664; merge gate pass 1 of
// statewalker-fsm#167): the run still ends completed and leaves the engine; its `continuedAs`
// stays as written, and the refusal is logged.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { counterLibrary } from "../../src/conformance/continuation-scenarios.ts";
import { setup, user } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

it("a run whose continuation cannot start still ends, and says why in its log", async () => {
  const s = await setup(
    { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) },
    counterLibrary({ generations: 2, rounds: 2 }),
  );
  const hash = s.hashes.get("Counter") as string;
  // An unrelated run takes the continuation's id first.
  const other = await s.engine.start({
    process: hash,
    actor: user,
    runId: "c.2",
    parameters: { generation: 2 },
  });
  await other.finished;
  await s.history.settled("c.2");
  const logged: string[] = [];
  s.engine.bus.on("log", ({ run, message }) => {
    if (run === "c") logged.push(message);
  });
  const first = await s.engine.start({ process: hash, actor: user, runId: "c" });
  expect(await first.finished).toEqual({ status: "completed", event: "more" });
  await s.history.settled("c");
  expect(s.engine.handle("c")).toBeUndefined();
  const record = await s.history.record("c");
  expect(record).toMatchObject({ status: "completed", continuedAs: "c.2" });
  expect(logged.some((m) => m.includes("c.2"))).toBe(true);
  await expect(s.history.continuation("c")).rejects.toThrow(/does not continue/);
});
