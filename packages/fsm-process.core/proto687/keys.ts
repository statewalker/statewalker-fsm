// PROTOTYPE (#687, triggers). The one owner of the data-key vocabulary: what a trigger can observe,
// as a string `<kind>:<path>`. Every read a trigger makes, every watch it declares and every change
// the engine (or a watcher) reports is a key or a pattern of this module.
//   var:<name>[.<path>]   a variable (the engine writes top-level keys; a read may go deeper)
//   file:/<path>          a file of the instance's own data
//   shared:/<path>        a file of the run's shared data
//   form:<id>             a form's data (a request, and once submitted its submission)
//   child:<instance>      a child's end
//   state:<name>          the visit's own state data (enteredAt, ...)
//   clock                 the time
// Patterns: a key, a key ending in `/*` (the direct entries of a folder) or `/**` (all below), or
// `<kind>:*` (every key of a kind).
export type DataKind = "var" | "file" | "shared" | "form" | "child" | "state" | "clock";
export type DataKey = string;

const KINDS = new Set<DataKind>(["var", "file", "shared", "form", "child", "state", "clock"]);

export function parseKey(key: DataKey): { kind: DataKind; path: string } {
  if (key === "clock") return { kind: "clock", path: "" };
  const i = key.indexOf(":");
  const kind = key.slice(0, i) as DataKind;
  if (i < 0 || !KINDS.has(kind)) throw new Error(`not a data key: ${key}`);
  return { kind, path: key.slice(i + 1) };
}

export const key = (kind: DataKind, path = "") => (kind === "clock" ? "clock" : `${kind}:${path}`);

/** The folder pattern of a listing: what `list("file:/inbox")` depends on. */
export const folderPattern = (folder: DataKey) =>
  folder.endsWith(":") ? `${folder}*` : `${folder.replace(/\/+$/, "")}/*`;

const SEP = /[./]/;
/** `a` is `b`, or one is below the other (`var:order` and `var:order.total`). */
function related(a: string, b: string): boolean {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return long.startsWith(short) && SEP.test(long[short.length]);
}

/** Whether a change of `changed` may change what a read or watch of `dep` sees. */
export function affects(changed: DataKey, dep: DataKey): boolean {
  if (dep.endsWith(":*")) return changed.startsWith(dep.slice(0, -1));
  if (dep.endsWith("/**")) return changed.startsWith(dep.slice(0, -2));
  if (dep.endsWith("/*")) {
    const folder = dep.slice(0, -1);
    if (!changed.startsWith(folder)) return false;
    return !changed.slice(folder.length).includes("/");
  }
  return related(changed, dep);
}

/** Whether a read of `read` is covered by the declared watches. */
export const covered = (read: DataKey, watches: readonly DataKey[]) =>
  watches.some((w) => (w.endsWith("*") ? affects(read, w) : related(read, w) && read.startsWith(w)));
