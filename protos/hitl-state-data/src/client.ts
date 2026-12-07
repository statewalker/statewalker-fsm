import type {
  ClientIdentity,
  ClientMessage,
  EngineMessage,
  Scope,
  StateData,
  WriteValue,
} from "./protocol.ts";

export type WriteResult = Extract<EngineMessage, { type: "accepted" | "refused" }>;
export type ClientEvent =
  | { type: "snapshot" }
  | { type: "changed"; object: StateData }
  | { type: "removed"; id: string; last?: StateData };

/** One connection to an engine: a local mirror of the subscribed state data, and writes. */
export class Client {
  readonly objects = new Map<string, StateData>();
  activeStates: string[] = [];
  #listeners = new Set<(event: ClientEvent) => void>();
  #writes = new Map<number, (result: WriteResult) => void>();
  #nextWrite = 1;
  #ready?: () => void;

  constructor(
    readonly port: MessagePort,
    readonly identity: ClientIdentity,
  ) {
    port.onmessage = (e: MessageEvent<string>) => this.#receive(JSON.parse(e.data));
  }

  /** hello, then subscribe; resolves once the snapshot arrived. */
  connect(scope: Scope = {}): Promise<void> {
    const ready = new Promise<void>((resolve) => {
      this.#ready = resolve;
    });
    this.#send({ type: "hello", client: this.identity });
    this.#send({ type: "subscribe", scope });
    return ready;
  }

  /** Answer or decline a request at the version this client has seen. */
  write(id: string, value: WriteValue): Promise<WriteResult> {
    const requestId = this.#nextWrite++;
    const baseVersion = this.objects.get(id)?.version ?? 0;
    const result = new Promise<WriteResult>((resolve) => this.#writes.set(requestId, resolve));
    this.#send({ type: "write", requestId, id, address: "response", baseVersion, value });
    return result;
  }

  listen(listener: (event: ClientEvent) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  close() {
    this.port.close();
  }

  #send(message: ClientMessage) {
    this.port.postMessage(JSON.stringify(message));
  }

  #emit(event: ClientEvent) {
    for (const listener of [...this.#listeners]) listener(event);
  }

  #receive(message: EngineMessage) {
    switch (message.type) {
      case "welcome":
        this.activeStates = message.activeStates;
        break;
      case "snapshot":
        this.objects.clear();
        for (const o of message.objects) this.objects.set(o.id, o);
        this.#emit({ type: "snapshot" });
        this.#ready?.();
        break;
      case "changed":
        this.objects.set(message.object.id, message.object);
        this.#emit(message);
        break;
      case "removed": {
        const last = this.objects.get(message.id);
        this.objects.delete(message.id);
        this.#emit({ type: "removed", id: message.id, last });
        break;
      }
      case "accepted":
      case "refused":
        this.#writes.get(message.requestId)?.(message);
        this.#writes.delete(message.requestId);
        break;
    }
  }
}

/** Objects in display order: by owner, then by creation (the `#<seq>` suffix of the id). */
export const ordered = (objects: Iterable<StateData>): StateData[] =>
  [...objects].sort(
    (a, b) =>
      a.owner.localeCompare(b.owner) || Number(a.id.split("#")[1]) - Number(b.id.split("#")[1]),
  );
