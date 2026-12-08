// PROTOTYPE - throwaway. The client side of the A2UI stream: surfaces (components and data
// model) with optimistic two-way binding. Any A2UI renderer can sit on it; the client stub builds
// proxy objects on it.
//
// Conflict policy (client half):
// - a write is applied locally at once and kept as pending until the server echoes it (the echo
//   carries this client's writeId) or refuses it;
// - while a path has pending writes the server's values for it are not shown: the pending value
//   wins (the server echoes of older states are stale for this client);
// - when the last pending write of a path is acknowledged, the server's current value is shown:
//   the client's own value if it was the last writer, the later writer's otherwise.

import {
  type ClientMessage,
  type Component,
  getPath,
  type ServerMessage,
  setPath,
} from "./a2ui.ts";
import { type Endpoint, onMessages } from "./endpoint.ts";
import type { Json } from "./observable.ts";
import type { ActionResult, ActionStatus, WriteResult } from "./view-object.ts";

interface Pending {
  surfaceId: string;
  writeId: number;
  path: string;
  value: unknown;
  resolve: (r: WriteResult) => void;
}

interface RunningAction {
  surfaceId: string;
  name: string;
  resolve: (r: ActionResult) => void;
}

export interface Surface {
  id: string;
  title?: string;
  objectType?: string;
  components: Map<string, Component>;
  /** The data model as the server last sent it. */
  server: Json;
  /** Seen in the current (re)connection's snapshot. */
  seen: boolean;
  /** Local state of actions run from here: status and refusal, never shared. */
  local: Record<string, { status: ActionStatus; error: string }>;
}

export type SurfaceChange = "created" | "components" | "data" | "deleted";

export class A2uiConnection {
  readonly surfaces = new Map<string, Surface>();
  private pending: Pending[] = [];
  private readonly running = new Map<number, RunningAction>();
  private readonly listeners = new Set<(surfaceId: string, change: SurfaceChange) => void>();
  private nextWriteId = 1;
  private nextActionId = 1;
  private endpoint?: Endpoint;
  private offMessages?: () => void;
  private inSnapshot = false;
  /** The last server seq seen. */
  seq = 0;

  constructor(readonly clientId: string) {}

  /** Connects (or reconnects) and asks for every surface. */
  connect(endpoint: Endpoint): void {
    this.offMessages?.();
    this.endpoint = endpoint;
    // Writes in flight on a dead connection are dropped; their surfaces show the server's values.
    for (const p of this.pending)
      p.resolve({ accepted: false, refusal: "gone", detail: "reconnected" });
    this.pending = [];
    for (const s of this.surfaces.values()) s.seen = false;
    this.inSnapshot = true;
    this.offMessages = onMessages(endpoint, (m) => this.receive(m as ServerMessage));
    this.send({ hello: { clientId: this.clientId } });
  }

  onChange(listener: (surfaceId: string, change: SurfaceChange) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** The data model as shown here: the server's, then the pending writes, then local action
   * state. */
  model(surfaceId: string): Json {
    const s = this.surfaces.get(surfaceId);
    if (!s) return {};
    let m = structuredClone(s.server);
    for (const p of this.pending) if (p.surfaceId === surfaceId) m = setPath(m, p.path, p.value);
    for (const [name, st] of Object.entries(s.local)) {
      if (getPath(m, `/actions/${name}`) !== undefined) {
        setPath(m, `/actions/${name}/status`, st.status);
        setPath(m, `/actions/${name}/error`, st.error);
      }
    }
    return m;
  }

  hasPending(surfaceId: string, path?: string): boolean {
    return this.pending.some((p) => p.surfaceId === surfaceId && (!path || covers(path, p.path)));
  }

  /** A two-way binding report: applied here at once, sent to the server. */
  write(surfaceId: string, path: string, value: unknown): Promise<WriteResult> {
    const writeId = this.nextWriteId++;
    return new Promise((resolve) => {
      const p: Pending = { surfaceId, writeId, path, value, resolve };
      this.pending.push(p);
      this.emit(surfaceId, "data");
      this.send({ updateDataModel: { surfaceId, path, value, writeId } });
    });
  }

  action(surfaceId: string, name: string, context: Json = {}, sourceComponentId?: string) {
    const actionId = this.nextActionId++;
    const s = this.surfaces.get(surfaceId);
    const version = (s?.server.version as number) ?? 0;
    if (s) s.local[name] = { status: "running", error: "" };
    this.emit(surfaceId, "data");
    return new Promise<ActionResult>((resolve) => {
      this.running.set(actionId, { surfaceId, name, resolve });
      this.send({
        action: { surfaceId, name, sourceComponentId, context, actionId, version },
      });
    });
  }

  // ---- internals ------------------------------------------------------------------------------

  private send(m: ClientMessage) {
    this.endpoint?.postMessage(JSON.stringify(m));
  }

  private emit(surfaceId: string, change: SurfaceChange) {
    for (const l of [...this.listeners]) l(surfaceId, change);
  }

  private receive(m: ServerMessage) {
    if ("createSurface" in m) {
      const { surfaceId, title, objectType } = m.createSurface;
      const existing = this.surfaces.get(surfaceId);
      if (existing && existing.objectType === objectType) {
        existing.seen = true;
        existing.title = title;
        return;
      }
      if (existing) this.drop(surfaceId);
      this.surfaces.set(surfaceId, {
        id: surfaceId,
        title,
        objectType,
        components: new Map(),
        server: {},
        seen: true,
        local: {},
      });
      this.emit(surfaceId, "created");
    } else if ("updateComponents" in m) {
      const s = this.surfaces.get(m.updateComponents.surfaceId);
      if (!s) return;
      for (const c of m.updateComponents.components) s.components.set(c.id, c);
      this.emit(s.id, "components");
    } else if ("updateDataModel" in m) {
      const { surfaceId, path, value, seq, by, writeId } = m.updateDataModel;
      const s = this.surfaces.get(surfaceId);
      if (!s) return;
      s.server = setPath(s.server, path, value);
      if (seq !== undefined) {
        s.server.version = seq;
        this.seq = Math.max(this.seq, seq);
      }
      if (by === this.clientId && writeId !== undefined)
        this.ack(writeId, { accepted: true, seq: seq ?? 0 });
      this.emit(surfaceId, "data");
    } else if ("deleteSurface" in m) {
      this.drop(m.deleteSurface.surfaceId);
    } else if ("writeResult" in m) {
      const { writeId, ...result } = m.writeResult;
      this.ack(writeId, result as WriteResult);
    } else if ("actionResult" in m) {
      const { actionId, surfaceId, name, ...result } = m.actionResult;
      const r = result as ActionResult;
      const run = this.running.get(actionId);
      this.running.delete(actionId);
      const s = this.surfaces.get(surfaceId);
      if (s) {
        s.local[name] = r.accepted
          ? { status: "done", error: "" }
          : { status: "failed", error: `${r.refusal}${r.detail ? `: ${r.detail}` : ""}` };
        this.emit(surfaceId, "data");
      }
      run?.resolve(r);
    } else if ("snapshotEnd" in m) {
      this.inSnapshot = false;
      this.seq = Math.max(this.seq, m.snapshotEnd.seq);
      for (const s of [...this.surfaces.values()]) if (!s.seen) this.drop(s.id);
    }
  }

  /** Writes on one connection are handled in order: an answer to one answers the earlier ones. */
  private ack(writeId: number, result: WriteResult) {
    const done = this.pending.filter((p) => p.writeId <= writeId);
    if (!done.length) return;
    this.pending = this.pending.filter((p) => p.writeId > writeId);
    for (const p of done) {
      p.resolve(p.writeId === writeId ? result : { accepted: true, seq: 0 });
      if (!result.accepted) this.emit(p.surfaceId, "data");
    }
  }

  private drop(surfaceId: string) {
    if (!this.surfaces.delete(surfaceId)) return;
    this.pending = this.pending.filter((p) => {
      if (p.surfaceId !== surfaceId) return true;
      p.resolve({ accepted: false, refusal: "gone" });
      return false;
    });
    this.emit(surfaceId, "deleted");
  }

  /** Whether the initial snapshot of the current connection is still arriving. */
  get loading(): boolean {
    return this.inSnapshot;
  }
}

/** `a` covers `b`: equal, or one is a prefix path of the other. */
function covers(a: string, b: string) {
  const pa = `${a.replace(/\/$/, "")}/`;
  const pb = `${b.replace(/\/$/, "")}/`;
  return pa.startsWith(pb) || pb.startsWith(pa);
}
