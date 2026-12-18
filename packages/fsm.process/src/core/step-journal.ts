// The step journal of an instance (statewalker/statewalker-root#884): what the step API of its
// handlers (`ctx.step`, workflows/steps.ts) records, kept in the run store beside its job records.
// The one owner of the format; its path comes from layout.ts.
//
//   /runs/<run>/instances/<instance>/steps.json
//   {"version": 1,
//    "events": [{"type", "payload", "timestamp"}],          sent, not yet taken (oldest first)
//    "visits": {"<state>#<visit>": {"records": {"s:<type>:<n>:<name>": StepRecord}, "log": [...]}}}
//
// Each visit runs its handlers' workflow code against its own records: a new visit of a state
// starts afresh, a visit run again (a resumed run) replays. The whole journal is written at once,
// so taking an event and recording it are one write. Values are stored as JSON.
import type { StepRecord, StepStore, StoredEvent, WorkflowStepEvent } from "../workflows/index.ts";
import { utf8Text } from "./extents.ts";
import { stepJournalPath } from "./layout.ts";
import type { RunFiles } from "./ports.ts";

export const STEP_JOURNAL_VERSION = 1;

type VisitJournal = { records: Record<string, StepRecord>; log: WorkflowStepEvent[] };

type JournalDoc = {
  version: typeof STEP_JOURNAL_VERSION;
  events: StoredEvent[];
  visits: Record<string, VisitJournal>;
};

/** An instance's step journal, loaded. */
export type StepJournal = {
  /** The store of one visit's workflow code: its records and log, the instance's events. */
  store(state: string, visit: number): StepStore;
  /** The step log of a visit (`subscribe()`'s step events), as recorded. */
  log(state: string, visit: number): WorkflowStepEvent[];
  /** Buffers an event sent to the instance; resolves once stored. */
  send(event: StoredEvent): Promise<void>;
};

const visitKey = (state: string, visit: number) => `${state}#${visit}`;

function decode(text: string): JournalDoc {
  const doc = JSON.parse(text) as Partial<JournalDoc> | null;
  if (!doc || doc.version !== STEP_JOURNAL_VERSION) {
    throw new Error(`unsupported step journal version ${String(doc?.version)}`);
  }
  return { version: STEP_JOURNAL_VERSION, events: doc.events ?? [], visits: doc.visits ?? {} };
}

const encode = (doc: JournalDoc) => `${JSON.stringify(doc)}\n`;

/** Loads an instance's step journal (empty when it has none). */
export async function loadStepJournal(
  files: RunFiles,
  run: string,
  instance: string,
): Promise<StepJournal> {
  const path = stepJournalPath(run, instance);
  const doc: JournalDoc = (await files.exists(path))
    ? decode(await utf8Text(files.read(path)))
    : { version: STEP_JOURNAL_VERSION, events: [], visits: {} };
  let writing: Promise<void> = Promise.resolve();
  /** Writes the journal as it is now, after the writes asked for before. */
  const save = (): Promise<void> => {
    const bytes = new TextEncoder().encode(encode(doc));
    const next = writing.then(() => files.write(path, [bytes]));
    writing = next.catch(() => {});
    return next;
  };
  const visitOf = (state: string, visit: number): VisitJournal => {
    const key = visitKey(state, visit);
    doc.visits[key] ??= { records: {}, log: [] };
    return doc.visits[key];
  };
  return {
    store(state, visit) {
      const v = visitOf(state, visit);
      return {
        records: v.records,
        takeEvent(type) {
          const i = doc.events.findIndex((e) => e.type === type);
          return i < 0 ? undefined : doc.events.splice(i, 1)[0];
        },
        log(event) {
          v.log.push(structuredClone(event));
        },
        save,
      };
    },
    log: (state, visit) => structuredClone(doc.visits[visitKey(state, visit)]?.log ?? []),
    async send(event) {
      doc.events.push(structuredClone(event));
      await save();
    },
  };
}
