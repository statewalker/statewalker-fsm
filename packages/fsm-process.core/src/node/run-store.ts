// The run store and the clock of a Node host.
import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import type { Clock, RunStore } from "../core/index.ts";

/**
 * The run store of a Node host: run repositories in the folder `rootDir`, through the Node
 * FilesApi, with `append` on `fs.appendFile` (log chunks grow without being rewritten).
 */
export function nodeRunStore(rootDir: string): RunStore & { readonly rootDir: string } {
  const root = resolve(rootDir);
  const files = new NodeFilesApi({ rootDir: root });
  const onDisk = (path: string) => {
    const full = resolve(root, `.${sep}${path}`);
    if (full !== root && !full.startsWith(root + sep)) {
      throw new Error(`"${path}" is outside the run store`);
    }
    return full;
  };
  return {
    rootDir: root,
    files,
    async append(path, bytes) {
      const full = onDisk(path);
      await mkdir(dirname(full), { recursive: true });
      await appendFile(full, bytes);
    },
  };
}

/** setTimeout's longest delay (about 24.8 days); a later alarm is re-armed in steps. */
const MAX_DELAY = 2 ** 31 - 1;

/** The clock of a Node host: the system time and one `setTimeout` for the earliest alarm. */
export function nodeClock(): Clock {
  const handlers = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const clear = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };
  const arm = (at: number) => {
    clear();
    const delay = Math.max(0, at - Date.now());
    timer = setTimeout(
      () => {
        timer = undefined;
        if (Date.now() < at) return arm(at);
        for (const handler of [...handlers]) handler();
      },
      Math.min(delay, MAX_DELAY),
    );
    // The alarm alone never keeps a process alive: a host that stays up holds its own handles.
    timer.unref?.();
  };
  return {
    now: () => Date.now(),
    setAlarm: (at) => (at === undefined ? clear() : arm(at)),
    onAlarm(handler) {
      handlers.add(handler);
      return () => handlers.delete(handler);
    },
  };
}
