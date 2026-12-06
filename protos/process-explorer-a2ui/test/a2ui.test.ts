// PROTOTYPE tests of the A2UI boundary: the writer sends only what changed, the store applies it,
// and the explorer backend is driven end to end by nothing but A2UI actions over the channel.
import assert from "node:assert/strict";
import type { WebSocketLike } from "@statewalker/webrun-streams-ws";
import { describe, test } from "vitest";
import { WebSocket, WebSocketServer } from "ws";
import { backendChannel, viewChannel } from "../src/a2ui/channel";
import type { Component, ServerMessage } from "../src/a2ui/protocol";
import { catalog } from "../src/a2ui/react/catalog";
import { resolveContext, SurfaceStore } from "../src/a2ui/surface-store";
import { SurfaceWriter } from "../src/a2ui/surface-writer";
import { ui } from "../src/a2ui/ui";
import { openWebSocketPort } from "../src/a2ui/ws-port";
import { type Catalog, ExplorerBackend } from "../src/core/debugger/explorer-backend";
import { serveExplorer } from "../src/server/explorer-socket";
import { productReport } from "../src-processes/product-report";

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
    const tree = (status: string) =>
      ui.column([ui.text("Title", "title"), ui.badge(status, "busy")]);
    writer.render(tree("running"));
    writer.render(tree("done"));
    const updates = sent.flatMap((m) =>
      "updateComponents" in m ? [m.updateComponents.components] : [],
    );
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
    assert.deepEqual(
      resolveContext({ intent: "requestRedraft", value: { path: "/w1/note" } }, s.data),
      { intent: "requestRedraft", value: "shorter" },
    );
  });
});

/** The browser-only wiring: backend and a store standing in for the view, on a MessageChannel. */
function explorer(
  layers?: Record<string, boolean>,
  catalog: Catalog = { "product-report": productReport },
) {
  const { port1, port2 } = new MessageChannel();
  const view = viewChannel(port2);
  const store = new SurfaceStore();
  view.onMessage((m) => store.apply(m));
  const backend = new ExplorerBackend(catalog, backendChannel(port1), {
    layers: layers ?? { viz: true, actions: true, triggers: true, ui: true, autopilot: false },
  });
  const act = (surfaceId: string, name: string, context: Record<string, unknown> = {}) =>
    view.sendAction({ action: { surfaceId, name, context } });
  const components = (surfaceId: string): Component[] => [
    ...(store.get(surfaceId)?.components.values() ?? []),
  ];
  const dispose = () => {
    backend.dispose();
    port1.close();
    port2.close();
  };
  return { backend, store, act, components, dispose };
}

describe("explorer backend over A2UI", () => {
  test("the toolbar's Process select launches another package of the catalog", async () => {
    const x = explorer(undefined, {
      "product-report": productReport,
      "product-report-copy": productReport,
    });
    const select = () =>
      x
        .components("toolbar")
        .find(
          (c) =>
            c.component === "Select" &&
            (c.options as { value: string }[]).some((o) => o.value === "product-report-copy"),
        );
    await waitFor(
      () => select()?.value === "product-report",
      "the Process select on the first package",
    );
    const productRoot = x.backend.engine.root;
    x.act("toolbar", "dbg.process", { value: "product-report-copy" });
    await waitFor(
      () => select()?.value === "product-report-copy",
      "the select on the launched package",
    );
    assert.notEqual(x.backend.engine.root, productRoot);
    assert.equal(productRoot?.status, "stopped");
    x.dispose();
  });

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
    await waitFor(
      () => x.components("workspace").some((c) => c.component === "Document"),
      "the final report",
    );
    const used = new Set(
      x.store.all().flatMap((s) => [...s.components.values()].map((c) => c.component)),
    );
    for (const name of used) assert.ok(catalog[name], `${name} is not in the catalog`);
    x.dispose();
  });

  test("a widget's button, used through the protocol, drives the process past a user stop", async () => {
    const x = explorer();
    x.act("debugger", "dbg.pace", { value: "0" });
    x.act("debugger", "dbg.resumeAll");
    const approve = () =>
      x
        .components("workspace")
        .find((c) => c.component === "Button" && c.label === "Approve template");
    await waitFor(approve, "the Approve template button");
    const guidance = x
      .components("workspace")
      .find(
        (c) =>
          c.component === "TextField" &&
          c.placeholder === "missing — the check will refuse" &&
          !c.value,
      );
    const fix = guidance?.action as { name: string; context: Record<string, unknown> };
    x.act("workspace", fix.name, { ...fix.context, value: "Rate the product." });
    const press = approve()?.action as { name: string; context: Record<string, unknown> };
    x.act("workspace", press.name, press.context);
    await waitFor(() => x.backend.engine.root?.path.includes("DataAnalysis"), "DataAnalysis");
    x.dispose();
  });

  test("a breakpoint set from a chart node stops the run there and opens its events", async () => {
    const x = explorer();
    x.act("debugger", "dbg.pace", { value: "0" });
    await waitFor(() => x.components("chart").some((c) => c.component === "StateChart"), "a chart");
    x.act("chart", "dbg.bp", { chartPath: "ProductReport", key: "TemplateGeneration" });
    x.act("debugger", "dbg.resumeAll");
    await waitFor(
      () =>
        x.backend.engine.root?.path.join("/") ===
          "ProductReport/TemplateGeneration/DraftTemplate" && x.backend.engine.root.pending.length,
      "held in Template generation",
    );
    await waitFor(
      () =>
        x
          .components("debugger")
          .some((c) => c.component === "Button" && String(c.label).startsWith("Release")),
      "a Release button",
    );
    x.dispose();
  });

  test("at the Review report stop the report is an editable Document; an edit reaches the world", async () => {
    const x = explorer({ viz: true, actions: true, triggers: true, ui: true, autopilot: true });
    x.act("debugger", "dbg.pace", { value: "0" });
    await waitFor(() => x.components("chart").some((c) => c.component === "StateChart"), "a chart");
    x.act("chart", "dbg.bp", { chartPath: "ProductReport/ReportGeneration", key: "ReviewReport" });
    x.act("debugger", "dbg.resumeAll");
    const editable = () =>
      x.components("workspace").find((c) => c.component === "Document" && c.edit);
    await waitFor(editable, "an editable Document", 8000);
    const doc = editable() as Component & {
      blocks: Array<Record<string, unknown>>;
      edit: { name: string; context: Record<string, unknown> };
    };
    const edited = [
      ...doc.blocks,
      {
        _type: "block",
        _key: "mine",
        style: "normal",
        markDefs: [],
        children: [{ _type: "span", _key: "mine-s", text: "Added by the reviewer.", marks: [] }],
      },
    ];
    x.act("workspace", doc.edit.name, { ...doc.edit.context, value: [edited] });
    // The root's layout: the report in the main column; the review stop first among the tools.
    const byId = new Map(x.components("workspace").map((c) => [c.id, c]));
    const split = x.components("workspace").find((c) => c.component === "Split") as Component & {
      children: string[];
    };
    const titles = (column: string) =>
      ((byId.get(column) as Component & { children: string[] }).children ?? []).map(
        (id) => byId.get(id)?.title,
      );
    assert.deepEqual(titles(split.children[0]), ["Report"]);
    assert.deepEqual(titles(split.children[1]), ["Review the report", "Document viewer", "Steer"]);
    const world = x.backend.engine.world;
    await waitFor(() => world.report.edits === 1, "the edit in the world");
    assert.deepEqual(world.report.blocks, edited);
    x.dispose();
  });
});

describe("browser-server over a WebSocket", () => {
  test("the server runs a session per socket; the client's store fills and its actions run the process", async () => {
    const wss = new WebSocketServer({ port: 0 });
    const sessions: ExplorerBackend[] = [];
    wss.on("connection", (ws) =>
      sessions.push(
        serveExplorer(ws as unknown as WebSocketLike, { "product-report": productReport }),
      ),
    );
    await new Promise((r) => wss.once("listening", r));
    const { port } = wss.address() as { port: number };
    const client = await openWebSocketPort(
      `ws://127.0.0.1:${port}`,
      WebSocket as unknown as new (
        url: string,
      ) => WebSocketLike,
    );
    const view = viewChannel(client.port);
    const store = new SurfaceStore();
    view.onMessage((m) => store.apply(m));
    await waitFor(() => store.all().length === 3, "toolbar, debugger and workspace surfaces");
    const act = (name: string, context: Record<string, unknown> = {}) =>
      view.sendAction({ action: { surfaceId: "debugger", name, context } });
    act("dbg.pace", { value: "0" });
    act("dbg.layers", { value: ["actions", "triggers", "ui", "autopilot"] });
    act("dbg.resumeAll");
    await waitFor(
      () => sessions[0]?.engine.root?.status === "done",
      "the run's end on the server",
      8000,
    );
    await waitFor(
      () =>
        [...(store.get("workspace")?.components.values() ?? [])].some(
          (c) => c.component === "Document",
        ),
      "the final report in the client",
    );
    client.port.close?.();
    await waitFor(() => sessions[0].engine.root?.status !== "running", "the session disposed");
    wss.close();
  });
});
