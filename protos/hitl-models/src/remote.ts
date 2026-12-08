// PROTOTYPE - throwaway. The remote face: models over a MessagePort in plain JSON messages.
// The server reads only the slot (and each model's onUpdate); the client builds proxy models of
// the same classes and registers them in its own slot, so the same views work on both sides.
// A proxy's `set`/`run` send writes; the server's `changed` comes back through `fromJSON`.

import type { Slots } from "@statewalker/shared-slots";
import {
  type Answerer,
  type DisplayModel,
  isForm,
  type ModelBackend,
  modelFromJSON,
  modelSlot,
  type WriteResult,
} from "./models.ts";

type Json = Record<string, unknown>;

export type Write =
  | { op: "set"; address: string; field: string; value: unknown; by: Answerer }
  | { op: "run"; address: string; action: string; input: Json; version?: number; by: Answerer };

export type ClientMessage = { type: "subscribe" } | { type: "write"; id: number; write: Write };

export type ServerMessage =
  | { type: "snapshot"; models: Json[] }
  | { type: "changed"; model: Json }
  | { type: "removed"; address: string }
  | ({ type: "accepted" | "refused"; id: number } & WriteResult);

const GONE: WriteResult = { accepted: false, refusal: "gone" };

function perform(model: DisplayModel | null, w: Write): Promise<WriteResult> {
  if (!model) return Promise.resolve(GONE);
  if (w.op === "run") {
    const a = model.actions[w.action];
    return a ? a.run(w.input, w.by, w.version) : Promise.resolve(GONE);
  }
  const f = isForm(model) ? model.fields[w.field] : undefined;
  return f ? f.set(w.value, w.by) : Promise.resolve({ accepted: false, refusal: "not-writable" });
}

export function serveModels(slots: Slots, port: MessagePort): () => void {
  const watched = new Map<string, () => void>();
  let offSlot = () => {};
  const send = (m: ServerMessage) => port.postMessage(JSON.stringify(m));
  port.onmessage = async (e: MessageEvent<string>) => {
    const m = JSON.parse(e.data) as ClientMessage;
    if (m.type === "subscribe") {
      let initial: Json[] | undefined = [];
      offSlot = slots.observe(modelSlot, (entries) => {
        for (const [address, model] of entries) {
          if (watched.has(address)) continue;
          watched.set(
            address,
            model.onUpdate(() => send({ type: "changed", model: model.toJSON() })),
          );
          if (initial) initial.push(model.toJSON());
          else send({ type: "changed", model: model.toJSON() });
        }
        for (const [address, off] of watched) {
          if (entries.has(address)) continue;
          off();
          watched.delete(address);
          send({ type: "removed", address });
        }
      });
      send({ type: "snapshot", models: initial });
      initial = undefined;
    } else {
      const result = await perform(slots.get(modelSlot, m.write.address), m.write);
      send({ type: result.accepted ? "accepted" : "refused", id: m.id, ...result });
    }
  };
  port.start();
  return () => {
    offSlot();
    for (const off of watched.values()) off();
    port.close();
  };
}

/** The client: proxy models in `slots`, writes over the port. */
export class RemoteModels implements ModelBackend {
  private readonly proxies = new Map<string, { model: DisplayModel; dispose: () => void }>();
  private readonly pending = new Map<number, (r: WriteResult) => void>();
  private nextId = 0;
  readonly ready: Promise<void>;

  constructor(
    private readonly port: MessagePort,
    readonly slots: Slots,
  ) {
    let resolveReady = () => {};
    this.ready = new Promise((r) => {
      resolveReady = r;
    });
    port.onmessage = (e: MessageEvent<string>) => {
      const m = JSON.parse(e.data) as ServerMessage;
      if (m.type === "snapshot") {
        for (const json of m.models) this.changed(json);
        resolveReady();
      } else if (m.type === "changed") this.changed(m.model);
      else if (m.type === "removed") {
        this.proxies.get(m.address)?.dispose();
        this.proxies.delete(m.address);
      } else {
        const { type: _t, id, ...result } = m;
        this.pending.get(id)?.(result as WriteResult);
        this.pending.delete(id);
      }
    };
    port.start();
    this.post({ type: "subscribe" });
  }

  private changed(json: Json) {
    const address = json.address as string;
    const known = this.proxies.get(address);
    if (known) known.model.fromJSON(json);
    else {
      const model = modelFromJSON(json, this);
      this.proxies.set(address, { model, dispose: this.slots.register(modelSlot, address, model) });
    }
  }

  private post(m: ClientMessage) {
    this.port.postMessage(JSON.stringify(m));
  }

  private write(write: Write): Promise<WriteResult> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.post({ type: "write", id, write });
    });
  }

  setField(address: string, field: string, value: unknown, by: Answerer) {
    return this.write({ op: "set", address, field, value, by });
  }

  run(address: string, action: string, input: Json, by: Answerer, version?: number) {
    return this.write({ op: "run", address, action, input, version, by });
  }

  close() {
    for (const p of this.proxies.values()) p.dispose();
    this.proxies.clear();
    this.port.close();
  }
}
