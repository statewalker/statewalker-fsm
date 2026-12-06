import { describe, expect, it } from "vitest";
import { DEFINITIONS, packageOf } from "@/live/catalog";
import { Execution } from "@/live/execution";
import { compareLogs, fromJsonl, runFromLog, toJsonl } from "@/live/log";
import { resolvePath } from "@/multi/model";
import { MultiSession } from "@/multi/session";

function execute(id: string, more: { autopilot?: boolean; replay?: Execution } = {}) {
  const p = packageOf(id);
  if (!p) throw new Error(id);
  const defs = (DEFINITIONS.find((r) => r.id === id) as (typeof DEFINITIONS)[number]).defs;
  return new Execution({
    name: `test-${id}`,
    ...p,
    defs,
    autopilot: more.autopilot ?? true,
    pace: 0,
    replay: more.replay && { name: more.replay.options.name, lines: more.replay.lines },
  });
}

const toEnd = (e: Execution) =>
  new Promise<Execution>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`stalled at ${e.run.steps.at(-1)?.event}`)),
      8000,
    );
    e.onUpdate(() => {
      if (!e.ended) return;
      clearTimeout(timer);
      resolve(e);
    });
    e.resume();
  });

describe("executing a process package", () => {
  it("records every instance, step and user decision, and ends", async () => {
    const e = await toEnd(execute("def:product-report:L2"));
    const ids = Object.keys(e.run.instances);
    expect(ids[0]).toBe("ProductReport");
    expect(ids.some((i) => i.startsWith("PartExtraction#"))).toBe(true);
    expect(e.run.steps[0]).toMatchObject({ instance: "ProductReport", event: "start" });
    expect(e.run.snapshots.at(-1)?.paths.ProductReport).toEqual([]);
    expect(e.lines.some((l) => l.type === "action" && l.intent?.name === "approveTemplate")).toBe(
      true,
    );
    expect(e.lines.at(-1)).toMatchObject({ type: "end", status: "done" });
  });

  it("rebuilds the same run from its saved log", async () => {
    const e = await toEnd(execute("def:product-report:L2"));
    const run = runFromLog("log:x", "x", e.run.defs, fromJsonl(toJsonl(e.lines)));
    expect(run.steps.map((s) => [s.instance, s.event, s.to])).toEqual(
      e.run.steps.map((s) => [s.instance, s.event, s.to]),
    );
    expect(run.snapshots.at(-1)?.data.ProductReport).toEqual(
      e.run.snapshots.at(-1)?.data.ProductReport,
    );
  });

  it("re-executes a log without the autopilot and takes the same events", async () => {
    const first = await toEnd(execute("def:product-report:L2"));
    const again = await toEnd(
      execute("def:product-report:L2", { autopilot: false, replay: first }),
    );
    expect(compareLogs(first.lines, again.lines)).toBeUndefined();
    expect(again.lines.filter((l) => l.type === "action").length).toBe(
      first.lines.filter((l) => l.type === "action").length,
    );
  });

  it("without the autopilot, waits at the first user stop", async () => {
    const e = execute("def:product-report:L2", { autopilot: false });
    e.resume();
    await new Promise((r) => setTimeout(r, 300));
    expect(e.ended).toBe(false);
    expect(e.run.snapshots.at(-1)?.paths.ProductReport).toEqual([
      "TemplateGeneration",
      "ReviewTemplate",
    ]);
    expect(e.candidates("ProductReport")).toContain("templateApproved");
    e.stop();
  });

  it("is driven by the session: a step at the live edge lets one event through", async () => {
    const e = execute("def:product-report:L2");
    const s = new MultiSession([]);
    s.addLive(e);
    expect(s.state.cursor).toBe(-1);
    s.stepInto();
    await new Promise((r) => setTimeout(r, 20));
    expect(s.state.cursor).toBe(0);
    expect(s.run.steps[0].event).toBe("start");
    e.stop();
  });
});
