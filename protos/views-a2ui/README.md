# views-a2ui (PROTOTYPE, throwaway)

View objects stay on the publisher's side. Every subscriber speaks the A2UI protocol and
nothing else: a React renderer on `@a2ui/web_core`, a CLI text renderer, an agent and an
inspector. None of them knows that view objects exist. There are no proxies and no `objectType`.
Each subscriber gets surfaces, components and data models, and answers with A2UI actions and
`callAgentFunction` writes.

```
pnpm --dir protos/views-a2ui dev            # http://127.0.0.1:5317/  (and ?page=2)
pnpm --dir protos/views-a2ui test           # vitest, no browser
pnpm --dir protos/views-a2ui screenshots    # Playwright → screenshots/
```

## Architecture

```
 server process ───────────────────────────────────────────────────────────────────────────
  src/app/app.ts           scripted app: publishes map, form, note; handlers submit/reset/new;
       │                   access policy (canSee / canWrite)
       ▼
  src/views/hub.ts         ViewHub: objects, one sequence, per-field policy (draft | versioned |
       │                   continuous), access, change log, writer ids, serialize/restore
       │  HubEvent (published · field · changed · removed · action)
       ▼
  src/views/a2ui-server.ts serveA2ui(hub, endpoint) per connection  ◄── src/view-types/*
       │                   (reads each view type's declared A2UI form; nothing else does)
 ══════╪═══════ A2UI 1.0 frames (+ one `hello`) over a WebSocket / MessagePort ══════════════
       ▼
 browser page (or a Node test) ──────────────────────────────────────────────────────────────
  src/client/a2ui-client.ts  A2uiClient: web_core MessageProcessor + the profile-aware layer
       │                     (pending writes, acks, stale echoes, per-path policy, action runs)
       ├── src/renderers/react/        React catalog on web_core's NodeResolver + signals
       │       └── Map → map-widget.ts (Leaflet) + ContinuousBinding (bindSurfaceValue)
       ├── src/renderers/cli/          surfaceText / clientText (DOM-free)
       ├── src/agent/agent.ts          describeSurface / completeForm (from A2UI alone)
       └── src/renderers/panels/       inspector: raw frames of the page's clients
```

Page 1 runs the clients `react-1`, `cli-1` and `agent-1`. Page 2 runs `ops-2`, `cli-2` and
`agent-2`. The `ops-*` client is allowed to see the operator note. Each client has its own
WebSocket.

The core (`src/views/`) imports nothing from the DOM, React, Leaflet, `node:*` or statewalker.
The client layer and the CLI renderer have no DOM either, so the tests run every subscriber in
Node.

## How a view type declares its A2UI form

A view type keeps its A2UI form apart from the hub mechanics. It declares four things:

- the surface's components;
- which data-model path shows which field (each of those paths accepts writes, as a whole
  value);
- any read-only data;
- which A2UI event runs which action.

The hub never reads this declaration; only the server stub does.

```ts
// src/view-types/form.ts
export const FormType = defineViewType<Form>({
  type: "Form",
  create: (id) => new Form(id),                       // restore rebuilds objects with it
  a2ui: {
    // A2UI → object: data-model writes onto fields (only these paths are writable)
    fields: { "/name": "name", "/description": "description", "/lat": "lat", "/lng": "lng" },
    // events?: { "save": "submit" }                   // A2UI event → action (default: same name)
    // data?: (form) => ({ ... })                      // read-only data for bindings
    // object → A2UI: components (re-run on "changed"; sent only when they differ)
    components: (form) => [
      ui.card("root", "body"),
      ui.column("body", ["title", "name", "description", "coords", "actions", "submitStatus"]),
      ui.text("title", `## ${form.title}`),
      ui.textField("name", "/name", "Name", form.fields.name.schema, { required: true }),
      // … lat/lng: TextField variant "number", checks numeric(min,max): the schema, in standard A2UI
      ...ui.button("submit", "Submit", "submit", { primary: true }), // context {base: @/meta/version}
      ui.notice("submitStatus", "/meta/actions/submit/error"),        // the runner's outcome
    ],
  },
});
```

From the declaration and the object, the server derives three things:

- **Data model:** the `data`, then each field at its path, then `/meta/version`
  (`surfaceDataModel`).
- **Profile:** `{policies: {path: policy}, versionPath}` in the `createSurface` metadata
  (`surfaceProfile`).
- **Write routing:** `fieldAt` for incoming writes and `actionFor` for actions.

Field policies stay on the objects (`addField(name, schema, value, policy)`). An object with no
declared type gets a generic form (`genericFormFor`), with every field at `/fields/<name>`.

## Core API (`src/views/`)

| piece | API |
|---|---|
| `ViewObject` | `id, type, version, title, data, fields, actions`; `addField(name, schema, value, policy)`, `addAction(name, label, enabled)`, `value(field)` |
| `ViewHub` | `publish(obj)`, `remove(id)`, `write({id, field, value, by, writeId?, session?, base?, via?}) → Outcome`, `run({id, action, by, base, …}) → Promise<Outcome>`, `handle(type, action, handler)`, `subscribe(listener)`, `access = {canSee, canWrite}`, `serialize() → string`, `ViewHub.restore(text, types)` |
| `Outcome` | `{accepted: true, seq, duplicate?}` or `{accepted: false, refusal: "gone"\|"not-writable"\|"stale"\|"invalid"\|"disabled"\|"unhandled", detail?}` |
| policies | **draft**: last writer wins. **versioned**: a write with `base` is refused `stale` if someone else wrote after `base`. **continuous**: last writer wins, written as one value (no sub-paths). |
| idempotency | `writers["<by>#<session>"]` holds the last applied write id. A re-sent id at or below it is answered `duplicate` and not applied again. It survives `serialize`. |
| `serveA2ui(hub, endpoint)` | One A2UI connection. Applies `canSee`; refusals and action outcomes go only to the connection that caused them. |
| view types | `defineViewType`, `ui.{card,column,row,text,notice,textField,button}`, `checksFor`, `surfaceDataModel`, `surfaceProfile` |

## Client layer API (`src/client/`)

```ts
const client = new A2uiClient("react-1").connect(endpoint);   // hello; resend pending writes
client.onChange((surfaceId, change) => …);  // created|deleted|components|data|refusal|action
client.onFrame((dir, frame, clientId) => …); // the inspector
client.surfaceIds(); client.surface(id);     // web_core SurfaceModel
client.model(id);        // what to show: server model + pending writes + local overlays
client.serverModel(id);  // what the server last sent
client.policy(id, path); // "draft" | "versioned" | "continuous" | undefined (not writable)
await client.write(id, path, value);  // → {accepted, seq, duplicate?} | {accepted:false, refusal}
client.hasPending(id?, path?); client.refusals; client.lastRun(id, event); // → ActionOutcome

bindSurfaceValue(client, id, "/view", { apply, equals, throttleMs }) // → ContinuousBinding
withTree(surface, (root) => …) / treeOf(surface)  // resolved tree for the CLI and the agent
```

How the client layer handles each policy:

- **Pending writes** are layered over the server's value until their `agentFunctionResponse`
  arrives. An accepted write then shows the server's value, which by then is the write itself
  or something later. A refused write drops its layer and is recorded in `refusals` for this
  client only.
- **Stale echoes:** an `updateDataModel` that arrives before our write's response is older than
  the write, because the server answers on one ordered connection. The layer hides it. No seq
  or author goes on the wire.
- **Continuous** paths keep one write in flight. The newest value waits behind it, and the
  values it replaces resolve as `coalesced`.
- **Versioned** writes carry the `base` read from the server model's `versionPath`.
- **Actions:** the client adds `metadata.extensions.sw_views.actionId` and shows the run as
  `running` (a local overlay). The run settles when `/meta/actions/<event>` arrives with that
  id, or when the surface is deleted (`{status: "done", removed: true}`).
- **Reconnect:** `hello` lists the known surfaces. The server answers with `updateComponents`
  plus `updateDataModel "/"` for those, and `deleteSurface` for ones that are gone or hidden.
  The client then re-sends its pending writes with their original `functionCallId`.
- **Map:** `bindSurfaceValue` feeds the shown value into a DOM-free `ContinuousBinding`. That
  binding defers remote values during a gesture, throttles moves, never echoes an applied value
  back, and supports follow/unlinked. Center and zoom are one value at `/view`.

## Profile extensions

| # | extension | why | standard A2UI 1.0 (web_core 0.15)? |
|---|---|---|---|
| 1 | `{hello: {clientId, knownSurfaces, supportedCatalogIds}}` client frame | The subscriber's identity is needed for `canSee`/`canWrite`. A reconnect must resume surfaces, because web_core refuses a `createSurface` for an id it already has. | **No.** This is the only non-standard frame. It belongs to the transport handshake, which A2UI leaves out. |
| 2 | Writes as `callAgentFunction {"@call": "setData", args: {path, value, base?}}`, answered by `agentFunctionResponse` (`{seq, duplicate?}` or `error {code: <refusal>, message}`) | A2UI 1.0 has no client→server data-model write. `sendDataModel` only syncs the whole model with an action, with no ack and no refusal. | Yes: standard messages plus a catalog function (`setData` is declared in the catalog). |
| 3 | `functionCallId = "<session>-<n>"` | Idempotent re-send after a reconnect or a server restart | Yes: a convention inside a standard field |
| 4 | `createSurface.metadata.extensions.sw_views = {policies: {path: policy}, versionPath}` | The client layer needs the per-path policy (coalescing, base) and must know which paths are writable. | Yes (the extension point). The policy vocabulary is ours. |
| 5 | `/meta/version` in the data model; button context `base: {"@path": "/meta/version"}` | Versioned submits ("someone changed it since you looked") | Yes: plain data plus a standard context binding |
| 6 | `action.metadata.extensions.sw_views.actionId`, outcome at `/meta/actions/<event> = {status, error, actionId}` sent only to the runner | A2UI actions have no reply. The outcome (invalid, stale) must reach the one who pressed, and only them. | Yes: an extension point plus a per-connection data-model update. **Gap:** a run whose success deletes its own surface has no place for its outcome. |
| 7 | Component `metadata.extensions.sw_views.tone = "error"` | Renderers style the outcome text as an error | Yes (an extension point). Optional. |
| 8 | `Map` catalog component (`view`, `picked`, `markers` bindable) | The shared map | Yes: a custom catalog component (`Catalog.fromJson`) |

The field schema reaches the agent through standard A2UI and needs no extension. The TextField
`variant` (`number`, `longText`) gives the kind of value. The `checks` (`required`,
`numeric(min, max)`, `length(max)`) give the rest, and web_core evaluates them for the human
renderers too.

## What web_core gave, and where it was in the way

**What it gave:**

- strict validation of every frame;
- the data model and bindings, including `WritableBinding.path` for a custom component's props;
- reactive `checks`, which give `isValid` and `validationErrors` for free;
- `NodeResolver`, which turns surfaces into component nodes with stable identity, so the
  Leaflet map is never remounted;
- `formatString`;
- the zod schemas, which the tests use to validate both directions (`AgentToRenderer`, `Action`,
  `CallAgentFunction`).

**Where it was in the way:**

- `WritableBinding.set` only writes web_core's local data model. The renderer must send
  writes to the client layer itself, and a component that calls `.set` diverges silently.
- There is no write message (see extensions 2 and 6). The client keeps a copy of the server's
  model beside web_core's and feeds web_core the merged value.
- A surface id must be unique for the renderer's lifetime. Re-creating a surface after a
  reconnect is a validation error, so the client deletes its copy first.
- Component ids must be UAX #31 identifiers (`submit-label` is refused). The error comes only at
  runtime, and it refuses the whole surface.
- Button has no `enabled`, so a disabled action can only be shown through checks or data.
- One `updateDataModel` carries one path. A field write therefore costs two frames: the field
  and `/meta/version`.
- `formatString` uses `${/path}`, which Biome flags as a misplaced JS template (`format()` in
  `result.ts`).
- Zod is not importable on its own. Signals are typed without `.peek()` (use `peekValue`).

## Lessons learned

- The **standard messages are enough** for everything except the handshake. Each mechanism has a
  standard place: acks and refusals in `callAgentFunction`/`agentFunctionResponse`, the field
  schema in `checks`, versions in a context binding, policies and action ids in metadata
  extensions.
- **Ordering solves stale echoes.** The server answers on the same ordered connection, so an
  update that arrives before a write's response is older than the write. Nothing like a
  seq/author needs to go on the wire.
- **The A2UI form must be declared per type, not derived.** Layout and the field-to-path mapping
  are what make the surface usable by people and by agents. Deriving them generically (the
  fallback form) works, but it is poor for both.
- **An agent needs nothing beyond A2UI:** labels, variants, checks and a primary button are a
  usable schema. It completed the form in the same way the React user does.
- **Access control is natural at the surface level.** A hidden object is never sent, and a
  write to it is refused as `gone`, the same answer as for an object that does not exist.
- **Refusals reaching only their sender** falls out of per-connection replies. Making the runner's
  outcome visible needs per-connection data (`/meta/actions/...`), which the server stub must
  merge into every full-model update it sends to that connection.
- The **continuous binding** only needs one input: "the value as shown" (server plus own
  pending writes). Feeding it that makes echo suppression and gesture deferral independent of
  the transport.

## Open questions for `@statewalker/shared-views`

1. **Handshake:** keep `hello` as a profile frame, or move identity and resume into the
   transport, for example a WebSocket subprotocol or URL?
2. **Writes:** should `setData` be the profile's write primitive, or should we propose a
   standard client-to-server data-model write to A2UI? There are also partial writes (below a
   field's path) and batching several writes into one ack.
3. **Outcomes of self-deleting runs:** use a surface-independent channel (for example a
   per-connection "inbox" surface), or a `replacedBy` hint in `deleteSurface`'s extension?
4. **Multi-path updates:** one field write costs two `updateDataModel` frames. Accept that,
   move the version into each field's value, or bundle at the transport level?
5. **Policy vocabulary:** are draft, versioned and continuous enough? What about append-only
   lists, and per-path policies below a field?
6. **Access:** should `canWrite` refusals be visible in the surface (read-only TextFields) so
   agents do not try? This needs an extension, or a standard read-only flag.
7. **Restart:** the writer ids (`by#session`) are kept forever in the prototype. They need
   expiry, and a story for sessions that never come back.
8. **Schema richness:** checks cover required, range and length. Enums and nested objects
   (`picked {lat, lng}`) have no standard TextField form. Should those go through custom
   components or a schema in an extension?
9. **Several surfaces per object** (a compact and a detailed form), and one surface spanning
   objects: should the declaration allow either?
