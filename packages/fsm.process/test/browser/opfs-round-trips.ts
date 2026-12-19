// Counts the OPFS calls made in this Worker, each a round trip to the browser process: the methods
// of the handles, writable streams, `File` reads and Web Locks, wrapped on their prototypes while
// counting. A test of the OPFS run store reads how many round trips a scenario step costs, the
// same on every machine, where its time is not (statewalker-fsm#484).

/** The calls counted, by `<interface>.<method>`. */
export type RoundTrips = Record<string, number>;

const COUNTED: Array<[name: string, proto: () => object | undefined, methods: string[]]> = [
  [
    "dir",
    () => globalThis.FileSystemDirectoryHandle?.prototype,
    ["getDirectoryHandle", "getFileHandle", "removeEntry", "entries", "resolve", "move", "remove"],
  ],
  [
    "file",
    () => globalThis.FileSystemFileHandle?.prototype,
    ["getFile", "createWritable", "createSyncAccessHandle", "move", "remove"],
  ],
  ["handle", () => globalThis.FileSystemHandle?.prototype, ["move", "remove", "isSameEntry"]],
  [
    "writable",
    () => globalThis.FileSystemWritableFileStream?.prototype,
    ["write", "close", "abort", "seek", "truncate"],
  ],
  // In Chromium each call of a sync access handle is a round trip as well.
  [
    "sync",
    () =>
      (globalThis as { FileSystemSyncAccessHandle?: { prototype: object } })
        .FileSystemSyncAccessHandle?.prototype,
    ["read", "write", "truncate", "flush", "getSize", "close"],
  ],
  ["blob", () => globalThis.Blob?.prototype, ["arrayBuffer", "text", "bytes"]],
  ["locks", () => globalThis.LockManager?.prototype, ["request"]],
];

/**
 * Starts counting: every call of a counted method adds one to its count until `stop()` puts the
 * methods back. `async` iterators (a folder's `entries()`) count once per listing.
 */
export function countRoundTrips() {
  const counts: RoundTrips = {};
  const restore: Array<() => void> = [];
  const wrapped = new Set<string>();
  for (const [name, protoOf, methods] of COUNTED) {
    for (const method of methods) {
      // Wrapped where it is defined (an inherited method once: `move`, a writable's `close`).
      let proto = protoOf() as Record<string, unknown> | undefined;
      while (proto && !Object.hasOwn(proto, method)) proto = Object.getPrototypeOf(proto);
      if (!proto) continue;
      const owner = proto;
      const id = `${owner.constructor?.name}.${method}`;
      if (wrapped.has(id)) continue;
      wrapped.add(id);
      const original = owner[method];
      if (typeof original !== "function") continue;
      const key = `${method === "move" || method === "remove" ? "handle" : name}.${method}`;
      owner[method] = function (this: unknown, ...args: unknown[]) {
        counts[key] = (counts[key] ?? 0) + 1;
        return (original as (...a: unknown[]) => unknown).apply(this, args);
      };
      restore.push(() => {
        owner[method] = original;
      });
    }
  }
  return {
    counts,
    total: () => Object.values(counts).reduce((sum, n) => sum + n, 0),
    reset() {
      for (const key of Object.keys(counts)) delete counts[key];
    },
    stop() {
      for (const undo of restore.splice(0)) undo();
    },
  };
}
