// Each instance's open visits at every run commit (statewalker-fsm#246), a stored format of its
// own: one file per run commit, in the run folder (`core/layout.ts`'s `visitCheckpointsPath`),
// committed with it. Its first line names the format; each other line is an instance that logged
// since the commit before and has not ended, the stamp of its last entry then, and the visits open
// once every entry up to it is folded (each visit's state, number, depth and the stamp of the step
// that entered it). The debugger's visit index folds an instance's log from the last one before a
// window instead of from its first entry. Absent (a run committed before it existed, or resumed by
// another host), the index folds from what it has. Read and written here only.
import {
  type RunFiles,
  runFilePath,
  stampTime,
  VISIT_CHECKPOINTS,
  visitCheckpointsPath,
  visitCheckpointsStamp,
} from "../core/index.ts";
import { mapAtOnce } from "./at-once.ts";
import type { TimelineVisit } from "./visits.ts";

/** An instance's open visits once every entry up to `stamp` is folded. */
export type VisitCheckpoint = { stamp: string; open: TimelineVisit[] };

const FORMAT = "visit-checkpoints/1";

/** A visit as a line holds it: what a timeline visit is rebuilt from. */
type StoredVisit = { state: string; visit: number; depth: number; from: string };
type StoredLine = { instance: string; stamp: string; open: StoredVisit[] };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const parsed = <T>(line: string | undefined): T | undefined => {
  if (line === undefined) return undefined;
  try {
    return JSON.parse(line) as T;
  } catch {
    return undefined;
  }
};

/** Writes the visit checkpoints of the commit at `stamp`; resolves their path in the run folder. */
export async function writeVisitCheckpoints(
  files: RunFiles,
  run: string,
  stamp: string,
  checkpoints: Array<VisitCheckpoint & { instance: string }>,
): Promise<string> {
  const lines = [
    JSON.stringify({ format: FORMAT }),
    ...checkpoints.map(({ instance, stamp, open }) =>
      JSON.stringify({
        instance,
        stamp,
        open: open.map(({ state, visit, depth, from }) => ({ state, visit, depth, from })),
      } satisfies StoredLine),
    ),
  ];
  const path = visitCheckpointsPath(stamp);
  await files.write(runFilePath(run, path), [encoder.encode(`${lines.join("\n")}\n`)]);
  return path;
}

async function readText(files: RunFiles, path: string) {
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/** Every instance's visit checkpoints, in stamp order; empty when the run has none. */
export async function readVisitCheckpoints(
  files: RunFiles,
  run: string,
): Promise<Map<string, VisitCheckpoint[]>> {
  const out = new Map<string, VisitCheckpoint[]>();
  const folder = runFilePath(run, VISIT_CHECKPOINTS);
  if (!(await files.exists(folder))) return out;
  const names: string[] = [];
  for await (const info of files.list(folder)) {
    if (info.kind === "file" && visitCheckpointsStamp(info.name)) names.push(info.name);
  }
  const texts = await mapAtOnce(names, (name) => readText(files, `${folder}/${name}`));
  for (const [i, text] of texts.entries()) {
    // A line stamped after its commit (logged while the commit was saved) is not the commit's: a
    // checkout of it (an alternative) does not hold the entries it folded.
    const committed = visitCheckpointsStamp(names[i]) as string;
    const lines = text.split("\n").filter(Boolean);
    // Another format, or a file cut short: nothing is taken from it.
    if (parsed<{ format?: string }>(lines[0])?.format !== FORMAT) continue;
    for (const line of lines.slice(1)) {
      const stored = parsed<StoredLine>(line);
      if (!stored || stored.stamp > committed) continue;
      const open = stored.open.map(
        (v): TimelineVisit => ({ instance: stored.instance, ...v, start: stampTime(v.from) }),
      );
      const list = out.get(stored.instance) ?? [];
      list.push({ stamp: stored.stamp, open });
      out.set(stored.instance, list);
    }
  }
  for (const list of out.values())
    list.sort((a, b) => (a.stamp < b.stamp ? -1 : a.stamp > b.stamp ? 1 : 0));
  return out;
}
