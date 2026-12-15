// Applying a migration (statewalker-root#663): writes a clean migration plan (core/migration.ts)
// into a run that no engine advances: the withdrawn requests' `close` entries and the data files'
// `write` entries, then one `migrate` entry per instance, their stamps one after another (the
// act), the job records, the checkpoint (snapshots and run.json, with the new hash and pinned
// closure) and a full run commit. The `migrate` entry's shape is entries.ts's.
import {
  type Actor,
  type AgentScript,
  type Clock,
  createStamper,
  dataPath,
  jobPath,
  jobStore,
  type MigrationPlan,
  RUN_RECORD,
  type RunStore,
  runFilePath,
  runFolder,
  runRelativePath,
  snapshotPath,
} from "../core/index.ts";
import { uncommitted, writeCheckpoint } from "./checkpoint.ts";
import type { HistoryEntry, MigrateEntry } from "./entries.ts";
import type { History } from "./history.ts";
import type { HistoryLog } from "./log.ts";
import type { RunRecord, SnapshotRecord } from "./records.ts";
import type { RunVcs } from "./repository.ts";
import { commitMessage, commitStamp, indexEntryOf, writeIndexEntry } from "./run-files.ts";

const encoder = new TextEncoder();

/** The summary of a migration's run commit. */
const migrateSummary = (plan: MigrationPlan) => `migrate ${plan.from} to ${plan.to}`;

/**
 * Applies `plan` to its run, which must be at rest and advanced by no engine. Throws when the plan
 * has problems or the run moved on since it was planned (`base`, the stamp it was planned at).
 */
export async function applyMigration(
  history: History,
  deps: { runStore: RunStore; log: HistoryLog; vcs: RunVcs; clock: Clock },
  plan: MigrationPlan,
  options: { actor: Actor; script?: AgentScript; base: string },
): Promise<void> {
  if (plan.problems.length) throw new Error(`the migration of ${plan.run} has problems`);
  if (plan.same || !plan.instances.length) return;
  const { run } = plan;
  const { files } = deps.runStore;
  const state = await history.restore(run);
  if (state.stamp !== options.base) {
    throw new Error(`run ${run} moved on since its migration was planned`);
  }
  const repo = await deps.vcs.open(files, runFolder(run));
  let headStamp = "";
  for await (const c of repo.log()) {
    headStamp = commitStamp(c.message);
    break;
  }
  // What was written after the head commit and no commit took yet joins this commit.
  const all = state.instances.map((s) => s.instance);
  const { paths } = await uncommitted(deps.runStore, deps.log, run, headStamp, all);
  const stamper = createStamper(deps.clock, { start: state.stamp });
  /** The act begins at the migration's first entry: its `close` and `write` entries are in it. */
  let first: string | undefined;
  const stamp = () => {
    const next = stamper();
    first ??= next;
    return next;
  };
  const at = deps.clock.now();
  const writers = new Map<string, ReturnType<History["writer"]>>();
  const append = async (entry: HistoryEntry) => {
    let writer = writers.get(entry.instance);
    if (!writer) {
      writer = history.writer(run, entry.instance);
      writers.set(entry.instance, writer);
    }
    await writer.append(entry);
    const chunk = writer.chunk;
    if (chunk) paths.add(runRelativePath(run, chunk) as string);
  };

  // 1. The withdrawn requests, then the data files the scripts wrote.
  for (const m of plan.instances) {
    for (const { state: s, visit, key } of m.closed) {
      await append({
        type: "close",
        stamp: stamp(),
        instance: m.instance,
        state: s,
        visit,
        id: key,
        status: "withdrawn",
      });
    }
    for (const [path, content] of Object.entries(m.files)) {
      const file = runFilePath(run, dataPath(m.instance, path));
      if (content === null) await files.remove(file);
      else await files.write(file, [encoder.encode(content)]);
      paths.add(dataPath(m.instance, path));
      await append({ type: "write", stamp: stamp(), instance: m.instance, path, content });
    }
  }

  // 2. The act: one `migrate` entry per instance, stamped one after another.
  const stamps = plan.instances.map(() => stamp());
  const act = { first: first as string, last: stamps.at(-1) as string };
  const snapshots: SnapshotRecord[] = [];
  for (const [i, m] of plan.instances.entries()) {
    const before = state.instances.find((s) => s.instance === m.instance);
    const entry: MigrateEntry = {
      type: "migrate",
      stamp: stamps[i] as string,
      instance: m.instance,
      act,
      from: { process: before?.process ?? m.process, hash: m.from.hash, version: m.from.version },
      to: { process: m.process, hash: m.to.hash, version: m.to.version },
      scripts: [...m.scripts],
      remap: { ...m.remap },
      ...(options.script ? { script: structuredClone(options.script) } : {}),
      actor: options.actor,
      at,
      snapshot: structuredClone(m.snapshot),
    };
    await append(entry);
    snapshots.push({ ...structuredClone(m.snapshot), stamp: act.last });
    // 3. The job records, their visits renamed.
    const store = jobStore(files, run, m.instance);
    for (const job of m.jobs) {
      await store.write(job);
      paths.add(jobPath(m.instance, job.key));
    }
  }
  for (const writer of writers.values()) writer.closeChunk();

  // 4. The checkpoint, then a full run commit at the act's end.
  const record: RunRecord = {
    ...state.run,
    hash: plan.to,
    pinned: [...plan.pinned],
    stamp: act.last,
  };
  for (const path of await writeCheckpoint(files, run, record, snapshots)) paths.add(path);
  for (const s of snapshots) paths.add(snapshotPath(s.instance));
  paths.add(RUN_RECORD);
  const commit = await repo.commit({
    paths,
    message: commitMessage(act.last, migrateSummary(plan)),
    time: deps.clock.now(),
  });
  await writeIndexEntry(files, indexEntryOf(record, commit));
}
