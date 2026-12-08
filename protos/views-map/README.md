# views-map: shared UI objects over A2UI

PROTOTYPE - throwaway. It tries out an agnostic UI-object layer, a future
`@statewalker/shared-views`. `src/views/` depends on nothing: no FSM, no platform, no other
statewalker package, no DOM, React, Leaflet or `node:*`. An app core publishes reactive,
serializable objects: a shared map, a form and a result. Several subscribers show them at the
same time through three different renderers.

```sh
pnpm test          # tests/views.test.ts: hub, stubs, conflict policy, restart (no browser)
pnpm typecheck
pnpm check         # Biome
pnpm dev           # node scripts/dev.mjs → http://127.0.0.1:5317/ and ?page=2
pnpm screenshots   # node scripts/screenshots.mjs → screenshots/*.png (Playwright)
```

## Architecture

```
 Node server (scripts/dev.mjs: http + Vite middleware + ws on /ws)
 ┌───────────────────────────────────────────────────────────────────────────────┐
 │ src/app/app.ts  ── publish / remove / write / handle(type, action) ──┐        │
 │   MapView, Form, Result (src/app/types.ts)                           ▼        │
 │                                             ViewHub (src/views/hub.ts)        │
 │                                 objects · seq · ordered HubEvents · snapshot  │
 │                                     │ subscribe                │ subscribe    │
 │                   serveA2ui (one per connection)       serveJson              │
 └─────────────────────────────┼────────────────────────────────┼────────────────┘
          A2UI messages + extensions (ws)                plain JSON (ws)
          ▲ updateDataModel (writes), action                     │
 Browser page (one per window, ?page=2 for a second one)         │
   ├─ A2uiConnection ─ ViewClient: proxy objects ─ React registry │  (column 1)
   ├─ A2uiConnection ─ A2uiRenderer: catalog + custom Map         │  (column 2)
   └─ JsonViewClient ─ inspector: objects as text + change log ◀──┘  (column 3)
```

Each column has its own WebSocket, so each is a separate subscriber with its own client id
(`react-1`, `a2ui-1`, `inspector-1`; `-2` on the second page). Both maps use the same
Leaflet adapter, `src/renderers/map-widget.ts`. It feeds the DOM-free `ContinuousBinding` from
`src/views/continuous.ts`, and its tiles are drawn on canvas (`tiles.ts`), so it works offline.

## API

### For app authors (server side)

```ts
const hub = new ViewHub(viewTypes);                 // type name → class
hub.publish(new MapView("map"));                     // appears in every subscriber
hub.remove(form.id);                                 // disappears everywhere
hub.write({ id, field, value, by: "app", via?: "sync" }); // or field.set(v) on a hub object
hub.handle("Form", "submit", ({ object, input, by, hub }) =>
  problems ? { refusal: "invalid", detail } : undefined);  // bound by type: survives restore
hub.subscribe((e: HubEvent) => ...);                  // published | field | changed | removed | action
obj.data = {...}; obj.notify();                       // any other change: one "changed" event
const text = hub.serialize(); ViewHub.restore(text, viewTypes); // restart
```

An object class declares its own fields and actions:

```ts
class Form extends ViewObject {
  override type = "Form";
  constructor(id: string) {
    super(id);
    this.addField("lat", { title: "Latitude", type: "number", minimum: -90, maximum: 90 }, "");
    this.addAction("submit", "Submit");
  }
}
```

- `ViewObject`: `id`, `type`, `version` (the hub seq of its last change), `title`, `data`
  (read-only display data), `fields`, `actions`. It is observable and JSON-serializable, and
  `fromJSON` updates its fields and actions in place.
- `Field`: `name`, `label`, `schema` (a small JSON Schema subset with `x-merge`,
  `x-continuous` and `x-widget` hints), `value`, `seq`, `by`, `error` (the schema check, run by
  the hub on each write), and `set(value) → Promise<WriteResult>`.
- `Action`: `name`, `label`, `enabled`, `status` (`idle|running|done|failed`, kept locally),
  `error`, and `run(input) → Promise<ActionResult>`.

### For renderer authors

Objects (React, column 1): `new ViewClient(clientId, viewTypes).connect(endpoint)` rebuilds the
hub's objects as instances of the same classes. A renderer reads them, observes them with
`onUpdate`, and calls `field.set` and `action.run`. It cannot tell a proxy from a hub object. The
registry maps a type to a component, `{ MapView, Form, Result }`, and anything else falls back to
`GenericComponent`.

A2UI only (column 2): `new A2uiConnection(clientId).connect(endpoint)` gives the surfaces
(components and data model). `connection.model(id)` is the data model as shown here, with
pending writes and local action state laid over the server's. `write(surfaceId, path, value)`
reports a two-way binding. `action(...)` runs an A2UI action. The renderer only sees
components. Its catalog has `Text`, `Row`, `Column`, `Card`, `TextField`, `Button` and the custom
`Map`.

Continuous widgets: wire the widget's events to `ContinuousBinding`. Call `begin`, `move` and
`end` from the widget, `remote(v)` for every change of the shared value, `setFollow(bool)` for
the local follow toggle, and `quiet(fn)` for programmatic changes such as a resize.

Plain JSON (column 3): `new JsonViewClient(endpoint)` keeps `objects` and a change `log`;
`formatEvent(e)` prints one CLI-style line per event.

### Stubs and transport

```ts
serveA2ui(hub, endpoint, { projections: { MapView: mapProjection } }); // others: defaultProjection
serveJson(hub, endpoint);
interface Endpoint { postMessage(s: string); addEventListener("message", ({ data }) => ...) }
```

Anything that carries strings works as an endpoint: a MessagePort, a WebSocket wrapped in a few
lines (`ws-endpoint.ts`, `dev.mjs`), or the in-memory queue network in `tests/support.ts`, where
the tests choose the delivery order.

## Conflict policy

| what | policy |
|---|---|
| order | The hub is the authority. Every change gets the next `seq`. Writes carry the client id (`by`) and that client's `writeId`; runs carry the object version the client saw (`base`). |
| map view | `view = { center, zoom }` is **one field**, written atomically, so it never tears. It is last-writer-wins in hub order. |
| optimistic writes | The client applies its own write at once and keeps it pending. While a path has pending writes, server values for that path are not shown: echoes of older states are stale for this client. The server's echo with this client's `writeId` acknowledges the write (writes on one connection are processed in order, so it also acknowledges the earlier ones), and a refusal (`writeResult`) drops it. Once nothing is pending, the server's current value shows: this client's own value if it wrote last, otherwise the later writer's. |
| no echo loop | `ContinuousBinding.apply` runs with the widget's events suppressed, so a programmatic `setView` never writes. Resizes go through `quiet`. |
| gestures | A remote view arriving during a drag or zoom is deferred. At the end of the gesture the final value is written at once. If the gesture wrote anything, the deferred value is dropped, because the user's write comes later in the server's order. If it wrote nothing (a click), the deferred value is applied. |
| throttling | During a gesture the binding writes at most once per 50 ms, including the trailing write, and makes a final write on `moveend`. |
| follow | Each map has a local "follow shared view" toggle. When unlinked, the map keeps its own view: nothing is published and nothing is applied. When linked again, it jumps to the shared view. |
| drafts | `name`, `description`, `lat` and `lng` are last-writer-wins per field. Field errors come from the schema and are shared. |
| submit | First wins. A run is refused `stale` if anyone **else** changed the object after `base`, and `invalid` if the app's validation fails. The `actionResult` goes only to the sender, and action `status`/`error` are local to that connection, so the refusal is shown only there. |
| derived writes | The app's sync between `picked` and `lat`/`lng` writes with `via: "sync"`, keeping the original writer. It is never synced back, and it makes a submit stale only for others. |
| restart | `hub.serialize()` produces one JSON string holding the seq and every object, drafts and the map view included. On reconnect a client gets a fresh snapshot ending in `snapshotEnd`. Proxies of objects that still exist are kept, and the others are dropped. |

The tests (`tests/views.test.ts`, 13 cases) cover the following: publishing and removing reach
A2UI and JSON subscribers; concurrent pans converge to the server's order and B never shows A's
older value; center and zoom never tear across three clients; applying a remote view does not
write; views are deferred during a gesture and then reconciled; writes are throttled with a
final write; an unlinked view keeps its own view; drafts are last-writer-wins; pick and lat/lng
sync both ways; `invalid` and `stale` submits reach only the submitter; an accepted submit
leads to the result and then to "New"; and a restart through one JSON string keeps the objects.

## How A2UI carries the objects

- One object is one surface (`surfaceId = id`). `createSurface` carries **`objectType`**, an
  extension that lets a stub rebuild the right class.
- Components come from the projection of the object's type on the server.
  `defaultProjection` gives a Card with data rows, a `TextField` per field (`value` bound to
  `/fields/<f>/value`), an error `Text` (`/fields/<f>/error`), and a `Button` per action
  (`enabled` bound to `/actions/<a>/enabled`) with an error `Text` (`/actions/<a>/error`).
  `MapView` uses its own projection: `Map { view, picked, markers }`, a **custom component** in
  the catalog.
- The data model **is the object's JSON**. A field write is broadcast as
  `updateDataModel { path: "/fields/<f>", value: <field JSON> }`, and any other change replaces
  `/`.

Extensions and conventions A2UI v0.9 needed:

1. **Versions**: every server `updateDataModel` carries `seq`, and the client sets `/version`
   from it. `action` carries `version`, the base used for the `stale` check, and an `actionId`.
2. **Two-way binding reports**: the client sends `updateDataModel { surfaceId, path, value,
   writeId }`. The server echo carries `by` and `writeId`, which serves as the acknowledgement.
   `writeResult` reports a refused write.
3. **Results to one client**: `actionResult { actionId, accepted, refusal?, detail? }`.
4. **Session**: the client sends `hello { clientId }`, and the server ends the initial snapshot
   with `snapshotEnd { seq }` so that a reconnecting client can drop surfaces that are gone.
5. **Custom component**: `Map`, with a two-way `view` and `picked` and a bound `markers`.
6. **Local state in bindings**: `/actions/<a>/status|error` are filled by the client
   connection, not the server. A2UI has no notion of per-viewer state, so it is a convention.

## Lessons learned

What worked:

- **One object model, three faces.** The same hub feeds React (through proxies of the same
  classes), a renderer that only knows A2UI, and a JSON inspector. Adding a subscriber kind is a
  stub plus a renderer, and the app is unchanged.
- **The data model as the object's JSON** made the A2UI projection and the proxy rebuild
  trivial. The client stub is about 80 lines on top of `A2uiConnection`.
- **The conflict policy splits cleanly.** Ordering and last-writer-wins live in the hub,
  pending and acknowledgement handling in the A2UI client (shared by both browser renderers),
  and gestures, throttling and echo suppression in a DOM-free binding (shared by both Leaflet
  maps). Each half can be tested without a browser.
- **Handlers bound by type** (`hub.handle("Form", "submit", ...)`) make restore easy: no
  closures need re-binding per instance.
- **"Stale" means changed by someone else**: comparing against `base` alone would refuse a
  client's own submit right after its own drafts. The hub keeps a short `(seq, by)` log per
  object for this check.

What was hard:

- **Leaflet fires the same events for user and programmatic moves**, including resizes
  (`invalidateSize`). Without the `applying`/`quiet` guard, the page wrote a view on load.
- **Hub events must be queued.** The app reacts to a field event by writing other fields, and
  naive synchronous dispatch delivered event N+1 to some listeners before event N. The hub now
  drains a queue.
- **Derived writes loop** (picked → lat → picked with the old lng) unless they are tagged and
  ignored (`via: "sync"`).
- **Numeric inputs vs drafts**: typing `48.` must not become `48`. A text is written as a
  number only when it round-trips exactly, so a draft may hold a string. The schema error then
  shows, and only submit enforces.

What is missing for a real `@statewalker/shared-views`:

- Authorization and per-subscriber visibility (who may write which field, who sees which
  object), and the A2UI `slot`/layout of surfaces beyond "main".
- Resending pending writes after a reconnect. Today they are dropped, and the server's value
  wins.
- Partial updates: a non-field change re-sends the whole object (`/`), and the change log for
  `stale` is in memory only (after a restore any older `base` is stale).
- A merge policy registry beyond last-writer-wins (for example text CRDTs for long drafts) and
  `x-merge` actually acted on.
- A schema check that is more than a subset, `oneOf`/`enum` widgets, and a real A2UI catalog
  negotiation (the client should tell the server which components it supports, `Map` included).
- Backpressure and coalescing of continuous writes on the server side. The client throttles,
  but the hub broadcasts every write.
- Keeping the trimmed A2UI types in step with the A2UI spec, and moving the extensions into
  something the spec or a statewalker profile names.
