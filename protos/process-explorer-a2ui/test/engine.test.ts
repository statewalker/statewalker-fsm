// biome-ignore-all lint/suspicious/noExplicitAny: test handlers use the open-ended scope
// biome-ignore-all lint/correctness/noComponentHookFactories: PascalCase keys here are state keys, not components
// biome-ignore-all lint/style/noNonNullAssertion: the runs exist once started
// PROTOTYPE tests of the generic engine and its layers, on a tiny process unrelated to reports.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { workspaceView } from "../src/core/debugger/views";
import { loadProcess, runToEnd, uiLayerOf } from "../src/core/engine/load";
import type { ProcessEngine, Run } from "../src/core/engine/runtime";
import { eventLabelOf, humanize, stateLabelOf } from "../src/core/engine/runtime";
import type { Level, ProcessPackage } from "../src/core/engine/types";

const tinyLevel: Level = {
  id: "T",
  name: "tiny",
  note: "",
  root: {
    key: "Order",
    transitions: [
      ["", "*", "Pick"],
      ["Pick", "picked", "Pay"],
      ["Pay", "paid", "Ship"],
      ["Ship", "shipped", ""],
    ],
    states: [
      {
        key: "Pick",
        events: { picked: { source: "tool", condition: "at least one item is chosen" } },
      },
      {
        key: "Pay",
        actor: "user",
        events: { paid: { source: "user", condition: "the user pays" } },
      },
      {
        key: "Ship",
        process: "Pack",
        events: { shipped: { source: "child", condition: "every item is packed" } },
      },
    ],
  },
  processes: {
    Pack: {
      key: "Pack",
      transitions: [
        ["", "*", "Wrap"],
        ["Wrap", "wrapped", ""],
      ],
      states: [{ key: "Wrap" }],
    },
  },
};

const tiny: ProcessPackage = {
  title: "Tiny",
  question: "",
  levels: [tinyLevel],
  newWorld: () => ({ items: [], paid: false, boxes: [] }),
  createServices: () => ({}),
  handlers: {
    actions: () => ({
      Pick: async (s) => {
        s.world.items.push("book", "pen");
        return { items: s.world.items.length };
      },
      Ship: async (s) => ({
        packed: (await s.await(s.spawn("Pack", s.world.items, (i: string) => i))).length,
      }),
      Wrap: async (s) => {
        s.world.boxes.push(s.item);
        return { item: s.item };
      },
    }),
    triggers: {
      Pick: (sig) =>
        sig.type === "done" && sig.result.items
          ? { event: "picked", facts: sig.result }
          : undefined,
      Pay: (sig) =>
        sig.type === "intent" && sig.name === "pay"
          ? { event: "paid", facts: sig.result.facts }
          : undefined,
      Ship: (sig) => (sig.type === "done" ? { event: "shipped", facts: sig.result } : undefined),
      Wrap: (sig) => (sig.type === "done" ? { event: "wrapped" } : undefined),
    },
    ui: { Pay: [{ title: "Pay", stop: true, render: () => ({ component: "Text", text: "" }) }] },
    intents: {
      pay: (w) => {
        w.paid = true;
        return { facts: { paid: true } };
      },
    },
    autopilot: { Pay: ({ act }) => act("pay") },
  },
};

async function waitFor(predicate: () => unknown, what: string, ms = 2000) {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 2));
  }
}
/** Start in debug mode, as the explorer does. */
const startPaused = (layers: Record<string, boolean>) => {
  const engine = loadProcess(tiny, { layers });
  engine.pause();
  engine.start(tiny.newWorld());
  return engine;
};
const start = (layers: Record<string, boolean>) => {
  const engine = loadProcess(tiny, { layers });
  engine.start(tiny.newWorld());
  return engine;
};
const leaf = (e: ProcessEngine) => e.root!.leaf?.key;
const events = (run: Run) =>
  run.log.filter((l) => l.kind === "event").map((l) => l.proposal!.event);
const OFF = { viz: false, actions: false, triggers: false, ui: false, autopilot: false };
const APP = { ...OFF, actions: true, triggers: true, ui: true, autopilot: true };

describe("generic engine", () => {
  test("actions + triggers + autopilot run the whole process, workers included", async () => {
    const e = await runToEnd(tiny, { layers: { autopilot: true } });
    assert.deepEqual(events(e.root!), ["picked", "paid", "shipped"]);
    assert.deepEqual(e.world.boxes, ["book", "pen"]);
    assert.equal(e.root!.children.length, 2);
  });

  test("actions without triggers: the work is done, no event fires", async () => {
    const e = start({ ...OFF, actions: true });
    await waitFor(() => e.root!.log.some((l) => l.kind === "signal"), "the done signal");
    assert.deepEqual(e.world.items, ["book", "pen"]);
    assert.equal(leaf(e), "Pick");
    e.setLayer("triggers", true); // replays the earlier "done" signal
    await waitFor(() => leaf(e) === "Pay", "Pay");
  });

  test("triggers without actions: nothing to react to", async () => {
    const e = start({ ...OFF, triggers: true });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(leaf(e), "Pick");
  });

  test("UI: a widget is mounted at the user stop; its intent goes through the trigger", async () => {
    const e = start({ ...OFF, actions: true, triggers: true, ui: true });
    await waitFor(() => leaf(e) === "Pay", "Pay");
    const [m] = uiLayerOf(e).mounted;
    assert.equal(m.widget.title, "Pay");
    m.intent("pay");
    await e.root!.done;
    assert.equal(e.world.paid, true);
    assert.equal(uiLayerOf(e).mounted.length, 0, "unmounted when the state exits");
  });

  test("started paused, nothing runs: the entry into the first state is held as Start", async () => {
    const e = startPaused({ ...OFF, actions: true, triggers: true });
    await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(e.root!.path, []);
    assert.deepEqual(
      e.root!.pending.map((p) => [e.root!.eventLabel(p.event), p.to]),
      [["Start", "Pick"]],
    );
    e.root!.step();
    await waitFor(() => leaf(e) === "Pick", "Pick");
  });

  test("paused: holds the event with its facts, lists every possible event with its condition", async () => {
    const e = startPaused({ ...OFF, actions: true, triggers: true });
    e.root!.step(); // Start
    await waitFor(() => e.root!.pending.length === 1 && leaf(e) === "Pick", "a held event");
    assert.deepEqual(e.root!.pending[0].facts, { items: 2 });
    assert.equal(e.root!.candidates()[0].info?.condition, "at least one item is chosen");
    e.root!.step();
    await waitFor(() => leaf(e) === "Pay", "Pay");
    assert.equal(e.root!.debugging, true, "a step stays in debug mode");
  });

  test("paused: events are forced by hand", async () => {
    const e = startPaused(OFF);
    e.root!.step(); // Start
    await waitFor(() => leaf(e) === "Pick", "Pick");
    e.root!.force("picked");
    await waitFor(() => leaf(e) === "Pay", "Pay");
  });

  test("step before the event: the next proposal goes through, the one after waits", async () => {
    const e = startPaused({ ...OFF, triggers: true, ui: true, autopilot: true });
    e.root!.step(); // Start
    await waitFor(() => leaf(e) === "Pick", "Pick");
    e.root!.step(); // nothing held yet: Pick has no action, so release the first event to come
    e.root!.force("picked");
    await waitFor(() => e.root!.pending.length === 1, "paid held at Pay");
    assert.equal(leaf(e), "Pay");
  });

  test("workers spawned while paused are born paused; resume runs everything to the end", async () => {
    const e = startPaused(APP);
    e.root!.step(); // Start
    await waitFor(() => leaf(e) === "Pick" && e.root!.pending.length === 1, "picked held");
    e.root!.step();
    await waitFor(() => leaf(e) === "Pay" && e.root!.pending.length === 1, "paid held");
    e.root!.step();
    // Each worker is born paused: it holds its own Start.
    await waitFor(
      () =>
        e.root!.children.length === 2 && e.root!.children.every((w) => w.pending[0]?.event === ""),
      "workers held at their start",
    );
    e.resume();
    await e.root!.done;
    assert.equal(e.root!.status, "done");
  });

  test("pause stops a running process at its next event", async () => {
    const e = start({ ...APP, autopilot: false });
    await waitFor(() => leaf(e) === "Pay", "Pay");
    e.pause();
    uiLayerOf(e).mounted[0].intent("pay");
    await waitFor(() => e.root!.pending.length === 1, "paid held");
    assert.equal(leaf(e), "Pay");
    e.resume();
    await e.root!.done;
  });

  test("breakpoint: only the run entering the state switches to debug mode; continue resumes it", async () => {
    const e = loadProcess(tiny, { layers: APP }); // not paused: only the breakpoint stops
    e.toggleBreakpoint("Pack/Wrap");
    e.start(tiny.newWorld());
    await waitFor(
      () => e.root!.children.length === 2 && e.root!.children.every((w) => w.pending.length),
      "both workers held in Wrap",
    );
    const [first, second] = e.root!.children;
    assert.ok(first.debugging && second.debugging);
    assert.equal(e.root!.debugging, false, "the parent keeps its mode");
    assert.equal(e.lastBreak!.runId, second.id);
    assert.deepEqual(
      first.pending.map((p) => p.event),
      ["wrapped"],
    );
    first.resume();
    await waitFor(() => first.status === "done", "first worker done");
    assert.equal(second.status, "running", "the other worker stays paused");
    second.resume();
    await e.root!.done;
    assert.equal(e.root!.status, "done");
  });

  test("breakpoint: toggled off, the state is entered without stopping", async () => {
    const e = loadProcess(tiny, { layers: APP });
    e.toggleBreakpoint("Order/Pay");
    e.toggleBreakpoint("Order/Pay");
    e.start(tiny.newWorld());
    await e.root!.done;
    assert.equal(e.root!.status, "done");
  });

  test("viz: lights follow the stack and go out when the layer is removed", async () => {
    const e = start({ ...OFF, viz: true });
    await waitFor(() => leaf(e) === "Pick", "Pick");
    assert.deepEqual([...e.root!.viz!.active], ["Order", "Pick"]);
    e.setLayer("viz", false);
    assert.equal(e.root!.viz!.active.size, 0);
  });
});

describe("workspace layout", () => {
  test("widgets go to regions; the deepest active state's layout arranges them, else the root's", async () => {
    const text = (t: string) => () => ({ component: "Text", text: t });
    const pkg: ProcessPackage = {
      ...tiny,
      handlers: {
        ...tiny.handlers,
        ui: {
          Order: [{ title: "Order", render: text("order") }],
          Pay: [{ title: "Pay", stop: true, panel: "side", render: text("pay") }],
        },
        layouts: {
          Order: (r) => ({ component: "Text", text: `root: ${Object.keys(r).join(",")}` }),
          Pay: (r) => ({
            component: "Text",
            text: `pay: main ${r.main.length}, side ${r.side.length}`,
          }),
        },
      },
    };
    const e = loadProcess(pkg, { layers: { ...APP, autopilot: false } });
    e.pause();
    e.start(pkg.newWorld());
    const layout = () => (workspaceView({ engine: e, pkg }) as { text?: string }).text;
    e.root!.step(); // Start
    await waitFor(() => leaf(e) === "Pick", "Pick");
    assert.equal(layout(), "root: main");
    e.resume();
    await waitFor(() => leaf(e) === "Pay", "Pay");
    assert.equal(layout(), "pay: main 1, side 1");
  });
});

describe("labels", () => {
  test("keys turn into words when no label is given", () => {
    assert.equal(humanize("productIdentified"), "Product Identified");
    assert.equal(humanize("ReviewTemplate"), "Review Template");
    assert.equal(humanize("parseHTMLPage"), "Parse HTML Page");
  });

  test("a declared label wins over the key", () => {
    const root = {
      key: "Order",
      states: [
        { key: "Pick", label: "Choose items", events: { picked: { label: "Items chosen" } } },
        { key: "Pay" },
      ],
    };
    assert.equal(stateLabelOf(root, "Pick"), "Choose items");
    assert.equal(stateLabelOf(root, "Pay"), "Pay");
    assert.equal(stateLabelOf(root, ""), "end");
    assert.equal(eventLabelOf(root, "picked"), "Items chosen");
    assert.equal(eventLabelOf(root, "paidInFull"), "Paid In Full");
  });
});
