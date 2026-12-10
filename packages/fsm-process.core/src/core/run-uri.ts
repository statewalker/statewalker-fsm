// Run URIs: `run:<instance path>/<file path>[?at=<stamp>]`, the only names surfaces, answers and
// display blocks hold of files. The file path is `data/…` (the instance's own files) or `inputs/…`
// (its uploaded inputs); `run:shared/…` names the run's shared data. Read at the latest run commit,
// or with `?at=` as the file was at that history entry. A run URI never names anything outside
// those folders of its run: no `..`, no absolute paths, no logs, snapshots or `.git`.

/** A parsed run URI: its scope (an instance path, or `shared`) and the file path in it. */
export type RunUri = { scope: string; path: string; at?: string };

/** A file as surfaces, answers and display blocks hold it. `hash` is its SHA-256 (hex). */
export type FileReference = { uri: string; name: string; size: number; type: string; hash: string };

const INSTANCE = /^root(\.[1-9][0-9]*)*$/;
const STAMP = /^\d{8}T\d{9}Z-\d{6}$/;
const AREAS = ["data", "inputs"];

const segmentOk = (s: string) => s !== "" && s !== "." && s !== ".." && !/[/\\\0]/.test(s);

/** The run URI's parts; undefined when it is not a run URI that stays inside its run. */
export function parseRunUri(uri: string): RunUri | undefined {
  if (typeof uri !== "string" || !uri.startsWith("run:") || uri.includes("#")) return undefined;
  const [body, query, ...more] = uri.slice(4).split("?");
  if (more.length) return undefined;
  let at: string | undefined;
  if (query !== undefined) {
    const m = /^at=(.+)$/.exec(query);
    if (!m || !STAMP.test(m[1])) return undefined;
    at = m[1];
  }
  if (body.includes("\\")) return undefined;
  const raw = body.split("/");
  let segments: string[];
  try {
    segments = raw.map((s) => decodeURIComponent(s));
  } catch {
    return undefined;
  }
  if (!segments.every(segmentOk)) return undefined;
  const [scope, ...rest] = segments;
  if (scope === "shared") {
    if (!rest.length) return undefined;
  } else if (!INSTANCE.test(scope) || rest.length < 2 || !AREAS.includes(rest[0])) {
    return undefined;
  }
  return { scope, path: rest.join("/"), ...(at ? { at } : {}) };
}

/** A run URI from its parts, each segment encoded. */
export function formatRunUri(uri: RunUri): string {
  const path = uri.path.split("/").map(encodeURIComponent).join("/");
  return `run:${uri.scope}/${path}${uri.at ? `?at=${uri.at}` : ""}`;
}

/** Where a run URI's file is in the run repository (relative to the run folder). */
export function runUriPath(uri: RunUri): string {
  return uri.scope === "shared" ? `shared/${uri.path}` : `instances/${uri.scope}/${uri.path}`;
}
