// PROTOTYPE - throwaway. The remote face: state data over a MessagePort in plain JSON messages.
// The client is a StateDataSource, so `mirrorStateData(client, slots)` gives the remote side the
// same slot, and the same views work there unchanged.

import type { StateDataSource } from "./adapter.ts";
import type { StateDataChange } from "./engine.ts";
import type { StateData, WriteRequest, WriteResult } from "./state-data.ts";

export type ClientMessage =
  | { type: "subscribe" }
  | { type: "write"; id: number; write: WriteRequest };

export type ServerMessage =
  | { type: "snapshot"; entries: StateData[] }
  | { type: "changed"; data: StateData }
  | { type: "removed"; address: string }
  | ({ type: "accepted" | "refused"; id: number } & WriteResult);

export function serveStateData(source: StateDataSource, port: MessagePort): () => void {
  let off = () => {};
  const send = (m: ServerMessage) => port.postMessage(JSON.stringify(m));
  port.onmessage = async (e: MessageEvent<string>) => {
    const m = JSON.parse(e.data) as ClientMessage;
    if (m.type === "subscribe") {
      off();
      let entries: StateData[] | undefined = [];
      off = source.observe((c) => {
        if (entries && c.type === "set") entries.push(c.data);
        else send(c.type === "set" ? { type: "changed", data: c.data } : c);
      });
      send({ type: "snapshot", entries });
      entries = undefined;
    } else {
      const result = await source.write(m.write);
      send({ type: result.accepted ? "accepted" : "refused", id: m.id, ...result });
    }
  };
  port.start();
  return () => {
    off();
    port.close();
  };
}

export class RemoteStateData implements StateDataSource {
  private readonly listeners = new Set<(change: StateDataChange) => void>();
  private readonly entries = new Map<string, StateData>();
  private readonly pending = new Map<number, (r: WriteResult) => void>();
  private nextId = 0;
  readonly ready: Promise<void>;

  constructor(private readonly port: MessagePort) {
    let resolveReady = () => {};
    this.ready = new Promise((r) => {
      resolveReady = r;
    });
    port.onmessage = (e: MessageEvent<string>) => {
      const m = JSON.parse(e.data) as ServerMessage;
      if (m.type === "snapshot") {
        for (const data of m.entries) this.change({ type: "set", data });
        resolveReady();
      } else if (m.type === "changed") this.change({ type: "set", data: m.data });
      else if (m.type === "removed") this.change(m);
      else {
        const { type: _t, id, ...result } = m;
        this.pending.get(id)?.(result as WriteResult);
        this.pending.delete(id);
      }
    };
    port.start();
    this.post({ type: "subscribe" });
  }

  private post(m: ClientMessage) {
    this.port.postMessage(JSON.stringify(m));
  }

  private change(c: StateDataChange) {
    if (c.type === "set") this.entries.set(c.data.address, c.data);
    else this.entries.delete(c.address);
    for (const l of [...this.listeners]) l(c);
  }

  observe(listener: (change: StateDataChange) => void): () => void {
    for (const data of this.entries.values()) listener({ type: "set", data });
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  write(w: WriteRequest): Promise<WriteResult> {
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.post({ type: "write", id, write: w });
    });
  }

  close() {
    this.port.close();
  }
}
