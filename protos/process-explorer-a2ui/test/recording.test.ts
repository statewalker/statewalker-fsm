// PROTOTYPE tests of the recording: the explorer logs every run (layer switches included), and a
// log, saved and read back, drives a second execution through the replay layer to the same events.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { backendChannel, viewChannel } from "../src/a2ui/channel";
import { ExplorerBackend } from "../src/core/debugger/explorer-backend";
import { loadProcess } from "../src/core/engine/load";
import type { ProcessPackage } from "../src/core/engine/types";
import { compareLogs, fromJsonl, type LogLine, toJsonl } from "../src/core/recording/log";
import { createReplayLayer, Recorder } from "../src/core/recording/recorder";
import { productReport } from "../src-processes/product-report";

async function waitFor(predicate: () => unknown, what: string, ms = 8000) {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

/** A headless recorded run of level 2, to its end. */
async function record(
  pkg: ProcessPackage,
  { autopilot, replay }: { autopilot: boolean; replay?: LogLine[] },
) {
  const engine = loadProcess(pkg, { level: 2, layers: { viz: false, ui: false, autopilot } });
  const recorder = new Recorder(engine);
  if (replay)
    engine.layers.push(
      createReplayLayer({ recorder, lines: replay, intents: pkg.handlers.intents }),
    );
  recorder.start(
    { package: "product-report", level: 2, levelId: pkg.levels[2].id, title: "test", pace: 0 },
    pkg.newWorld(),
  );
  await waitFor(() => recorder.ended, "the run's end");
  return recorder.lines;
}

describe("recording", () => {
  test("the explorer records its run: header, instances, steps, decisions, layer switches, end", async () => {
    const { port1, port2 } = new MessageChannel();
    const view = viewChannel(port2);
    const backend = new ExplorerBackend(
      { "product-report": productReport },
      backendChannel(port1),
      {
        layers: { viz: false, actions: true, triggers: true, ui: true, autopilot: false },
      },
    );
    const act = (name: string, context: Record<string, unknown> = {}) =>
      view.sendAction({ action: { surfaceId: "debugger", name, context } });
    act("dbg.pace", { value: "0" });
    act("dbg.layers", { value: ["actions", "triggers", "ui", "autopilot"] });
    act("dbg.resumeAll");
    await waitFor(() => backend.log.at(-1)?.type === "end", "the log's end");

    const log = backend.log;
    assert.deepEqual(log[0], {
      ...log[0],
      type: "run",
      package: "product-report",
      layers: { viz: false, actions: true, triggers: true, ui: true, autopilot: false },
    });
    assert.ok(log.some((l) => l.type === "layer" && l.id === "autopilot" && l.on));
    assert.ok(log.some((l) => l.type === "instance" && l.id === "ProductReport"));
    assert.ok(log.some((l) => l.type === "instance" && l.id.startsWith("PartExtraction#")));
    assert.ok(log.some((l) => l.type === "action" && l.intent?.name === "approveTemplate"));
    assert.deepEqual(log.at(-1), { ...log.at(-1), type: "end", status: "done" });

    act("dbg.restart");
    await waitFor(() => backend.log.length === 2, "a new log after Restart");
    assert.equal(backend.log[0].type, "run");
    backend.dispose();
    port1.close();
    port2.close();
  });

  test("a saved log, re-executed without the autopilot, takes the same events in every instance", async () => {
    const first = await record(productReport, { autopilot: true });
    const saved = fromJsonl(toJsonl(first));
    const again = await record(productReport, { autopilot: false, replay: saved });
    assert.equal(compareLogs(first, again), undefined);
    const decisions = (lines: LogLine[]) => lines.filter((l) => l.type === "action").length;
    assert.equal(decisions(again), decisions(first));
  });
});
