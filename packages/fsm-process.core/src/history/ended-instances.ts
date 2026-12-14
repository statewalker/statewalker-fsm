// The run's summary of ended instances (statewalker-fsm#247), a stored format of its own: one file
// per run commit where instances ended (or logged after their end), in the run folder
// (`core/layout.ts`'s `endedInstancesPath`), committed with it. Its first line names the format;
// each other line is an instance, its status and its last logged stamp when the commit was
// written. A reader keeps the newest line of each instance. A whole-run restore reads it to know, without reading their logs,
// which instances ended and their last entries: the debugger's first window and timeline then skip
// them. Absent (a run committed before it existed), nothing is known. Read and written here only.
import {
  ENDED_INSTANCES,
  endedInstancesPath,
  endedInstancesStamp,
  type InstanceSnapshot,
  type RunFiles,
  runFilePath,
} from "../core/index.ts";
import { mapAtOnce } from "./at-once.ts";

/** An instance that ended, and its last logged stamp when a run commit summed it up. */
export type EndedInstance = {
  instance: string;
  stamp: string;
  status: InstanceSnapshot["status"];
  /**
   * Its process, definition and parent, as its `start` entry gave them (#279): absent when the
   * recording that ended it did not start it (a resumed run), or in lines written before.
   */
  process?: string;
  hash?: string;
  parent?: InstanceSnapshot["parent"];
};

const FORMAT = "ended-instances/1";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Writes the summary of the commit at `stamp`; resolves its path in the run folder. */
export async function writeEndedInstances(
  files: RunFiles,
  run: string,
  stamp: string,
  ended: EndedInstance[],
): Promise<string> {
  const lines = [JSON.stringify({ format: FORMAT }), ...ended.map((e) => JSON.stringify(e))];
  const path = endedInstancesPath(stamp);
  await files.write(runFilePath(run, path), [encoder.encode(`${lines.join("\n")}\n`)]);
  return path;
}

const formatOf = (line: string | undefined) => {
  try {
    return line === undefined ? undefined : (JSON.parse(line) as { format?: string }).format;
  } catch {
    return undefined;
  }
};

async function readText(files: RunFiles, path: string) {
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/** Every instance the run's summaries name, its newest line; empty when there are none. */
export async function readEndedInstances(
  files: RunFiles,
  run: string,
): Promise<Map<string, EndedInstance>> {
  const out = new Map<string, EndedInstance>();
  const folder = runFilePath(run, ENDED_INSTANCES);
  if (!(await files.exists(folder))) return out;
  const names: string[] = [];
  for await (const info of files.list(folder)) {
    if (info.kind === "file" && endedInstancesStamp(info.name)) names.push(info.name);
  }
  const texts = await mapAtOnce(names, (name) => readText(files, `${folder}/${name}`));
  for (const [i, text] of texts.entries()) {
    // A line stamped after its commit (an end while the commit was saved) is not the commit's:
    // a checkout of it (an alternative) would end an instance still running there.
    const committed = endedInstancesStamp(names[i]) as string;
    const lines = text.split("\n").filter(Boolean);
    // Another format, or a file cut short: nothing is taken from it.
    if (formatOf(lines[0]) !== FORMAT) continue;
    for (const line of lines.slice(1)) {
      let e: EndedInstance;
      try {
        e = JSON.parse(line) as EndedInstance;
      } catch {
        continue;
      }
      if (e.stamp > committed) continue;
      const known = out.get(e.instance);
      if (!known || known.stamp < e.stamp) out.set(e.instance, e);
    }
  }
  return out;
}
