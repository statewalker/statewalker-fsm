// The run lock of a Node host: one lease file per run, renewed by its holder, taken over by
// another host only after it expired.
//
//   <run store>/locks/<run>.lease   {"version":1,"run","holder","pid","host","acquiredAt","expiresAt"}
//
// Taking: the file is created exclusively (`wx`); one host wins. Taking over an expired lease:
// it is renamed to a unique tombstone first (one rename wins), then created again. Renewing:
// only while the lease has not expired, by writing a temporary file and renaming it over the
// lease, after checking it is still ours; a holder that finds its lease expired has lost it, and
// must stop advancing the run.
import { randomUUID } from "node:crypto";
import { link, mkdir, open, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { hostname } from "node:os";
import { join } from "node:path";
import type { RunLease, RunLock } from "../core/index.ts";

/** The lease file's format version. */
export const LEASE_VERSION = 1;

export type LeaseRecord = {
  version: number;
  run: string;
  /** The holding lock's id (one per host process). */
  holder: string;
  pid: number;
  host: string;
  acquiredAt: number;
  expiresAt: number;
};

export type LeaseOptions = {
  /** How long a lease lasts without renewal, in ms (30 s). It is renewed every `ttl / 3`. */
  ttl?: number;
};

const DEFAULT_TTL = 30_000;
const abandoners = new WeakMap<RunLease, () => void>();

/** Stops renewing `lease` without releasing it, as a host that died would: tests only. */
export function abandonLease(lease: RunLease): void {
  abandoners.get(lease)?.();
}

const isCode = (error: unknown, code: string) => (error as { code?: string })?.code === code;

async function readLease(path: string): Promise<LeaseRecord | undefined> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as LeaseRecord;
  } catch (error) {
    if (isCode(error, "ENOENT")) return undefined;
    // A torn or foreign file: treat it as an expired lease of nobody.
    return undefined;
  }
}

/** The run lock over the lease files of `store` (a run store on the local disk). */
export function leaseRunLock(store: { rootDir: string }, options: LeaseOptions = {}): RunLock {
  const ttl = options.ttl ?? DEFAULT_TTL;
  const holder = randomUUID();
  const folder = join(store.rootDir, "locks");
  const fileOf = (run: string) => {
    if (!/^[A-Za-z0-9._-]+$/.test(run) || run.startsWith(".")) {
      throw new Error(`"${run}" is not a run id a lease can name`);
    }
    return join(folder, `${run}.lease`);
  };
  const record = (run: string, acquiredAt: number): LeaseRecord => ({
    version: LEASE_VERSION,
    run,
    holder,
    pid: process.pid,
    host: hostname(),
    acquiredAt,
    expiresAt: Date.now() + ttl,
  });

  /** Creates the lease file if there is none; false when another exists. */
  const create = async (path: string, lease: LeaseRecord) => {
    try {
      const handle = await open(path, "wx");
      try {
        await handle.writeFile(JSON.stringify(lease));
      } finally {
        await handle.close();
      }
      return true;
    } catch (error) {
      if (isCode(error, "EEXIST")) return false;
      throw error;
    }
  };

  /** Moves an expired lease away; false when another host moved or renewed it first. */
  const takeOver = async (path: string, expired: LeaseRecord | undefined) => {
    const tombstone = `${path}.${randomUUID()}.expired`;
    try {
      await rename(path, tombstone);
    } catch (error) {
      if (isCode(error, "ENOENT")) return true;
      throw error;
    }
    const moved = await readLease(tombstone);
    const same = moved?.holder === expired?.holder && moved?.expiresAt === expired?.expiresAt;
    if (!same && moved && moved.expiresAt > Date.now()) {
      // Renewed between our read and our rename: put it back, unless a new lease exists.
      await link(tombstone, path).catch(() => {});
      await unlink(tombstone).catch(() => {});
      return false;
    }
    await unlink(tombstone).catch(() => {});
    return true;
  };

  return {
    async acquire(run) {
      const path = fileOf(run);
      await mkdir(folder, { recursive: true });
      const now = Date.now();
      let current = record(run, now);
      if (!(await create(path, current))) {
        const existing = await readLease(path);
        if (existing && existing.expiresAt > Date.now()) return undefined;
        if (!(await takeOver(path, existing))) return undefined;
        current = record(run, now);
        if (!(await create(path, current))) return undefined;
      }

      let held = true;
      let writing = true;
      const lostHandlers = new Set<() => void>();
      const lose = () => {
        if (!held) return;
        held = false;
        clearInterval(timer);
        for (const handler of [...lostHandlers]) handler();
      };
      const renew = async () => {
        if (!held) return;
        // Past its expiry, another host may hold it now: renewing could overwrite theirs.
        if (Date.now() >= current.expiresAt - Math.min(50, ttl / 10)) return lose();
        if (!writing) return;
        const onDisk = await readLease(path);
        if (onDisk?.holder !== holder || onDisk.acquiredAt !== current.acquiredAt) return lose();
        const next = { ...current, expiresAt: Date.now() + ttl };
        const temp = `${path}.${randomUUID()}.tmp`;
        await writeFile(temp, JSON.stringify(next));
        await rename(temp, path);
        current = next;
      };
      let renewing: Promise<void> = Promise.resolve();
      const timer = setInterval(
        () => {
          renewing = renewing.then(renew).catch(() => lose());
        },
        Math.max(5, Math.floor(ttl / 3)),
      );
      timer.unref?.();

      const lease: RunLease = {
        run,
        get held() {
          return held;
        },
        onLost(handler) {
          lostHandlers.add(handler);
          return () => lostHandlers.delete(handler);
        },
        async release() {
          if (!held) return;
          held = false;
          clearInterval(timer);
          await renewing;
          const onDisk = await readLease(path);
          if (onDisk?.holder === holder && onDisk.acquiredAt === current.acquiredAt) {
            await unlink(path).catch(() => {});
          }
        },
      };
      abandoners.set(lease, () => {
        writing = false;
      });
      return lease;
    },
  };
}
