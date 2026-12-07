// Runs a process on @statewalker/fsm. Each state with a stage publishes its elements on entry and
// disposes them on exit. Stop and restart: the slot holds closures, so the snapshot keeps the
// *declarations* of each active state's open elements (in its fsm `dump` data) plus the process
// data; on restore each state republishes them, rebinding its callbacks.
import { FsmProcess, type FsmProcessDump, type FsmStateConfig } from "@statewalker/fsm";
import type { Slots } from "@statewalker/shared-slots";
import type { ElementDecl } from "./elements.ts";
import { type AnswerHandlers, type Outcome, type Published, publishElements } from "./publish.ts";

/** Process-wide data. Must be JSON: it goes into the snapshot. */
export type ProcessData = Record<string, unknown>;

/** A state's behaviour: which elements it shows, what it does with answers. */
export interface Stage {
  ui(data: ProcessData): ElementDecl[];
  answered?: (name: string, value: Record<string, unknown>, data: ProcessData) => Outcome;
  declined?: (name: string, reason: string, data: ProcessData) => Outcome;
}

export interface ProcessDefinition {
  config: FsmStateConfig;
  stages: Record<string, Stage>;
}

interface Snapshot {
  process: string;
  data: ProcessData;
  visits: Record<string, number>;
  fsm: FsmProcessDump;
}

export class SlotsEngine {
  data: ProcessData = {};
  private visits: Record<string, number> = {};
  private readonly fsm: FsmProcess;

  constructor(
    readonly definition: ProcessDefinition,
    readonly slots: Slots,
  ) {
    this.fsm = new FsmProcess(definition.config);
    this.fsm.onStateCreate((state) => {
      const stage = definition.stages[state.key];
      if (!stage) return;
      let published: Published | undefined;
      let visit = 0;
      const show = (decls: ElementDecl[]) => {
        const handlers: AnswerHandlers = {
          answered: stage.answered && ((n, v) => stage.answered?.(n, v, this.data) ?? refuse),
          declined: stage.declined && ((n, r) => stage.declined?.(n, r, this.data) ?? refuse),
        };
        const prefix = `${definition.config.key}/${state.key}#${visit}`;
        published = publishElements(this.slots, prefix, state.key, decls, handlers, (event) => {
          void this.fsm.dispatch(event);
        });
      };
      state.onEnter(() => {
        visit = (this.visits[state.key] ?? 0) + 1;
        this.visits[state.key] = visit;
        show(stage.ui(this.data));
      });
      state.onExit(() => published?.dispose());
      state.dump((_s, data) => {
        data.visit = visit;
        data.elements = published?.open() ?? [];
      });
      state.restore((_s, data) => {
        visit = data.visit as number;
        show(data.elements as ElementDecl[]);
      });
    });
  }

  start(): Promise<boolean> {
    return this.fsm.dispatch("");
  }

  /** Rebuild a running process from `snapshot()`'s string; its states republish their elements. */
  static async restore(definition: ProcessDefinition, slots: Slots, json: string) {
    const snapshot = JSON.parse(json) as Snapshot;
    const engine = new SlotsEngine(definition, slots);
    engine.data = snapshot.data;
    engine.visits = snapshot.visits;
    await engine.fsm.restore(snapshot.fsm);
    return engine;
  }

  /** The whole process, UI included, as one JSON string. */
  async snapshot(): Promise<string> {
    await this.fsm.whenIdle();
    const fsm = await this.fsm.dump();
    const snapshot: Snapshot = {
      process: this.definition.config.key,
      data: this.data,
      visits: this.visits,
      fsm,
    };
    return JSON.stringify(snapshot);
  }

  /** Unwind every state: their elements are withdrawn from the slot. */
  async stop() {
    await this.fsm.whenIdle();
    await this.fsm.shutdown();
  }

  idle() {
    return this.fsm.whenIdle();
  }

  get stateKey() {
    return this.fsm.state?.key;
  }
}

const refuse: Outcome = { refuse: "the state takes no such answer" };
