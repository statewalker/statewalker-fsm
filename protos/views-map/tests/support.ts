// PROTOTYPE - throwaway. An in-memory network with manual delivery: messages wait in queues until
// a test delivers them, so tests decide the order the server sees concurrent writes in.

import type { Endpoint } from "../src/views/index.ts";

type Listener = (e: { data: unknown }) => void;

class Queue {
  readonly items: string[] = [];
  readonly listeners = new Set<Listener>();
  deliverOne(): boolean {
    const m = this.items.shift();
    if (m === undefined) return false;
    for (const l of [...this.listeners]) l({ data: m });
    return true;
  }
}

export interface Link {
  client: Endpoint;
  server: Endpoint;
  toServer: Queue;
  toClient: Queue;
}

function endpoint(out: Queue, inbox: Queue): Endpoint {
  return {
    postMessage: (data) => out.items.push(data),
    addEventListener: (_t, l) => inbox.listeners.add(l),
    removeEventListener: (_t, l) => inbox.listeners.delete(l),
  };
}

export class Network {
  readonly links: Link[] = [];

  link(): Link {
    const toServer = new Queue();
    const toClient = new Queue();
    const l = {
      client: endpoint(toServer, toClient),
      server: endpoint(toClient, toServer),
      toServer,
      toClient,
    };
    this.links.push(l);
    return l;
  }

  /** Delivers everything, both ways, until nothing is left (awaiting async handlers). */
  async flush(): Promise<void> {
    for (let round = 0; round < 1000; round++) {
      let any = false;
      for (const l of this.links) {
        while (l.toServer.deliverOne()) any = true;
        while (l.toClient.deliverOne()) any = true;
      }
      await new Promise((r) => setTimeout(r, 0));
      if (!any && this.links.every((l) => !l.toServer.items.length && !l.toClient.items.length))
        return;
    }
    throw new Error("network does not settle");
  }

  /** Delivers what is queued from a link's client to the server, nothing else. */
  async toServer(l: Link): Promise<void> {
    while (l.toServer.deliverOne()) {}
    await new Promise((r) => setTimeout(r, 0));
  }

  /** Delivers what is queued from the server to a link's client, nothing else. */
  toClient(l: Link): void {
    while (l.toClient.deliverOne()) {}
  }
}
