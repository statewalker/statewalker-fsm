// The run lock of a Node host: one lease file per run, renewed by its holder, taken over by
// another host only after it expired.
//
//   <run store>/locks/<run>.lease
//   {"version":1,"run","holder","pid","host","ttl","acquiredAt","expiresAt"}
//
// Taking: the lease is written whole to a temporary file, then linked into place (`link` fails
// when a lease exists, and nobody ever sees a half-written one). Taking over an expired lease:
// it is renamed to a unique tombstone (one rename wins); if what was renamed is not the lease
// judged expired (another host took it over in between), it is linked back and the takeover
// gives up, leaving the tombstone (a lease is never deleted unseen). While a tombstone of the run
// younger than `ttl` exists, a takeover is under way: a host that just created the lease gives
// it up again, so no lease appears in the moment a takeover empties the path. Renewing: only while the lease is more than `ttl / 4` from its expiry and still
// ours, by writing a temporary file and renaming it over the lease. A holder past that margin has
// lost its lease and must stop advancing the run. A file that is not a lease (torn, foreign)
// counts as held until `ttl` after it was last modified.
import { randomUUID } from "node:crypto";
import { link, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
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
  /** How long the lease lasts without renewal, in ms. */
  ttl: number;
  acquiredAt: number;
  expiresAt: number;
};

export type LeaseOptions = {
  /** How long a lease lasts without renewal, in ms (30 s). It is renewed every `ttl / 3`. */
  ttl?: number;
  /**
   * The clock the lease reads, in ms (`Date.now`). It must follow the wall clock (file mtimes are
   * compared with it); tests move it on to stand for a stall without blocking the event loop.
   */
  now?: () => number;
};

const DEFAULT_TTL = 30_000;

/** The folder of the lease files, and a run's lease file name in it. */
const leaseFolder = (store: { rootDir: string }) => join(store.rootDir, "locks");
const leaseName = (run: string) => `${run}.lease`;
const abandoners = new WeakMap<RunLease, () => void>();

/** Stops renewing `lease` without releasing it, as a host that died would: tests only. */
export function abandonLease(lease: RunLease): void {
  abandoners.get(lease)?.();
}

const isCode = (error: unknown, code: string) => (error as { code?: string })?.code === code;

/** What a lease path holds: nothing, a lease, or a file that is not one (with its mtime). */
type Found =
  | { kind: "none" }
  | { kind: "lease"; lease: LeaseRecord }
  | { kind: "other"; text: string; modified: number };

async function readFound(path: string): Promise<Found> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if (isCode(error, "ENOENT")) return { kind: "none" };
    throw error;
  }
  try {
    const lease = JSON.parse(text) as LeaseRecord;
    if (typeof lease?.holder === "string" && typeof lease.expiresAt === "number") {
      return { kind: "lease", lease };
    }
  } catch {
    // not a lease
  }
  const modified = await stat(path).then(
    (s) => s.mtimeMs,
    () => 0,
  );
  return { kind: "other", text, modified };
}

const sameFound = (a: Found, b: Found) =>
  a.kind === "lease" && b.kind === "lease"
    ? a.lease.holder === b.lease.holder &&
      a.lease.acquiredAt === b.lease.acquiredAt &&
      a.lease.expiresAt === b.lease.expiresAt
    : a.kind === "other" && b.kind === "other"
      ? a.text === b.text
      : false;

/** The lease of `run` in `store` as it is on disk now, if it holds one (expired or not). */
export async function readLease(
  store: { rootDir: string },
  run: string,
): Promise<LeaseRecord | undefined> {
  const found = await readFound(join(leaseFolder(store), leaseName(run)));
  return found.kind === "lease" ? found.lease : undefined;
}

/** The run lock over the lease files of `store` (a run store on the local disk). */
export function leaseRunLock(store: { rootDir: string }, options: LeaseOptions = {}): RunLock {
  const ttl = options.ttl ?? DEFAULT_TTL;
  const now = options.now ?? Date.now;
  const margin = ttl / 4;
  /** How far before its expiry a released lease is still removed (see `release`). */
  const releaseGuard = Math.min(margin, ttl / 20);
  const holder = randomUUID();
  const folder = leaseFolder(store);
  const fileOf = (run: string) => {
    if (!/^[A-Za-z0-9._-]+$/.test(run) || run.startsWith(".")) {
      throw new Error(`"${run}" is not a run id a lease can name`);
    }
    return join(folder, leaseName(run));
  };
  const record = (run: string, acquiredAt: number): LeaseRecord => ({
    version: LEASE_VERSION,
    run,
    holder,
    pid: process.pid,
    host: hostname(),
    ttl,
    acquiredAt,
    expiresAt: now() + ttl,
  });
  const expired = (found: Found) =>
    found.kind === "lease"
      ? found.lease.expiresAt <= now()
      : found.kind === "other"
        ? found.modified + ttl <= now()
        : true;

  /** Writes the lease whole, then links it into place; false when a lease is there. */
  const create = async (path: string, lease: LeaseRecord) => {
    const temp = `${path}.${randomUUID()}.tmp`;
    await writeFile(temp, JSON.stringify(lease));
    try {
      await link(temp, path);
      return true;
    } catch (error) {
      if (isCode(error, "EEXIST")) return false;
      throw error;
    } finally {
      await unlink(temp).catch(() => {});
    }
  };

  /** Moves the expired `found` away; false when another host moved or replaced it first. */
  const takeOver = async (path: string, found: Found) => {
    if (found.kind === "none") return true;
    const tombstone = `${path}.${randomUUID()}.expired`;
    try {
      await rename(path, tombstone);
    } catch (error) {
      if (isCode(error, "ENOENT")) return true;
      throw error;
    }
    const moved = await readFound(tombstone);
    if (!sameFound(moved, found)) {
      // Not the lease judged expired: another host's, taken in between. Put it back; if
      // something is there already, keep the tombstone (it blocks fresh leases, see `fresh`).
      const back = await link(tombstone, path).then(
        () => true,
        () => false,
      );
      if (back) await unlink(tombstone).catch(() => {});
      return false;
    }
    await unlink(tombstone).catch(() => {});
    return true;
  };

  /** Whether a tombstone of `run` younger than `ttl` exists: a takeover is under way. */
  const takeoverUnderWay = async (run: string) => {
    const prefix = `${leaseName(run)}.`;
    for (const name of await readdir(folder).catch(() => [] as string[])) {
      if (!name.startsWith(prefix) || !name.endsWith(".expired")) continue;
      const modified = await stat(join(folder, name)).then(
        (st) => st.mtimeMs,
        () => 0,
      );
      if (modified + ttl > now()) return true;
    }
    return false;
  };

  return {
    async acquire(run) {
      const path = fileOf(run);
      await mkdir(folder, { recursive: true });
      const acquiredAt = now();
      let current = record(run, acquiredAt);
      if (!(await create(path, current))) {
        const found = await readFound(path);
        if (!expired(found)) return undefined;
        if (!(await takeOver(path, found))) return undefined;
        current = record(run, acquiredAt);
        if (!(await create(path, current))) return undefined;
      }
      if (await takeoverUnderWay(run)) {
        // Created in the moment a takeover emptied the path: give it up.
        const found = await readFound(path);
        if (found.kind === "lease" && found.lease.holder === holder) {
          await unlink(path).catch(() => {});
        }
        return undefined;
      }

      let held = true;
      let released = false;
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
        // Near or past its expiry, another host may take it: renewing could overwrite theirs.
        if (now() >= current.expiresAt - margin) return lose();
        if (!writing) return;
        const found = await readFound(path);
        if (
          found.kind !== "lease" ||
          found.lease.holder !== holder ||
          found.lease.acquiredAt !== current.acquiredAt
        ) {
          return lose();
        }
        const next = { ...current, expiresAt: now() + ttl };
        const temp = `${path}.${randomUUID()}.tmp`;
        await writeFile(temp, JSON.stringify(next));
        if (now() >= current.expiresAt - margin) {
          await unlink(temp).catch(() => {});
          return lose();
        }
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
          // Bounded by time: a late renewal timer never lets an expiring lease read as held.
          if (held && now() >= current.expiresAt - margin) lose();
          return held;
        },
        onLost(handler) {
          lostHandlers.add(handler);
          return () => lostHandlers.delete(handler);
        },
        async release() {
          // Also after the lease was lost (a stall past the renewal margin): while the file is
          // still this lease, nobody else holds the run, and leaving it would lock the run out
          // until it expires.
          if (released) return;
          released = true;
          held = false;
          clearInterval(timer);
          await renewing;
          const found = await readFound(path);
          if (
            found.kind === "lease" &&
            found.lease.holder === holder &&
            found.lease.acquiredAt === current.acquiredAt &&
            // Only before it expires, by more than the unlink takes: from its expiry on, another
            // host may be taking it over, and an unlink could remove that host's new lease.
            // Expired, it locks nobody out: the next acquire takes it over.
            now() < found.lease.expiresAt - releaseGuard
          ) {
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
