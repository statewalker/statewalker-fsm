// What an automation asks of the host beside running it: an event starts a run once, and an end that is not the goal
// is told to the process's owner. It stands on the Node host's own `start`; a Durable Object host does the same with
// the run id as the object's name.
import type { HostedRun, NodeHost } from "../../../src/node/index.ts";
import { evaluate } from "./expressions.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;

/** `automation.json`, as the compiler writes it beside the processes. */
export type Automation = {
  process: string;
  startsOn?: {
    kind: "event" | "schedule";
    event?: string;
    every?: string;
    at?: string;
    once?: string;
    parameters?: Record<string, string>;
  };
  operations: string[];
};

/** The run an event belongs to: the same for every delivery of one event. */
export function startOf(
  a: Automation,
  event: Json,
): { runId?: string; parameters: Record<string, Json> } {
  const s = a.startsOn;
  const parameters = evaluate(s?.parameters ?? {}, { vars: { event } });
  // the host's schedule names each of its times ("night-2026-03-02"): one run for each
  const by = s?.once ?? (s?.kind === "schedule" && event?.id ? "event.id" : undefined);
  if (!by) return { parameters };
  const { once } = evaluate({ once: by }, { vars: { event } });
  const id = `${a.process}-${String(once)}`.replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 100);
  return { runId: id, parameters };
}

/** Starts the run of an event; nothing when a run of this event exists (it was delivered twice). */
export async function deliver(
  host: NodeHost,
  a: Automation,
  event: Json,
): Promise<HostedRun | undefined> {
  const { runId, parameters } = startOf(a, event);
  try {
    return await host.start(a.process, { parameters, ...(runId ? { runId } : {}) });
  } catch (e) {
    // it runs here or in another host now, or it has ended
    const { name, message } = e as Error;
    if (runId && (name === "RunLockedError" || (name === "RunIdError" && /existing/.test(message))))
      return undefined;
    throw e;
  }
}
