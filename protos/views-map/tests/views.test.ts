import { describe, expect, it } from "vitest";
import { currentForm, MAP_ID, startApp } from "../src/app/app.ts";
import { a2uiProjections, type MapViewState, viewTypes } from "../src/app/types.ts";
import {
  ContinuousBinding,
  JsonViewClient,
  serveA2ui,
  serveJson,
  ViewClient,
  ViewHub,
  ViewObject,
} from "../src/views/index.ts";
import { Network } from "./support.ts";

function setup(hub = startedHub()) {
  const net = new Network();
  const connect = (id: string) => {
    const link = net.link();
    serveA2ui(hub, link.server, { projections: a2uiProjections });
    const client = new ViewClient(id, viewTypes).connect(link.client);
    return { client, link };
  };
  return { net, hub, connect };
}

function startedHub() {
  const hub = new ViewHub(viewTypes);
  startApp(hub);
  return hub;
}

const view = (lat: number, lng: number, zoom: number): MapViewState => ({
  center: { lat, lng },
  zoom,
});

const mapOf = (c: ViewClient) => c.objects.get(MAP_ID) as ViewObject;
const formOf = (c: ViewClient) => [...c.objects.values()].find((o) => o.type === "Form");

describe("publish and remove", () => {
  it("reach every subscriber (A2UI proxies and plain JSON)", async () => {
    const { net, hub, connect } = setup();
    const a = connect("a").client;
    const b = connect("b").client;
    const jl = net.link();
    serveJson(hub, jl.server);
    const json = new JsonViewClient(jl.client);
    await net.flush();
    for (const c of [a, b]) {
      expect([...c.objects.keys()].sort()).toEqual(["form-2", MAP_ID]);
      expect(mapOf(c)).toBeInstanceOf(viewTypes.MapView);
    }
    expect([...json.objects.keys()].sort()).toEqual(["form-2", MAP_ID]);

    const note = new ViewObject("note");
    note.type = "Note";
    note.data = { text: "hello" };
    hub.publish(note);
    await net.flush();
    for (const c of [a, b]) expect(c.objects.get("note")?.data).toEqual({ text: "hello" });
    expect(json.objects.get("note")?.type).toBe("Note");

    hub.remove("note");
    await net.flush();
    for (const c of [a, b]) expect(c.objects.has("note")).toBe(false);
    expect(json.objects.has("note")).toBe(false);
    expect(json.log.map((e) => e.kind)).toEqual(["published", "removed"]);
  });
});

describe("continuous map view", () => {
  it("two clients pan concurrently and converge to the server's order, never showing stale echoes", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const seenByB: unknown[] = [];
    mapOf(B.client).fields.view.onUpdate(() => seenByB.push(mapOf(B.client).fields.view.value));

    mapOf(A.client).fields.view.set(view(1, 1, 3));
    mapOf(B.client).fields.view.set(view(2, 2, 4));
    // optimistic: each shows its own
    expect(mapOf(A.client).fields.view.value).toEqual(view(1, 1, 3));
    expect(mapOf(B.client).fields.view.value).toEqual(view(2, 2, 4));
    // the server sees A, then B
    await net.toServer(A.link);
    await net.toServer(B.link);
    expect((hub.get(MAP_ID) as ViewObject).fields.view.value).toEqual(view(2, 2, 4));
    // B gets A's write while its own is pending: ignored
    net.toClient(B.link);
    net.toClient(A.link);
    await net.flush();
    for (const c of [A.client, B.client]) {
      expect(mapOf(c).fields.view.value).toEqual(view(2, 2, 4));
      expect(c.connection.hasPending(MAP_ID)).toBe(false);
    }
    // B's field notified (seq/by changed) but never showed A's older value
    expect([...new Set(seenByB.map((v) => JSON.stringify(v)))]).toEqual([
      JSON.stringify(view(2, 2, 4)),
    ]);
  });

  it("center and zoom are one field: never torn", async () => {
    const { net, hub, connect } = setup();
    const clients = [connect("a").client, connect("b").client, connect("c").client];
    await net.flush();
    const written = new Set<string>([JSON.stringify(mapOf(clients[0]).fields.view.value)]);
    const observed: string[] = [];
    for (const c of clients) {
      mapOf(c).fields.view.onUpdate(() =>
        observed.push(JSON.stringify(mapOf(c).fields.view.value)),
      );
    }
    hub.subscribe((e) => {
      if (e.kind === "field" && e.field === "view") observed.push(JSON.stringify(e.value.value));
    });
    for (let i = 0; i < 20; i++) {
      const c = clients[i % 3];
      const v = view(i, -i, i % 10);
      written.add(JSON.stringify(v));
      mapOf(c).fields.view.set(v);
      if (i % 4 === 0) await net.flush();
    }
    await net.flush();
    for (const o of observed) expect(written.has(o)).toBe(true);
    const finals = clients.map((c) => JSON.stringify(mapOf(c).fields.view.value));
    expect(new Set(finals).size).toBe(1);
    expect(finals[0]).toBe(JSON.stringify((hub.get(MAP_ID) as ViewObject).fields.view.value));
  });
});

/** A fake map widget: like Leaflet, a programmatic setView fires movestart/move/moveend
 * synchronously. */
function fakeWidget() {
  let current: MapViewState = view(0, 0, 1);
  const handlers: Record<string, Array<() => void>> = { movestart: [], move: [], moveend: [] };
  const fire = (n: string) => {
    for (const h of handlers[n]) h();
  };
  return {
    get: () => current,
    on: (n: string, h: () => void) => handlers[n].push(h),
    setView(v: MapViewState) {
      fire("movestart");
      current = v;
      fire("move");
      fire("moveend");
    },
    /** The user drags through these views. */
    drag(views: MapViewState[], hold?: () => void) {
      fire("movestart");
      for (const v of views) {
        current = v;
        fire("move");
      }
      hold?.();
      fire("moveend");
    },
  };
}

function fakeClock() {
  let t = 0;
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

function bind(field: ViewObject["fields"][string], clock = fakeClock()) {
  const w = fakeWidget();
  const binding = new ContinuousBinding<MapViewState>({
    write: (v) => field.set(v),
    apply: (v) => w.setView(v),
    ...clock,
  });
  w.on("movestart", () => binding.begin());
  w.on("move", () => binding.move(w.get()));
  w.on("moveend", () => binding.end(w.get()));
  field.onUpdate(() => binding.remote(field.value as MapViewState));
  binding.remote(field.value as MapViewState);
  return { w, binding, clock };
}

describe("binding a widget", () => {
  it("applying a remote view does not write it back (no echo loop)", async () => {
    const { net, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const a = bind(mapOf(A.client).fields.view);
    const b = bind(mapOf(B.client).fields.view);
    a.w.drag([view(10, 10, 6)]);
    await net.flush();
    expect(b.w.get()).toEqual(view(10, 10, 6));
    expect(a.binding.writes).toBe(1);
    expect(b.binding.writes).toBe(0);
    expect(B.link.toServer.items).toEqual([]);
  });

  it("defers remote views during a gesture, then reconciles", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const a = bind(mapOf(A.client).fields.view);
    // B pans while A is dragging: A's widget is not moved under the user's hand
    a.w.drag([view(5, 5, 5), view(6, 6, 5)], () => {
      hub.write({ id: MAP_ID, field: "view", value: view(40, 40, 8), by: "b" });
    });
    // gesture wrote, so B's (earlier) view is superseded by A's final write
    await net.flush();
    expect(a.w.get()).toEqual(view(6, 6, 5));
    expect(mapOf(B.client).fields.view.value).toEqual(view(6, 6, 5));
    // a gesture that wrote nothing (a click): the deferred view is applied at its end
    a.binding.begin();
    hub.write({ id: MAP_ID, field: "view", value: view(30, 30, 7), by: "b" });
    await net.flush();
    expect(a.w.get()).toEqual(view(6, 6, 5));
    a.binding.end(a.w.get());
    expect(a.w.get()).toEqual(view(30, 30, 7));
  });

  it("throttles writes during a drag, with a final write at its end", async () => {
    const { net, connect } = setup();
    const A = connect("a");
    await net.flush();
    const clock = fakeClock();
    const a = bind(mapOf(A.client).fields.view, clock);
    a.w.drag(
      Array.from({ length: 10 }, (_, i) => view(i, i, 5)),
      () => {
        clock.advance(10);
      },
    );
    // first move written at once, the rest within 50 ms: none until the end, which writes the last
    expect(a.binding.writes).toBe(2);
    a.w.on("move", () => clock.advance(20));
    a.binding.begin();
    for (let i = 0; i < 6; i++) {
      a.binding.move(view(20 + i, 0, 5));
      clock.advance(20);
    }
    expect(a.binding.writes).toBeLessThanOrEqual(5);
    expect(a.binding.writes).toBeGreaterThan(2);
    a.binding.end(view(25, 0, 5));
    await net.flush();
    expect(mapOf(A.client).fields.view.value).toEqual(view(25, 0, 5));
  });

  it("an unlinked view keeps its own view and publishes nothing", async () => {
    const { net, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    const a = bind(mapOf(A.client).fields.view);
    const b = bind(mapOf(B.client).fields.view);
    b.binding.setFollow(false);
    b.w.drag([view(-20, -20, 9)]);
    a.w.drag([view(15, 15, 4)]);
    await net.flush();
    expect(b.w.get()).toEqual(view(-20, -20, 9));
    expect(b.binding.writes).toBe(0);
    expect(mapOf(B.client).fields.view.value).toEqual(view(15, 15, 4));
    b.binding.setFollow(true);
    expect(b.w.get()).toEqual(view(15, 15, 4));
  });
});

describe("form", () => {
  it("drafts: last writer wins per field", async () => {
    const { net, connect } = setup();
    const A = connect("a").client;
    const B = connect("b").client;
    await net.flush();
    formOf(A)?.fields.name.set("from a");
    formOf(B)?.fields.description.set("from b");
    formOf(B)?.fields.name.set("from b");
    await net.flush();
    for (const c of [A, B]) {
      expect(formOf(c)?.fields.name.value).toBe("from b");
      expect(formOf(c)?.fields.description.value).toBe("from b");
    }
  });

  it("picking fills lat/lng; typing lat/lng moves the picked point", async () => {
    const { net, connect } = setup();
    const A = connect("a").client;
    const B = connect("b").client;
    await net.flush();
    mapOf(A).fields.picked.set({ lat: 45.123456, lng: 7.5 });
    await net.flush();
    expect(formOf(B)?.fields.lat.value).toBe(45.1235);
    expect(formOf(B)?.fields.lng.value).toBe(7.5);
    formOf(B)?.fields.lat.set(46);
    await net.flush();
    expect(mapOf(A).fields.picked.value).toEqual({ lat: 46, lng: 7.5 });
  });

  it("submit refused invalid: only the submitter sees it", async () => {
    const { net, connect } = setup();
    const A = connect("a").client;
    const B = connect("b").client;
    await net.flush();
    const result = await Promise.all([formOf(A)?.actions.submit.run(), net.flush()]);
    expect(result[0]).toMatchObject({ accepted: false, refusal: "invalid" });
    expect(formOf(A)?.actions.submit.status).toBe("failed");
    expect(formOf(A)?.actions.submit.error).toMatch(/name is required/);
    expect(formOf(B)?.actions.submit.status).toBe("idle");
    expect(formOf(B)?.actions.submit.error).toBe("");
  });

  it("submit refused stale when someone else changed the form underneath", async () => {
    const { net, connect } = setup();
    const A = connect("a");
    const B = connect("b");
    await net.flush();
    formOf(A.client)?.fields.name.set("Lyon");
    mapOf(A.client).fields.picked.set({ lat: 45.76, lng: 4.84 });
    await net.flush();
    // B edits; A submits before seeing B's edit
    formOf(B.client)?.fields.description.set("changed by b");
    await net.toServer(B.link);
    const run = formOf(A.client)?.actions.submit.run();
    await net.toServer(A.link);
    await net.flush();
    expect(await run).toMatchObject({ accepted: false, refusal: "stale" });
    expect(formOf(B.client)?.actions.submit.status).toBe("idle");
    // A now saw the change: its second submit goes through
    const again = formOf(A.client)?.actions.submit.run();
    await net.flush();
    expect(await again).toMatchObject({ accepted: true });
  });

  it("an accepted submit removes the form everywhere and shows the result; New brings a form back", async () => {
    const { net, hub, connect } = setup();
    const A = connect("a").client;
    const B = connect("b").client;
    await net.flush();
    const form = formOf(A);
    form?.fields.name.set("Lyon");
    mapOf(A).fields.picked.set({ lat: 45.76, lng: 4.84 });
    await net.flush();
    const run = form?.actions.submit.run();
    await net.flush();
    expect(await run).toMatchObject({ accepted: true });
    for (const c of [A, B]) {
      expect(formOf(c)).toBeUndefined();
      const result = [...c.objects.values()].find((o) => o.type === "Result");
      expect(result?.data).toMatchObject({ name: "Lyon", lat: 45.76, lng: 4.84, submittedBy: "a" });
    }
    const result = [...B.objects.values()].find((o) => o.type === "Result");
    const again = result?.actions.new.run();
    await net.flush();
    expect(await again).toMatchObject({ accepted: true });
    for (const c of [A, B]) {
      expect(formOf(c)?.fields.name.value).toBe("");
      expect(mapOf(c).fields.picked.value).toBeNull();
    }
    expect(currentForm(hub)).toBeDefined();
  });
});

describe("restart", () => {
  it("serializes the hub to one JSON string; clients reconnect and see the same objects", async () => {
    const first = setup();
    const A = first.connect("a").client;
    const B = first.connect("b").client;
    await first.net.flush();
    formOf(A)?.fields.name.set("Draft name");
    formOf(B)?.fields.description.set("draft text");
    mapOf(B).fields.view.set(view(12, 34, 7));
    mapOf(A).fields.picked.set({ lat: 12, lng: 34 });
    await first.net.flush();
    const before = JSON.stringify([...A.objects.values()].map((o) => o.toJSON()));
    const mapBefore = mapOf(A);

    const text = first.hub.serialize();
    expect(typeof text).toBe("string");
    const hub = ViewHub.restore(text, viewTypes);
    startApp(hub);
    const second = setup(hub);
    for (const c of [A, B]) {
      const link = second.net.link();
      serveA2ui(hub, link.server, { projections: a2uiProjections });
      c.connect(link.client);
    }
    await second.net.flush();
    expect(JSON.stringify([...A.objects.values()].map((o) => o.toJSON()))).toBe(before);
    expect(mapOf(A)).toBe(mapBefore); // proxies kept across the reconnection
    expect(formOf(B)?.fields.name.value).toBe("Draft name");
    expect(mapOf(B).fields.view.value).toEqual(view(12, 34, 7));
    // and it keeps working
    formOf(B)?.fields.name.set("After restart");
    await second.net.flush();
    expect(formOf(A)?.fields.name.value).toBe("After restart");
    expect(hub.seq).toBeGreaterThan(JSON.parse(text).seq);
  });
});
