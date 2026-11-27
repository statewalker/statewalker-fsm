// PROTOTYPE tests of the A2UI boundary: the writer sends only what changed, the store applies it,
// and the explorer backend is driven end to end by nothing but A2UI actions over the channel.
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createLocalChannel } from "../src/a2ui/channel";
import type { Component, ServerMessage } from "../src/a2ui/protocol";
import { catalog } from "../src/a2ui/react/catalog";
import { resolveContext, SurfaceStore } from "../src/a2ui/surface-store";
import { SurfaceWriter } from "../src/a2ui/surface-writer";
import { ui } from "../src/a2ui/ui";
import { ExplorerBackend } from "../src/core/debugger/explorer-backend";
import { productReport } from "../src/processes/product-report";

async function waitFor(predicate: () => unknown, what: string, ms = 4000) {
  const end = Date.now() + ms;
  while (!predicate()) {
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

describe("surface writer and store", () => {
  test("a re-render sends only the components that changed; the store keeps the rest", () => {
    const sent: ServerMessage[] = [];
    const store = new SurfaceStore();
    const writer = new SurfaceWriter(
      (m) => {
        sent.push(m);
        store.apply(JSON.parse(JSON.stringify(m)));
      },
      "s",
      "left",
    );
    const tree = (status: string) => ui.column([ui.text("Title", "title"), ui.badge(status, "busy")]);
    writer.render(tree("running"));
    writer.render(tree("done"));
    const updates = sent.flatMap((m) => ("updateComponents" in m ? [m.updateComponents.components] : []));
    assert.equal(updates[0].length, 3);
    assert.deepEqual(
      updates[1].map((c) => [c.component, c.text]),
      [["Badge", "done"]],
    );
    const s = store.get("s");
    assert.equal(s?.slot, "left");
    assert.deepEqual(s?.components.get("root")?.children, ["root/children0", "root/children1"]);
  });

  test("bindings in an action context are read from the data model when the action is sent", () => {
    const store = new SurfaceStore();
    store.apply({ createSurface: { surfaceId: "s", slot: "x" } });
    const s = store.get("s");
    if (!s) throw new Error("no surface");
    store.apply({ updateDataModel: { surfaceId: "s", path: "/w1/note", value: "shorter" } });
    assert.deepEqual(resolveContext({ intent: "requestRedraft", value: { path: "/w1/note" } }, s.data), { intent: "requestRedraft", value: "shorter" });
  });
});

/** The explorer over the local channel, as the page wires it, with a store standing in for the view. */
function explorer(layers?: Record<string, boolean>) {
  const channel = createLocalChannel();
  const store = new SurfaceStore();
  channel.view.onMessage((m) => store.apply(m));
  const backend = new ExplorerBackend(productReport, channel.backend, { layers: layers ?? { viz: true, actions: true, triggers: true, ui: true, autopilot: false } });
  const act = (surfaceId: string, name: string, context: Record<string, unknown> = {}) => channel.view.sendAction({ action: { surfaceId, name, context } });
  const components = (surfaceId: string): Component[] => [...(store.get(surfaceId)?.components.values() ?? [])];
  return { backend, store, act, components };
}

describe("explorer backend over A2UI", () => {
  test("streams one surface per region; every component it sends is in the catalog", async () => {
    const x = explorer();
    await waitFor(() => x.store.all().length === 5, "five surfaces");
    assert.deepEqual(
      x.store
        .all()
        .map((s) => s.slot)
        .sort(),
      ["bottom", "center", "left", "right", "top"],
    );
    x.act("debugger", "dbg.pace", { value: "0" });
    x.act("debugger", "dbg.layers", { value: ["viz", "actions", "triggers", "ui", "autopilot"] });
    x.act("debugger", "dbg.resumeAll");
    await waitFor(() => x.backend.engine.root?.status === "done", "the run's end", 8000);
    await waitFor(() => x.components("workspace").some((c) => c.component === "Document"), "the final report");
    const used = new Set(x.store.all().flatMap((s) => [...s.components.values()].map((c) => c.component)));
    for (const name of used) assert.ok(catalog[name], `${name} is not in the catalog`);
    x.backend.dispose();
  });

  test("a widget's button, used through the protocol, drives the process past a user stop", async () => {
    const x = explorer();
    x.act("debugger", "dbg.pace", { value: "0" });
    x.act("debugger", "dbg.resumeAll");
    const approve = () => x.components("workspace").find((c) => c.component === "Button" && c.label === "Approve template");
    await waitFor(approve, "the Approve template button");
    const guidance = x.components("workspace").find((c) => c.component === "TextField" && c.placeholder === "missing — the check will refuse" && !c.value);
    const fix = guidance?.action as { name: string; context: Record<string, unknown> };
    x.act("workspace", fix.name, { ...fix.context, value: "Rate the product." });
    const press = approve()?.action as { name: string; context: Record<string, unknown> };
    x.act("workspace", press.name, press.context);
    await waitFor(() => x.backend.engine.root?.path.includes("DataAnalysis"), "DataAnalysis");
    x.backend.dispose();
  });

  test("a breakpoint set from a chart node stops the run there and opens its events", async () => {
    const x = explorer();
    x.act("debugger", "dbg.pace", { value: "0" });
    await waitFor(() => x.components("chart").some((c) => c.component === "StateChart"), "a chart");
    x.act("chart", "dbg.bp", { chartPath: "ProductReport", key: "TemplateGeneration" });
    x.act("debugger", "dbg.resumeAll");
    await waitFor(
      () => x.backend.engine.root?.path.join("/") === "ProductReport/TemplateGeneration/DraftTemplate" && x.backend.engine.root.pending.length,
      "held in Template generation",
    );
    await waitFor(() => x.components("debugger").some((c) => c.component === "Button" && String(c.label).startsWith("Release")), "a Release button");
    x.backend.dispose();
  });
});
