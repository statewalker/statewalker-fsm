// Agent states as recorded jobs (statewalker-root#696, decision 10 of #687). An agent state's call
// is the job `agent.<State>.<visit>` of its instance: started once per visit, whatever how often
// the visit runs again, and its outcome is what the call gave (its record, its kept outputs and the
// files it wrote). The call writes through staged files, applied with the outcome: a crash mid-call
// leaves no partial files, and the job's recovery (`fail`: an agent call is not idempotent) decides.
// An ask whose form is open ends a turn of a call whose adapter resumes (statewalker-fsm#152): each
// turn is its own job, `agent.<State>.<visit>` then `….t<n>`, the turn that an ask ended done with
// its slice of the transcript (agent-transcript.ts). The visit waits on the form, which a reload
// restores; then the next turn is a fresh call given the earlier turns and the ask's answer.
import type { AgentCallRecord, AgentStates, AgentVisit } from "./agent-states.ts";
import { type AskClosed, encodeSlice, joinSlices, type PendingAsk } from "./agent-transcript.ts";
import type { JobRecord } from "./job-records.ts";
import type { JobExecutor } from "./jobs.ts";
import type { RunFiles } from "./ports.ts";
import { type StagedChange, stagedFiles } from "./staged-files.ts";

/** The job kind of agent calls: the engine's own executor runs it, over the agents hook. */
export const AGENT_JOB = "agent";

/** The key of a visit's agent call (`agent.<State>.<visit>`), a valid job key whatever the state. */
export const agentJobKey = (state: string, visit: number) =>
  `agent.${state.replace(/[^A-Za-z0-9_-]/g, "_")}.${visit}`;

/**
 * The key of a call's turn `turn` (from 1): turn 1 keeps the visit's key, a later one (an ask ended
 * the turn before it) is `<key>.t<turn>`.
 */
export const agentTurnKey = (state: string, visit: number, turn: number) =>
  turn === 1 ? agentJobKey(state, visit) : `${agentJobKey(state, visit)}.t${turn}`;

/** The key of the call a turn's job key belongs to: its first turn's key (`agentJobKey`). */
export const agentCallKey = (turnKey: string) => turnKey.replace(/\.t\d+$/, "");

/** What an agent call's job records as its outcome. */
export type AgentOutcome = {
  /**
   * Set when an ask ended this turn: the turn's slice of the call's transcript, as stored
   * (agent-transcript.ts), its `pending` the ask to wait on. Its `files` are the call's changes so
   * far, staged again in the next turn.
   */
  transcript?: unknown;
  /** The call, as history records it (absent when the hook recorded none). */
  call?: AgentCallRecord;
  /** Why the visit fails its `agent` check. */
  failure?: string;
  /** The files the call changed (`null`: removed), applied with the outcome. */
  files: StagedChange[];
};

/** What the agent executor needs of its instance. */
export type AgentJobPort = {
  hook: AgentStates;
  /** The run store's files, the instance's data folder, and a job's staging folder. */
  files: RunFiles;
  base: string;
  staging(key: string): string;
  /**
   * The hook's view of the live visit `by`, over `store` (staged), with a copy of its variables
   * and `signal`; undefined when the visit is not active.
   */
  visitFor(
    by: JobRecord["by"],
    store: RunFiles,
    signal: AbortSignal,
    report: Pick<AgentVisit, "wrote" | "record">,
  ): AgentVisit | undefined;
  /** The outcome of an earlier turn's job, by key. */
  outcomeOf(key: string): AgentOutcome | undefined;
  /** The visit's form `ask` opened: its answer once closed, why there is none; undefined: open. */
  closed(by: JobRecord["by"], ask: PendingAsk): AskClosed | undefined;
};

const encoder = new TextEncoder();

async function textOf(files: RunFiles, path: string): Promise<string | undefined> {
  if (!(await files.exists(path))) return undefined;
  const decoder = new TextDecoder();
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/** Runs a visit's agent call through the hook, its writes staged in the job's folder. */
export function agentExecutor(port: AgentJobPort): JobExecutor {
  return {
    async run(record, { signal }) {
      const staged = stagedFiles(port.files, port.base, port.staging(record.key));
      await staged.discard(); // what an earlier, interrupted attempt left
      // A later turn goes on from the earlier ones: their slices joined, each ask answered, and the
      // call's files so far (the turn before's) staged again.
      const turn = typeof record.input.turn === "number" ? record.input.turn : 1;
      const slices: unknown[] = [];
      let carried: StagedChange[] = [];
      for (let t = 1; t < turn; t++) {
        const before = port.outcomeOf(agentTurnKey(record.by.state, record.by.visit, t));
        if (!before?.transcript) throw new Error(`turn ${t} of the call left no transcript`);
        slices.push(before.transcript);
        carried = before.files;
      }
      const transcript =
        turn > 1
          ? joinSlices(slices, (ask) => {
              const closed = port.closed(record.by, ask);
              if (!closed) throw new Error(`the ask ${ask.id} is not answered`);
              return closed;
            })
          : undefined;
      for (const { path, content } of carried) {
        if (content === null) await staged.files.remove(`${port.base}/${path}`);
        else await staged.files.write(`${port.base}/${path}`, [encoder.encode(content)]);
      }
      let call: AgentCallRecord | undefined;
      const visit = port.visitFor(record.by, staged.files, signal, {
        // Its writes are in the staging folder already: they are applied with the outcome.
        wrote: async () => {},
        record: async (c) => {
          call = structuredClone(c);
        },
      });
      if (!visit) throw new Error(`${record.by.state} (visit ${record.by.visit}) is not active`);
      if (transcript) visit.transcript = transcript;
      try {
        const result = await port.hook.run(visit);
        signal.throwIfAborted();
        // The staged changes that differ from the files (a change the hook undid is none).
        const files: StagedChange[] = [];
        for (const change of await staged.changes()) {
          const was = await textOf(port.files, `${port.base}/${change.path}`);
          if (was !== (change.content ?? undefined)) files.push(change);
        }
        const outcome: AgentOutcome = {
          ...(result?.suspended ? { transcript: encodeSlice(result.suspended) } : {}),
          ...(call ? { call } : {}),
          ...(result?.failure ? { failure: result.failure } : {}),
          files,
        };
        return outcome;
      } finally {
        await staged.discard();
      }
    },
  };
}
