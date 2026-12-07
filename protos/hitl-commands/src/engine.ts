// Runs a process definition on @statewalker/fsm. Entering a state issues its calls on the bus
// (display block, then request) with an AbortSignal; leaving it aborts them (withdrawal). Each
// state records the envelopes it issued in its dump, so a restored state issues the same calls
// again: the pending call survives a restart as data, not as a live promise.
import { FsmProcess, type FsmProcessDump } from "@statewalker/fsm";
import type { Commands } from "@statewalker/shared-commands";
import { type AskSpec, type ProcessDefinition, toConfig } from "./process.ts";
import { type Answer, declarationOf, type RequestEnvelope } from "./requests.ts";

type Values = Record<string, unknown>;

const fill = (text: string, values: Values | undefined) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(values?.[k] ?? ""));

export class Engine {
  readonly fsm: FsmProcess;
  values: Values | undefined;
  private seq = 0;
  private live = new Set<AbortController>();
  private queue: Promise<unknown> = Promise.resolve();
  private stopped = false;

  constructor(
    readonly def: ProcessDefinition,
    readonly commands: Commands,
  ) {
    this.fsm = new FsmProcess(toConfig(def));
    this.fsm.onStateCreate((state) => {
      if (state.key === def.key) {
        state.dump((_s, data) => {
          data.seq = this.seq;
          data.values = this.values;
        });
        state.restore((_s, data) => {
          this.seq = data.seq as number;
          this.values = data.values as Values | undefined;
        });
        return;
      }
      let issued: RequestEnvelope[] = [];
      let controller: AbortController | undefined;
      const issue = (envelopes: RequestEnvelope[]) => {
        issued = envelopes;
        controller = this.issue(envelopes);
      };
      state.onEnter(() => issue(this.envelopesOf(state.key)));
      state.onExit(() => {
        controller?.abort("state exited");
        if (controller) this.live.delete(controller);
      });
      state.dump((_s, data) => {
        data.issued = issued;
      });
      state.restore((_s, data) => issue(data.issued as RequestEnvelope[]));
    });
  }

  async start() {
    await this.fsm.dispatch("");
  }

  /** The machine's state keys, root to leaf. */
  get path() {
    const keys: string[] = [];
    for (let s = this.fsm.state; s; s = s.parent) keys.unshift(s.key);
    return keys;
  }

  /** Waits until answers received so far have moved the machine. */
  async settle() {
    await new Promise((r) => setTimeout(r, 0));
    await this.queue;
  }

  /** Stops the engine and returns the one JSON string it can be restarted from. */
  async stop(): Promise<string> {
    await this.settle();
    const json = JSON.stringify({ fsm: await this.fsm.dump() });
    this.stopped = true;
    for (const c of this.live) c.abort("engine stopped");
    this.live.clear();
    return json;
  }

  static async restart(json: string, def: ProcessDefinition, commands: Commands) {
    const engine = new Engine(def, commands);
    await engine.fsm.restore((JSON.parse(json) as { fsm: FsmProcessDump }).fsm);
    return engine;
  }

  private envelopesOf(stateKey: string): RequestEnvelope[] {
    const spec = this.def.states[stateKey];
    const base = { process: this.def.key, state: stateKey };
    const out: RequestEnvelope[] = [];
    if (spec?.display) {
      out.push({
        ...base,
        id: `${this.def.key}/${stateKey}#${++this.seq}`,
        kind: "display",
        title: spec.display.title,
        markdown: fill(spec.display.markdown, this.values),
      });
    }
    if (spec?.ask) {
      const ask = spec.ask;
      const schema = structuredClone(ask.schema);
      if (ask.prefill && this.values) {
        for (const [k, field] of Object.entries(schema.properties))
          if (this.values[k] !== undefined) field.default = this.values[k];
      }
      out.push({
        ...base,
        id: `${this.def.key}/${stateKey}#${++this.seq}`,
        kind: ask.kind,
        title: ask.title,
        schema,
        ...(ask.constraints ? { constraints: ask.constraints } : {}),
        ...(ask.addressedTo ? { addressedTo: ask.addressedTo } : {}),
      });
    }
    return out;
  }

  private issue(envelopes: RequestEnvelope[]) {
    const controller = new AbortController();
    this.live.add(controller);
    for (const env of envelopes) {
      const call = this.commands.call(declarationOf(env.kind), env, { signal: controller.signal });
      const ask = this.def.states[env.state]?.ask;
      call.promise.then(
        (answer) => ask && this.onAnswer(ask, answer),
        () => {}, // aborted: the state exited or the engine stopped
      );
    }
    return controller;
  }

  private onAnswer(ask: AskSpec, answer: Answer) {
    if (this.stopped) return;
    if (ask.onAnswer.store) this.values = { ...answer.content };
    const event = ask.onAnswer.eventFrom
      ? String(answer.content[ask.onAnswer.eventFrom])
      : ask.onAnswer.event;
    if (event) this.queue = this.queue.then(() => this.fsm.dispatch(event));
  }
}
