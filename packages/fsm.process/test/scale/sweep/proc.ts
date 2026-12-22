// A process's CPU time and memory, read from Linux's /proc (statewalker-root#773): the sweep
// measures the runtimes it cannot measure from inside (workerd: its clocks stop in production and
// it has no CPU or memory API) by the process that hosts them. The one module that reads /proc.
import { readdirSync, readFileSync } from "node:fs";

/** Clock ticks per second of /proc's times (USER_HZ: 100 on every Linux the sweep runs on). */
const USER_HZ = 100;

/** The fields after the name of a /proc/<pid>/stat line (the name may hold spaces and parens). */
const fieldsOf = (stat: string) => stat.slice(stat.lastIndexOf(")") + 2).split(" ");

/** The CPU time of a process, user and system, in ms, from its /proc/<pid>/stat line. */
export function cpuMsOfStat(stat: string): number {
  const fields = fieldsOf(stat);
  // utime and stime: fields 14 and 15 of the line, 11 and 12 after the state.
  return ((Number(fields[11]) + Number(fields[12])) * 1000) / USER_HZ;
}

/** A process's parent and name, from its /proc/<pid>/stat line. */
export function parentOfStat(stat: string): { ppid: number; name: string } {
  return {
    ppid: Number(fieldsOf(stat)[1]),
    name: stat.slice(stat.indexOf("(") + 1, stat.lastIndexOf(")")),
  };
}

/** A process's resident high-water mark (VmHWM), in bytes, from its /proc/<pid>/status. */
export function highWaterOfStatus(status: string): number {
  return Number(/VmHWM:\s+(\d+)\s+kB/.exec(status)?.[1] ?? 0) * 1024;
}

const read = (pid: number, file: string) => {
  try {
    return readFileSync(`/proc/${pid}/${file}`, "utf8");
  } catch {
    return undefined;
  }
};

/** The processes below `root` (its children, theirs, …) whose name matches `name`. */
export function descendants(root: number, name: RegExp): number[] {
  const parents = new Map<number, { ppid: number; name: string }>();
  for (const entry of readdirSync("/proc")) {
    if (!/^\d+$/.test(entry)) continue;
    const stat = read(Number(entry), "stat");
    if (stat) parents.set(Number(entry), parentOfStat(stat));
  }
  const below = new Set([root]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [pid, { ppid }] of parents) {
      if (below.has(ppid) && !below.has(pid)) {
        below.add(pid);
        grew = true;
      }
    }
  }
  return [...below].filter((pid) => pid !== root && name.test(parents.get(pid)?.name ?? ""));
}

/** The resident high-water mark of a process, in bytes (0 once it is gone). */
export const highWaterOf = (pid: number) => {
  const status = read(pid, "status");
  return status ? highWaterOfStatus(status) : 0;
};

/** A thread of a process: its process and thread ids. */
export type Thread = { pid: number; tid: number };

/** The threads named like `name` of the processes whose command line holds `command`. */
export function threadsOf(command: string, name: RegExp): Thread[] {
  const found: Thread[] = [];
  for (const entry of readdirSync("/proc")) {
    if (!/^\d+$/.test(entry)) continue;
    const pid = Number(entry);
    if (!read(pid, "cmdline")?.includes(command)) continue;
    let tids: string[] = [];
    try {
      tids = readdirSync(`/proc/${pid}/task`);
    } catch {
      continue;
    }
    for (const tid of tids) {
      if (name.test(read(pid, `task/${tid}/comm`)?.trim() ?? "")) {
        found.push({ pid, tid: Number(tid) });
      }
    }
  }
  return found;
}

/** The CPU time of a thread so far, in ms (undefined once it is gone). */
export const threadCpuMs = ({ pid, tid }: Thread) => {
  const stat = read(pid, `task/${tid}/stat`);
  return stat ? cpuMsOfStat(stat) : undefined;
};

/** A process's /proc/<pid>/stat line (undefined once it is gone). */
export const statOf = (pid: number) => read(pid, "stat");

/** A thread of a process, as /proc/<pid>/task/<tid> holds it: its id, name and stat line. */
export type ThreadStat = { tid: number; name: string; stat: string };

/** The threads of a process, each with its name and stat line (none once it is gone). */
export function threadStatsOf(pid: number): ThreadStat[] {
  let tids: string[] = [];
  try {
    tids = readdirSync(`/proc/${pid}/task`);
  } catch {
    return [];
  }
  const found: ThreadStat[] = [];
  for (const tid of tids) {
    const stat = read(pid, `task/${tid}/stat`);
    if (stat) found.push({ tid: Number(tid), name: parentOfStat(stat).name, stat });
  }
  return found;
}
