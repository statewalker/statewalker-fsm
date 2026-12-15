// A watched run whose handlers write files (merge gate pass 2 of statewalker-fsm#167): what the
// engine passes along with a write (its `stored` promise) never reaches a watcher, which copies
// every event it forwards.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { apiSetup } from "../../src/conformance/api-scenarios.ts";
import { counterLibrary } from "../../src/conformance/continuation-scenarios.ts";
import type { Actor } from "../../src/core/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

it("a watched run whose handler writes a file completes", async () => {
  const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };
  const { api, bundles } = await apiSetup(host, counterLibrary({ generations: 1, rounds: 2 }));
  const alice = { kind: "person", id: "alice" } as Actor;
  await api.publish(alice, bundles);
  await api.start(alice, { process: "Counter", runId: "r1", paused: true } as never);
  const events: Array<{ type: string } & Record<string, unknown>> = [];
  const watching = (async () => {
    for await (const e of api.watch(alice, "r1")) events.push(e as never);
  })();
  while (!events.some((e) => e.type === "control")) await new Promise((r) => setTimeout(r, 5));
  await api.continue(alice, "r1");
  await watching;
  const ended = events.filter((e) => e.type === "instance.ended");
  expect(ended.map((e) => [e.status, e.event])).toEqual([["completed", "done"]]);
  expect(events.filter((e) => e.type === "data.written").every((e) => !("stored" in e))).toBe(true);
});
