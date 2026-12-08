// PROTOTYPE - throwaway. A plain-JSON subscriber (no A2UI): keeps the objects' JSON and the change
// log, for CLI-like views and inspectors.

import { type Endpoint, onMessages } from "./endpoint.ts";
import type { HubEvent } from "./hub.ts";
import type { Json } from "./observable.ts";
import type { JsonServerMessage } from "./server-stub.ts";

export class JsonViewClient {
  readonly objects = new Map<string, Json>();
  readonly log: HubEvent[] = [];
  seq = 0;
  private readonly listeners = new Set<() => void>();

  constructor(
    endpoint: Endpoint,
    readonly keepLog = 200,
  ) {
    onMessages(endpoint, (m) => this.receive(m as JsonServerMessage));
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private receive(m: JsonServerMessage) {
    if ("snapshot" in m) {
      this.objects.clear();
      for (const o of m.snapshot.objects) this.objects.set(o.id as string, o);
      this.seq = m.snapshot.seq;
    } else {
      const e = m.event;
      this.log.push(e);
      if (this.log.length > this.keepLog) this.log.shift();
      this.seq = Math.max(this.seq, e.seq);
      const obj = this.objects.get(e.id);
      if (e.kind === "published") this.objects.set(e.id, e.object);
      else if (e.kind === "changed") this.objects.set(e.id, e.object);
      else if (e.kind === "removed") this.objects.delete(e.id);
      else if (e.kind === "field" && obj) {
        (obj.fields as Record<string, Json>)[e.field] = e.value;
        obj.version = e.seq;
      }
    }
    for (const l of [...this.listeners]) l();
  }
}

/** One line per event, CLI style. */
export function formatEvent(e: HubEvent): string {
  const short = (v: unknown) => {
    const s = JSON.stringify(v, (_k, x) => (typeof x === "number" ? Math.round(x * 1e4) / 1e4 : x));
    return s && s.length > 60 ? `${s.slice(0, 57)}...` : s;
  };
  switch (e.kind) {
    case "published":
      return `#${e.seq} + ${e.id} (${e.object.type})`;
    case "removed":
      return `#${e.seq} - ${e.id}`;
    case "changed":
      return `#${e.seq} ~ ${e.id} by ${e.by}`;
    case "field":
      return `#${e.seq} ${e.id}.${e.field} = ${short(e.value.value)} by ${e.by}${e.via ? ` (${e.via})` : ""}`;
    case "action":
      return `#${e.seq} ! ${e.id}.${e.action}() by ${e.by}`;
  }
}
