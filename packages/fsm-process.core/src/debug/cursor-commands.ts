// Cursor commands: how the debugger's steps move its cursor through what a run recorded, behind
// the live edge or in a finished run (spec statewalker-root#650: "time travel only reads"). A
// cursor sits on a step entry: into moves to the next step of any instance, over to the next step
// of the instance in focus, out to the next step of that instance that leaves the state it is in
// (its active path gets shorter than at the cursor). Back moves the same ways, backwards. Reading
// pages through the engine API, never more than the move needs.
import type { HistoryEntry, HistoryPage, StepEntry } from "../history/index.ts";
import type { StepKind } from "./run-control.ts";

/** Reads a page of the run's entries after `since` (from the first when absent). */
export type PageReader = (query: { since?: string; limit: number }) => Promise<HistoryPage>;

export type CursorMove = {
  kind?: StepKind;
  /** The instance in focus (over, out). */
  instance: string;
  /** Its active path at the cursor (out). */
  path: string[];
};

const PAGE = 500;

const isStep = (e: HistoryEntry): e is StepEntry => e.type === "step";

/** Whether a step entry is where a move of `move.kind` stops. */
function stopsAt(entry: StepEntry, move: CursorMove): boolean {
  const kind = move.kind ?? "into";
  if (kind === "into") return true;
  if (entry.instance !== move.instance) return false;
  if (kind === "over") return true;
  return entry.to.length < move.path.length || !entry.to.length;
}

/**
 * The stamp of the step a forward move stops at, after `cursor` (the run's first entry when
 * absent); undefined when none follows (the live edge, or the end of a finished run).
 */
export async function cursorForward(
  read: PageReader,
  cursor: string | undefined,
  move: CursorMove,
): Promise<string | undefined> {
  let since = cursor;
  for (;;) {
    const page = await read({ ...(since !== undefined ? { since } : {}), limit: PAGE });
    for (const entry of page.entries) if (isStep(entry) && stopsAt(entry, move)) return entry.stamp;
    if (!page.next) return undefined;
    since = page.next;
  }
}

/**
 * The stamp of the step a backward move stops at, before `cursor` (before the live edge when
 * absent: the step before the last one); undefined when none comes before.
 */
export async function cursorBack(
  read: PageReader,
  cursor: string | undefined,
  move: CursorMove,
): Promise<string | undefined> {
  /** The steps before the cursor where the move stops, the last two kept. */
  const found: string[] = [];
  let since: string | undefined;
  for (;;) {
    const page = await read({ ...(since !== undefined ? { since } : {}), limit: PAGE });
    for (const entry of page.entries) {
      if (cursor !== undefined && entry.stamp >= cursor) return found.at(-1);
      if (isStep(entry) && stopsAt(entry, move)) {
        found.push(entry.stamp);
        if (found.length > 2) found.shift();
      }
    }
    if (!page.next) break;
    since = page.next;
  }
  // At the live edge the run stands after its last step: back is the one before it.
  return cursor === undefined ? found.at(-2) : found.at(-1);
}

/** The stamp of the run's last entry; undefined when it has none. */
export async function lastEntry(read: PageReader): Promise<string | undefined> {
  let since: string | undefined;
  let last: string | undefined;
  for (;;) {
    const page = await read({ ...(since !== undefined ? { since } : {}), limit: PAGE });
    last = page.entries.at(-1)?.stamp ?? last;
    if (!page.next) return last;
    since = page.next;
  }
}
