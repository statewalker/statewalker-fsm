// The data keys: what a trigger can declare it watches and read, and what the engine reports as
// changed. The one owner of their spelling and of the single rule matching changes to watches
// (statewalker-root#693, the design of #687).
//
//   var:<name>[.<path>]   a variable of the instance (`var:order.total` reads below `var:order`)
//   file:/<path>          a file of the instance's own data
//   shared:/<path>        a file of the run's shared data
//   form:<id>             a record of the visit's state data (a request, a view and its actions)
//   child:<instance>      a child instance of this instance: running, or how it ended
//   children:<state>      the children of the instance's latest visit of <state>, counted by
//                         status (core/children-summary.ts; statewalker-fsm#280)
//   job:<key>             a recorded job of the instance: pending, or its outcome
//   state:<name>          the visit's own data (`state:enteredAt`, `state:visit`); always readable
//   clock                 the time: `now()` and `reached(t)`
//
// A watch is a key, a folder pattern `<file|shared>:/<folder>/*` (the folder's listing, changed by
// any write below it) or a kind pattern `<var|form|child|job>:*` (every key of the kind, with values).
//
// The functions of KEY_RULES are self-contained (no imports, no reference to anything of this
// module, not even each other): a Worker Loader isolate gets their source (see trigger-api.ts).

export type DataKind =
  | "var"
  | "file"
  | "shared"
  | "form"
  | "child"
  | "children"
  | "job"
  | "state"
  | "clock";

/** A data key (`var:order`, `file:/inbox/a.txt`, `clock`) or a watch pattern. */
export type DataKey = string;

/** The kind and the path of a key; throws when it is not a key. */
export function parseKey(key: DataKey): { kind: DataKind; path: string } {
  if (key === "clock") return { kind: "clock", path: "" };
  const i = key.indexOf(":");
  const kind = key.slice(0, i);
  const kinds = ["var", "file", "shared", "form", "child", "children", "job", "state"];
  if (i <= 0 || kinds.indexOf(kind) < 0 || i === key.length - 1) {
    throw new Error(`not a data key: ${key}`);
  }
  return { kind: kind as DataKind, path: key.slice(i + 1) };
}

/** The kind of a key, or of a kind's listing (`child:`); throws when it is neither. */
export function kindOf(key: DataKey): DataKind {
  if (key === "clock") return "clock";
  return parseKey(key.endsWith(":") ? `${key}_` : key).kind;
}

/** The key of `path` in `kind`; file and shared paths are absolute (`file:/draft.md`). */
export function dataKey(kind: DataKind, path = ""): DataKey {
  if (kind === "clock") return "clock";
  if (kind === "file" || kind === "shared") return `${kind}:/${path.replace(/^\/+/, "")}`;
  return `${kind}:${path}`;
}

/** The pattern a listing of `folder` depends on: `file:/inbox` → `file:/inbox/*`, `child:` → `child:*`. */
export function folderPattern(folder: DataKey): DataKey {
  if (folder.endsWith(":")) return `${folder}*`;
  return `${folder.replace(/\/+$/, "")}/*`;
}

/** Whether `key` is a key (not a pattern) of a known kind, well formed. */
export function isDataKey(key: string): boolean {
  if (key === "clock") return true;
  let parsed: { kind: DataKind; path: string };
  try {
    parsed = parseKey(key);
  } catch {
    return false;
  }
  if (parsed.path.indexOf("*") >= 0) return false;
  if (parsed.kind === "file" || parsed.kind === "shared") {
    // An absolute path inside its folder: no empty, `.` or `..` segments, no backslashes.
    if (!parsed.path.startsWith("/") || parsed.path.indexOf("\\") >= 0) return false;
    const segments = parsed.path.slice(1).split("/");
    return segments.every((s) => s !== "" && s !== "." && s !== "..");
  }
  return true;
}

/** Whether `watch` is a key, a folder pattern or a kind pattern. */
export function isWatch(watch: string): boolean {
  if (watch.endsWith(":*")) {
    const kind = watch.slice(0, -2);
    return kind === "var" || kind === "form" || kind === "child" || kind === "job";
  }
  if (watch.endsWith("/*")) {
    if (watch === "file:/*" || watch === "shared:/*") return true;
    const folder = watch.slice(0, -2);
    return (folder.startsWith("file:/") || folder.startsWith("shared:/")) && isDataKey(folder);
  }
  return isDataKey(watch);
}

/** `a` is `b`, or one of them is below the other (`var:order` and `var:order.total`). */
export function related(a: DataKey, b: DataKey): boolean {
  if (a === b) return true;
  const short = a.length < b.length ? a : b;
  const long = a.length < b.length ? b : a;
  if (!long.startsWith(short)) return false;
  const next = long.charAt(short.length);
  return next === "." || next === "/" || short.endsWith("/");
}

/** Whether a change of `changed` may change what a watch (or a read) of `watch` sees. */
export function affects(changed: DataKey, watch: DataKey): boolean {
  if (changed === "clock" || watch === "clock") return changed === watch;
  if (watch.endsWith(":*")) return changed.startsWith(watch.slice(0, -1));
  if (watch.endsWith("/*")) {
    const folder = watch.slice(0, -2);
    return changed === folder || changed.startsWith(`${folder}/`);
  }
  return related(changed, watch);
}

/**
 * Whether a read of `key` is inside `watches`: the key, a path below a watched value
 * (`var:order.total` below `var:order`), or its kind. A file below a watched `file:` or `shared:`
 * key is another file, never read for the trigger: not covered, as with a folder pattern
 * (statewalker-fsm#335).
 */
export function covers(key: DataKey, watches: readonly DataKey[]): boolean {
  if (key.startsWith("state:")) return true;
  const isFile = key.startsWith("file:") || key.startsWith("shared:");
  for (const w of watches) {
    if (w === key) return true;
    if (w.endsWith(":*")) {
      if (key.startsWith(w.slice(0, -1))) return true;
    } else if (!isFile && !w.endsWith("/*") && key.length > w.length && key.startsWith(w)) {
      const next = key.charAt(w.length);
      if (next === "." || next === "/") return true;
    }
  }
  return false;
}

/** Whether a listing of `folder` (`file:/inbox`, `child:`) is inside `watches`. */
export function listCovered(folder: DataKey, watches: readonly DataKey[]): boolean {
  const pattern = folder.endsWith(":") ? `${folder}*` : `${folder.replace(/\/+$/, "")}/*`;
  return watches.indexOf(pattern) >= 0;
}

/**
 * The rules the evaluator of a trigger needs, given to it as a parameter: its source runs in a
 * Worker Loader isolate, where each of these functions is defined from its own source.
 */
export const KEY_RULES = { covers, listCovered, folderPattern, related };
export type KeyRules = typeof KEY_RULES;
