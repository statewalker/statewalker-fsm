// The run commits a chart asks for (statewalker-fsm#381). A declared file with
// `commit: "on-write"` asks for one each time it changes; a state with `commit: "on-exit"` asks
// for one each time it is left. An instance collects these requests between two of its steps and
// hands them to the next one (`take`): the history makes that step a run commit, one for all the
// requests of the step, so a commit never follows each write (#245, #271, #289).
import { isPathPattern, matchesPathPattern, type ProcessState } from "../definitions/index.ts";
import { Sha256 } from "./sha256.ts";

const encoder = new TextEncoder();

/** A declared path as the instance's files name it: no leading slash. */
const normalized = (path: string) => path.replace(/^\/+/, "");

/** The paths (or patterns, #428) of the files declared `commit: "on-write"` anywhere in a chart. */
export function commitOnWritePaths(chart: ProcessState): Set<string> {
  const paths = new Set<string>();
  const visit = (state: ProcessState) => {
    for (const f of [...(state.inputs?.files ?? []), ...(state.outputs?.files ?? [])]) {
      if (f.commit === "on-write" && typeof f.path === "string") paths.add(normalized(f.path));
    }
    for (const child of state.states ?? []) visit(child);
  };
  visit(chart);
  return paths;
}

export class CommitRequests {
  private readonly paths: Set<string>;
  private readonly patterns: string[];
  /** The digest of each marked file as last written (`null`: removed); unknown until then. */
  private readonly digests = new Map<string, string | null>();
  private wanted = false;

  constructor(chart: ProcessState) {
    this.paths = commitOnWritePaths(chart);
    this.patterns = [...this.paths].filter(isPathPattern);
  }

  /** A file of the instance was written (`content`) or removed (`null`). */
  wrote(path: string, content: string | null) {
    if (!this.paths.size) return;
    const key = normalized(path);
    if (!this.paths.has(key) && !this.patterns.some((p) => matchesPathPattern(p, key))) return;
    const digest = content === null ? null : new Sha256().update(encoder.encode(content)).hex();
    // A file not yet written by this instance object (a resumed run) counts as changed.
    if (this.digests.has(key) && this.digests.get(key) === digest) return;
    this.digests.set(key, digest);
    this.wanted = true;
  }

  /** A visit of the state `config` ended. */
  exited(config: ProcessState) {
    if (config.commit === "on-exit") this.wanted = true;
  }

  /** Whether a run commit was asked for since the last call; clears the request. */
  take(): boolean {
    const wanted = this.wanted;
    this.wanted = false;
    return wanted;
  }
}
