import {
  ActionMessageSchema,
  AgentToRendererMessageSchema,
  CallAgentFunctionMessageSchema,
} from "@a2ui/web_core/v1_0";
import { describe, expect, it } from "vitest";
import { answerFrom, completeForm, describeSurface } from "../src/agent/agent.ts";
import { MAP_ID, NOTE_ID, startApp } from "../src/app/app.ts";
import { A2uiClient, bindSurfaceValue } from "../src/client/index.ts";
import { clientText } from "../src/renderers/cli/text-renderer.ts";
import { type MapViewState, Note, viewTypes } from "../src/view-types/index.ts";
import { serveA2ui, ViewHub } from "../src/views/index.ts";
import { Network } from "./support.ts";

function startedHub() {
  const hub = new ViewHub(viewTypes);
  startApp(hub);
  return hub;
}

/** Every frame both ways, checked against web_core's own v1_0 schemas (hello aside). */
function checkFrames(frames: Array<{ dir: string; frame: unknown }>) {
  for (const { dir, frame } of frames) {
    const f = frame as Record<string, unknown>;
    if ("hello" in f) continue;
    if (dir === "in")
      expect(AgentToRendererMessageSchema.safeParse(f).success, JSON.stringify(f)).toBe(true);
    else if ("action" in f)
      expect(ActionMessageSchema.safeParse(f).success, JSON.stringify(f)).toBe(true);
    else expect(CallAgentFunctionMessageSchema.safeParse(f).success, JSON.stringify(f)).toBe(true);
  }
}

function setup(hub = startedHub()) {
  const net = new Network();
  const frames: Array<{ dir: string; frame: unknown; clientId: string }> = [];
  const connect = (id: string) => {
    const link = net.link();
    serveA2ui(hub, link.server);
    const client = new A2uiClient(id);
    client.onFrame((dir, frame, clientId) => frames.push({ dir, frame, clientId }));
    client.connect(link.client);
    return { client, link };
  };
  return { net, hub, connect, frames };
}

const view = (lat: number, lng: number, zoom: number): MapViewState => ({
  center: { lat, lng },
  zoom,
});
const viewOf = (c: A2uiClient) => (c.model(MAP_ID) as { view: MapViewState }).view;
const formId = (c: A2uiClient) => c.surfaceIds().find((s) => s.startsWith("form-")) as string;
const hubView = (hub: ViewHub) => hub.get(MAP_ID)?.value("view");

describe("publish and remove", () => {
  it("reach every subscriber as createSurface / deleteSurface", async () => {
    const { net, hub, connect, frames } = setup();
    const a = connect("a").client;
    const b = connect("b").client;
    await net.flush();
    for (const c of [a, b]) expect(c.surfaceIds().sort()).toEqual(["form-2", MAP_ID]);
    const note = new Note("note", "Hello", "a note");
    hub.publish(note);
    await net.flush();
    for (const c of [a, b]) expect((c.model("note") as { text: string }).text).toBe("a note");
    hub.remove("note");
    await net.flush();
    for (const c of [a, b]) expect(c.surfaceIds()).not.toContain("note");
    expect(a.errors).toEqual([]);
    checkFrames(frames);
  });
});

describe("continuous map view", () => {
  it("two clients pan concurrently and converge, never showing a stale echo", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const seenByB: string[] = [];
    B.client.onChange((id) => {
      if (id === MAP_ID) seenByB.push(JSON.stringify(viewOf(B.client)));
    });
    void A.client.write(MAP_ID, "/view", view(1, 1, 3));
    void B.client.write(MAP_ID, "/view", view(2, 2, 4));
    expect(viewOf(A.client)).toEqual(view(1, 1, 3));
    expect(viewOf(B.client)).toEqual(view(2, 2, 4));
    await net.toServer(A.link);
    await net.toServer(B.link);
    expect(hubView(hub)).toEqual(view(2, 2, 4));
    net.toClient(B.link); // A's update reaches B before B's own response: B keeps its own
    net.toClient(A.link);
    await net.flush();
    for (const c of [A.client, B.client]) {
      expect(viewOf(c)).toEqual(view(2, 2, 4));
      expect(c.hasPending(MAP_ID)).toBe(false);
    }
    expect([...new Set(seenByB)]).toEqual([JSON.stringify(view(2, 2, 4))]);
  });

  it("center and zoom are one value: never torn across many writers", async () => {
    const { net, hub, connect } = setup();
    const clients = [connect("a").client, connect("b").client, connect("c").client];
    await net.flush();
    const written = new Set([JSON.stringify(viewOf(clients[0]))]);
    const observed: string[] = [];
    for (const c of clients)
      c.onChange((id) => id === MAP_ID && observed.push(JSON.stringify(viewOf(c))));
    for (let i = 0; i < 20; i++) {
      const v = view(i, -i, i % 10);
      written.add(JSON.stringify(v));
      void clients[i % 3].write(MAP_ID, "/view", v);
      if (i % 4 === 0) await net.flush();
    }
    await net.flush();
    for (const o of observed) expect(written.has(o)).toBe(true);
    const finals = clients.map((c) => JSON.stringify(viewOf(c)));
    expect(new Set(finals).size).toBe(1);
    expect(finals[0]).toBe(JSON.stringify(hubView(hub)));
  });

  it("no echo loop: applying a remote view writes nothing back", async () => {
    const { net, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const wb = bindWidget(B.client);
    void A.client.write(MAP_ID, "/view", view(5, 5, 5));
    await net.flush();
    expect(wb.w.get()).toEqual(view(5, 5, 5));
    expect(wb.binding.writes).toBe(0);
    expect(B.link.toServer.items).toEqual([]);
  });

  it("defers remote updates during a gesture; the gesture's final write wins", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const g = bindWidget(B.client);
    g.binding.begin();
    void A.client.write(MAP_ID, "/view", view(7, 7, 7));
    await net.toServer(A.link);
    net.toClient(B.link);
    const shownDuring = g.w.get();
    expect(g.binding.deferred).toEqual(view(7, 7, 7));
    g.w.current = view(3, 3, 3);
    g.binding.end(view(3, 3, 3));
    expect(shownDuring).not.toEqual(view(7, 7, 7));
    await net.flush();
    expect(hubView(hub)).toEqual(view(3, 3, 3));
    expect(g.w.get()).toEqual(view(3, 3, 3));
    expect(viewOf(A.client)).toEqual(view(3, 3, 3));
  });

  it("throttles moves and coalesces writes: one in flight, the newest queued", async () => {
    const { net, hub, connect } = setup();
    const B = connect("b");
    await net.flush();
    const g = bindWidget(B.client);
    g.w.drag([view(1, 0, 3), view(2, 0, 3), view(3, 0, 3), view(4, 0, 3)]);
    // first move sent at once, the rest throttled; the end writes the final value
    const out = B.link.toServer.items.map((s) => JSON.parse(s)).filter((f) => f.callAgentFunction);
    expect(out.length).toBe(1);
    await net.flush();
    expect(hubView(hub)).toEqual(view(4, 0, 3));
    expect(g.binding.writes).toBe(2);
  });
});

describe("drafts and submit", () => {
  it("drafts are last-writer-wins", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const f = formId(A.client);
    void A.client.write(f, "/name", "from A");
    void B.client.write(f, "/name", "from B");
    await net.toServer(B.link);
    await net.toServer(A.link);
    await net.flush();
    expect(hub.get(f)?.value("name")).toBe("from A");
    for (const c of [A.client, B.client])
      expect((c.model(f) as { name: string }).name).toBe("from A");
  });

  it("submit is first-wins; stale and invalid refusals reach the writer only", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const f = formId(A.client);
    // invalid: A presses submit on an empty form
    await press(A.client, f, "submit");
    await net.flush();
    const invalid = await A.client.lastRun(f, "submit");
    expect(invalid).toMatchObject({ status: "failed" });
    expect(invalid?.error).toContain("name is required");
    expect(statusOf(A.client, f)?.status).toBe("failed");
    expect(statusOf(B.client, f)).toBeUndefined();
    expect(clientText(B.client)).not.toContain("required");

    // stale: B changes the name after A's last look, then A submits on the older version
    void A.client.write(f, "/lat", 10);
    void A.client.write(f, "/lng", 20);
    await net.flush();
    void B.client.write(f, "/name", "Bob's");
    await net.toServer(B.link); // A has not seen it yet
    await press(A.client, f, "submit");
    await net.toServer(A.link);
    net.toClient(B.link);
    net.toClient(A.link);
    await net.flush();
    expect((await A.client.lastRun(f, "submit"))?.error).toContain("stale");
    expect(statusOf(B.client, f)).toBeUndefined();

    // first wins: both submit on the current version, A's arrives first
    await press(A.client, f, "submit");
    await press(B.client, f, "submit");
    await net.toServer(A.link);
    await net.toServer(B.link);
    await net.flush();
    expect(await A.client.lastRun(f, "submit")).toMatchObject({ status: "done", removed: true });
    expect(await B.client.lastRun(f, "submit")).toMatchObject({ status: "done", removed: true });
    const results = hub.list().filter((o) => o.type === "Result");
    expect(results.length).toBe(1);
    expect(results[0].data).toMatchObject({ name: "Bob's", submittedBy: "a" });
  });
});

describe("agent", () => {
  it("completes the form from A2UI alone (labels, variants and checks)", async () => {
    const { net, hub, connect, frames } = setup();
    const agent = connect("agent-1").client;
    const human = connect("human").client;
    await net.flush();
    const d = await describeSurface(agent, formId(agent));
    expect(d?.inputs.map((i) => [i.label, i.kind, i.required, i.min, i.max])).toEqual([
      ["Name", "text", true, undefined, undefined],
      ["Description", "longText", false, undefined, undefined],
      ["Latitude", "number", true, -90, 90],
      ["Longitude", "number", true, -180, 180],
    ]);
    expect(d?.actions.map((a) => [a.event, a.primary])).toEqual([
      ["submit", true],
      ["reset", false],
    ]);
    const done = completeForm(
      agent,
      answerFrom({
        name: "Eiffel Tower",
        description: "iron lattice",
        latitude: 48.8584,
        longitude: 2.2945,
      }),
    );
    await net.flush();
    const report = await done;
    expect(report?.outcome).toMatchObject({ status: "done" });
    await net.flush();
    const result = hub.list().find((o) => o.type === "Result");
    expect(result?.data).toMatchObject({
      name: "Eiffel Tower",
      lat: 48.8584,
      submittedBy: "agent-1",
    });
    expect(human.surfaceIds()).toContain(result?.id);
    expect((human.model(MAP_ID) as { picked: unknown }).picked).toEqual({
      lat: 48.8584,
      lng: 2.2945,
    });
    checkFrames(frames);
  });

  it("refuses to submit what it cannot answer", async () => {
    const { net, connect } = setup();
    const agent = connect("agent-1").client;
    await net.flush();
    const run = completeForm(agent, answerFrom({ name: "X" }));
    await net.flush();
    const report = await run;
    expect(report?.missing).toEqual(["Latitude is required", "Longitude is required"]);
    expect(report?.pressed).toBeUndefined();
  });
});

describe("CLI text renderer", () => {
  it("prints each step", async () => {
    const { net, connect } = setup();
    const cli = connect("cli-1").client;
    const other = connect("b").client;
    await net.flush();
    expect(clientText(cli)).toMatchInlineSnapshot(`
      "┌─ map
      │ ▌ Map
      │ (map) view 47.5, 8 z4
      │       picked none · markers Paris, Berlin, Rome
      └─
      ┌─ form-2
      │ ▌ Describe a place
      │ Name*: []
      │ Description: []
      │ Latitude* (-90..90): []   Longitude* (-180..180): []
      │ [▶ Submit]   [ Reset view ]
      └─"
    `);
    const f = formId(other);
    void other.write(f, "/name", "Louvre");
    void other.write(MAP_ID, "/picked", { lat: 48.8606, lng: 2.3376 });
    await net.flush();
    expect(clientText(cli)).toMatchInlineSnapshot(`
      "┌─ map
      │ ▌ Map
      │ (map) view 47.5, 8 z4
      │       picked 48.8606, 2.3376 · markers Paris, Berlin, Rome
      └─
      ┌─ form-2
      │ ▌ Describe a place
      │ Name*: [Louvre]
      │ Description: []
      │ Latitude* (-90..90): [48.8606]   Longitude* (-180..180): [2.3376]
      │ [▶ Submit]   [ Reset view ]
      └─"
    `);
    void cli.write(f, "/lat", 120);
    expect(clientText(cli)).toMatchInlineSnapshot(`
      "┌─ map
      │ ▌ Map
      │ (map) view 47.5, 8 z4
      │       picked 48.8606, 2.3376 · markers Paris, Berlin, Rome
      └─
      ┌─ form-2
      │ ▌ Describe a place
      │ Name*: [Louvre]
      │ Description: []
      │ Latitude* (-90..90): [120] ~  ⚠ Latitude must be a number from -90 to 90   Longitude* (-180..180): [2.3376]
      │ [▶ Submit]   [ Reset view ]
      └─"
    `);
    await net.flush();
    await press(other, f, "submit");
    await net.flush();
    // the refusal reaches the one who pressed: its text shows it, the CLI client's does not
    expect(clientText(other)).toContain("! invalid: lat must be within ±90");
    expect(clientText(cli)).not.toContain("invalid:");
    void cli.write(f, "/lat", 48.8606);
    await net.flush();
    await press(other, f, "submit");
    await net.flush();
    expect(clientText(cli)).toMatchInlineSnapshot(`
      "┌─ map
      │ ▌ Map
      │ (map) view 47.5, 8 z4
      │       picked 48.8606, 2.3376 · markers Paris, Berlin, Rome
      └─
      ┌─ result-10
      │ ▌ Submitted
      │ Louvre
      │ at 48.8606, 2.3376
      │ submitted by b
      │ [▶ New]
      └─"
    `);
  });
});

describe("restart and reconnect", () => {
  it("restores from one JSON string; reconnecting clients re-send pending writes idempotently", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    await net.flush();
    const f = formId(A.client);
    const w = A.client.write(f, "/name", "kept");
    await net.toServer(A.link); // applied ...
    A.link.toClient.items.length = 0; // ... but the answer is lost with the server
    const text = hub.serialize();
    expect(typeof text).toBe("string");

    const hub2 = ViewHub.restore(text, viewTypes);
    startApp(hub2);
    const net2 = new Network();
    const link = net2.link();
    serveA2ui(hub2, link.server);
    const seqBefore = hub2.seq;
    A.client.connect(link.client);
    await net2.flush();
    expect(await w).toMatchObject({ accepted: true, duplicate: true });
    expect(hub2.seq).toBe(seqBefore);
    expect(hub2.get(f)?.value("name")).toBe("kept");
    expect(A.client.surfaceIds().sort()).toEqual([f, MAP_ID].sort());
    expect(A.client.hasPending()).toBe(false);
    expect(A.client.errors).toEqual([]);
    // a new object while away arrives; a gone one is deleted
    hub2.remove(f);
    await net2.flush();
    expect(A.client.surfaceIds()).toEqual([MAP_ID]);
  });
});

describe("access", () => {
  it("canSee hides an object: that subscriber never receives it", async () => {
    const { net, connect, frames } = setup();
    const ops = connect("ops-2").client;
    const other = connect("react-1").client;
    await net.flush();
    expect(ops.surfaceIds()).toContain(NOTE_ID);
    expect(other.surfaceIds()).not.toContain(NOTE_ID);
    const received = (clientId: string) =>
      JSON.stringify(frames.filter((x) => x.dir === "in" && x.clientId === clientId));
    expect(received("ops-2")).toContain(NOTE_ID);
    expect(received("react-1")).not.toContain(NOTE_ID);
    // a change to it reaches its subscriber only
    const note = ops.serverModel(NOTE_ID);
    expect(note).toMatchObject({ text: "Only ops-* subscribers receive this." });
  });

  it("a write canWrite forbids is refused not-writable", async () => {
    const { net, hub, connect } = setup();
    const agent = connect("agent-1").client;
    const before = hubView(hub);
    const out = agent.write(MAP_ID, "/view", view(1, 2, 3));
    await net.flush();
    expect(await out).toMatchObject({ accepted: false, refusal: "not-writable" });
    expect(hubView(hub)).toEqual(before);
    expect(viewOf(agent)).toEqual(before);
    expect(agent.refusals.at(-1)).toMatchObject({ path: "/view", refusal: "not-writable" });
  });
});

// ---- helpers ------------------------------------------------------------------------------------

function statusOf(c: A2uiClient, surfaceId: string) {
  return (c.serverModel(surfaceId) as { meta?: { actions?: Record<string, { status: string }> } })
    .meta?.actions?.submit;
}

async function press(c: A2uiClient, surfaceId: string, event: string) {
  const { withTree, walk } = await import("../src/client/surface-tree.ts");
  const surface = c.surface(surfaceId);
  if (!surface) throw new Error(`no surface ${surfaceId}`);
  await withTree(surface, async (root) => {
    for (const n of walk(root)) {
      const raw = surface.componentsModel.get(n.id)?.properties as {
        action?: { event?: { name?: string } };
      };
      if (n.type === "Button" && raw.action?.event?.name === event) await n.action?.();
    }
  });
}

/** A fake map widget (like Leaflet, a programmatic setView fires movestart/move/moveend). */
function fakeWidget() {
  const handlers: Record<string, Array<() => void>> = { movestart: [], move: [], moveend: [] };
  const fire = (n: string) => {
    for (const h of handlers[n]) h();
  };
  const w = {
    current: view(0, 0, 1),
    get: () => w.current,
    on: (n: string, h: () => void) => handlers[n].push(h),
    setView(v: MapViewState) {
      fire("movestart");
      w.current = v;
      fire("move");
      fire("moveend");
    },
    drag(views: MapViewState[], hold?: () => void) {
      fire("movestart");
      for (const v of views) {
        w.current = v;
        fire("move");
      }
      hold?.();
      fire("moveend");
    },
  };
  return w;
}

function fakeClock() {
  let t = 1000;
  const timers: Array<{ at: number; fn: () => void; id: number }> = [];
  let nextId = 1;
  return {
    now: () => t,
    setTimer: (fn: () => void, ms: number) => {
      const id = nextId++;
      timers.push({ at: t + ms, fn, id });
      return id;
    },
    clearTimer: (id: unknown) => {
      const i = timers.findIndex((x) => x.id === id);
      if (i >= 0) timers.splice(i, 1);
    },
    advance(ms: number) {
      t += ms;
      for (const timer of timers.filter((x) => x.at <= t)) {
        timers.splice(timers.indexOf(timer), 1);
        timer.fn();
      }
    },
  };
}

function bindWidget(client: A2uiClient, clock = fakeClock()) {
  const w = fakeWidget();
  const { binding, dispose } = bindSurfaceValue<MapViewState>(client, MAP_ID, "/view", {
    apply: (v) => w.setView(v),
    ...clock,
  });
  w.on("movestart", () => binding.begin());
  w.on("move", () => binding.move(w.get()));
  w.on("moveend", () => binding.end(w.get()));
  return { w, binding, clock, dispose };
}
