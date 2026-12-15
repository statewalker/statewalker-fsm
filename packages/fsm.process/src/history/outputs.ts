// The outputs baselines in history (core's outputs.ts owns their shape): the `outputs` entry a
// leaf visit logs when it reads its baseline, and the snapshot's `outputs` field the entries fold
// into. Everything else in history builds and folds them through this module.
import { type OutputsBaseline, outputsBaseline } from "../core/index.ts";
import type { OutputsEntry } from "./entries.ts";
import type { SnapshotRecord } from "./records.ts";

/** The entry (unstamped) of a baseline an instance's visit read. */
export function outputsEntry(
  instance: string,
  baseline: OutputsBaseline,
): Omit<OutputsEntry, "stamp"> {
  const { state, visit, entry } = baseline;
  return { type: "outputs", instance, state, visit, entry: { ...entry } };
}

/** Folds an `outputs` entry into a snapshot: its state's baseline is the entry's. */
export function foldOutputs(snapshot: SnapshotRecord, entry: OutputsEntry) {
  const baseline = outputsBaseline(entry.state, entry.visit, entry.entry);
  const kept = (snapshot.outputs ?? []).filter((b) => b.state !== entry.state);
  if (baseline) kept.push(baseline);
  setOutputs(snapshot, kept);
}

/** After a step: only the baselines of the visits still active are kept. */
export function dropEndedOutputs(snapshot: SnapshotRecord) {
  if (!snapshot.outputs) return;
  const path = new Set(snapshot.machine.path);
  setOutputs(
    snapshot,
    snapshot.outputs.filter((b) => path.has(b.state) && snapshot.visits[b.state] === b.visit),
  );
}

/** An ended instance has no active visit, so no baseline. */
export function clearOutputs(snapshot: SnapshotRecord) {
  delete snapshot.outputs;
}

function setOutputs(snapshot: SnapshotRecord, outputs: OutputsBaseline[]) {
  if (outputs.length) snapshot.outputs = outputs;
  else delete snapshot.outputs;
}
