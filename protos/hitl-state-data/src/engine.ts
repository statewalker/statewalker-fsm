import {
  type FsmProcessDump,
  FsmProcessSync,
  type FsmStateSync,
  isStateTransitionEnabled,
} from "@statewalker/fsm";
import {
  fillTemplate,
  getPath,
  type ProcessDefinition,
  type StateDeclaration,
} from "./definition.ts";
import {
  type ClientIdentity,
  type ClientMessage,
  type EngineMessage,
  type InputRequest,
  inScope,
  type Scope,
  type StateData,
} from "./protocol.ts";
import { validateAnswer } from "./schema.ts";
import { StateDataStore } from "./store.ts";

export interface EngineOptions {
  /** The clock used for `answeredAt`. */
  now?: () => Date;
}

interface Snapshot {
  format: "hitl-state-data/1";
  process: FsmProcessDump;
}

const pathOf = (state: FsmStateSync): string =>
  state.parent ? `${pathOf(state.parent)}/${state.key}` : state.key;

/**
 * Runs a process on `FsmProcessSync`. Each active state owns its state data in `store`: created
 * from the state's declaration on entry, withdrawn and removed on exit, written by clients over
 * `connect(port)`. Triggers watch the store and propose events. `serialize()` is the whole
 * engine (active states, variables, state data) as one JSON string.
 */
export class Engine {
  readonly store = new StateDataStore();
  variables: Record<string, unknown>;
  #seq = 0;
  #fsm: FsmProcessSync;
  #proposed: string[] = [];
  #now: () => Date;

  private constructor(
    readonly definition: ProcessDefinition,
    options: EngineOptions,
  ) {
    this.#now = options.now ?? (() => new Date());
    this.variables = structuredClone(definition.variables ?? {});
    this.#fsm = new FsmProcessSync(definition.config);
    this.#fsm.onStateCreate((state) => this.#attach(state));
    this.store.listen((event) => {
      if (event.type === "changed") this.#watch(event.object);
    });
  }

  static start(definition: ProcessDefinition, options: EngineOptions = {}): Engine {
    const engine = new Engine(definition, options);
    engine.#fsm.dispatch("");
    return engine;
  }

  static restore(definition: ProcessDefinition, json: string, options: EngineOptions = {}): Engine {
    const snapshot = JSON.parse(json) as Snapshot;
    if (snapshot.format !== "hitl-state-data/1") throw new Error("not a hitl-state-data snapshot");
    const engine = new Engine(definition, options);
    engine.#fsm.restore(snapshot.process);
    return engine;
  }

  serialize(): string {
    const snapshot: Snapshot = { format: "hitl-state-data/1", process: this.#fsm.dump() };
    return JSON.stringify(snapshot);
  }

  get activeStates(): string[] {
    const keys: string[] = [];
    for (let s = this.#fsm.state; s; s = s.parent) keys.unshift(s.key);
    return keys;
  }

  /** An event from outside the protocol (an administrator, a timer); ignored when no state handles it. */
  dispatch(event: string): void {
    this.#proposed.push(event);
    this.#runProposed();
  }

  /** Serve one client over a port. Messages are JSON strings. Returns the disconnector. */
  connect(port: MessagePort): () => void {
    let client: ClientIdentity | undefined;
    let scope: Scope | undefined;
    const sent = new Set<string>();
    const send = (message: EngineMessage) => port.postMessage(JSON.stringify(message));
    const stop = this.store.listen((event) => {
      if (!scope) return;
      if (event.type === "changed" && inScope(scope, event.object.owner)) {
        sent.add(event.object.id);
        send(event);
      } else if (event.type === "removed" && sent.delete(event.id)) {
        send(event);
      }
    });
    port.onmessage = (e: MessageEvent<string>) => {
      const message = JSON.parse(e.data) as ClientMessage;
      if (message.type === "hello") {
        client = message.client;
        send({ type: "welcome", protocol: 1, activeStates: this.activeStates });
      } else if (message.type === "subscribe") {
        scope = message.scope;
        const objects = this.store.all().filter((o) => inScope(message.scope, o.owner));
        for (const o of objects) sent.add(o.id);
        send({ type: "snapshot", objects });
      } else if (message.type === "write") {
        if (!client) {
          send({
            type: "refused",
            requestId: message.requestId,
            reason: "not-writable",
            detail: "no hello",
          });
          return;
        }
        send(this.#write(client, message));
        this.#runProposed();
      }
    };
    return () => {
      stop();
      port.onmessage = null;
      port.close();
    };
  }

  #write(client: ClientIdentity, m: Extract<ClientMessage, { type: "write" }>): EngineMessage {
    const refuse = (reason: "stale" | "invalid" | "not-writable" | "gone", detail?: string) =>
      ({
        type: "refused",
        requestId: m.requestId,
        reason,
        detail,
        current: this.store.lastOf(m.id),
      }) as const;
    const current = this.store.get(m.id);
    if (!current) return refuse("gone");
    if (current.type !== "request" || !current.writable.includes(m.address)) {
      return refuse("not-writable", `${m.address} is not writable`);
    }
    if (current.addressee?.kind && current.addressee.kind !== client.kind) {
      return refuse("not-writable", `addressed to ${current.addressee.kind}`);
    }
    if (m.baseVersion !== current.version || current.status !== "open") {
      return refuse("stale", `request is ${current.status} (version ${current.version})`);
    }
    const answered = {
      answeredBy: client.id,
      answeredAt: this.#now().toISOString(),
    };
    let next: InputRequest;
    if (m.value.action === "accept") {
      const problems = validateAnswer(current.schema, current.rules, m.value.value);
      if (problems.length) return refuse("invalid", problems.join("; "));
      next = { ...current, ...answered, status: "answered", answer: m.value.value };
    } else {
      next = { ...current, ...answered, status: "declined", declineReason: m.value.reason };
    }
    return { type: "accepted", requestId: m.requestId, object: this.store.put(next) };
  }

  #attach(state: FsmStateSync) {
    const path = pathOf(state);
    const declaration = this.definition.states[state.key];
    if (declaration) state.onEnter(() => this.#enter(path, declaration));
    state.onExit(() => this.#exit(path));
    state.dump((_, data) => {
      data.objects = this.store.ownedBy(path);
      if (!state.parent) Object.assign(data, { variables: this.variables, seq: this.#seq });
    });
    state.restore((_, data) => {
      if (!state.parent) {
        this.variables = structuredClone(data.variables as Record<string, unknown>);
        this.#seq = data.seq as number;
      }
      for (const object of data.objects as StateData[]) this.store.load(object);
    });
  }

  #enter(owner: string, declaration: StateDeclaration) {
    for (const d of declaration.data) {
      const id = `${d.name}#${++this.#seq}`;
      if (d.type === "display") {
        this.store.put({
          id,
          owner,
          version: 0,
          type: "display",
          format: "markdown",
          text: fillTemplate(d.text, this.variables),
        });
        continue;
      }
      const prefill = d.defaultFrom ? this.variables[d.defaultFrom] : undefined;
      this.store.put({
        id,
        owner,
        version: 0,
        type: "request",
        kind: d.kind,
        message: d.message,
        schema: d.schema,
        ...(d.rules && { rules: d.rules }),
        ...(prefill !== undefined && { default: prefill as Record<string, unknown> }),
        ...(d.display && { display: d.display }),
        ...(d.addressee && { addressee: d.addressee }),
        status: "open",
        writable: ["response"],
      });
    }
  }

  #exit(owner: string) {
    for (const object of this.store.ownedBy(owner)) {
      if (object.type === "request" && object.status === "open") {
        this.store.put({ ...object, status: "withdrawn" });
      }
      this.store.remove(object.id);
    }
  }

  /** Triggers: a change of a request in an active state may propose that state's event. */
  #watch(object: StateData) {
    if (object.type !== "request") return;
    const key = object.owner.split("/").pop() ?? "";
    for (const trigger of this.definition.states[key]?.triggers ?? []) {
      if (trigger.request !== object.kind) continue;
      if (!Object.entries(trigger.when).every(([p, v]) => getPath(object, p) === v)) continue;
      if (trigger.assign) this.variables[trigger.assign] = object.answer;
      this.#proposed.push(trigger.event);
    }
  }

  #runProposed() {
    while (this.#proposed.length) {
      const event = this.#proposed.shift() as string;
      // An event no active state handles would unwind the machine: such a proposal is dropped.
      if (isStateTransitionEnabled(this.#fsm, event)) this.#fsm.dispatch(event);
    }
  }
}
