// Large inline data of snapshots (statewalker-root#664), the one owner of its stored shape. When
// an instance's inline data (each variable, its item, each state data record) is above
// INLINE_DATA_LIMIT as compact JSON, values of BLOB_FLOOR or more move out, the largest first,
// until the rest fits. Each moved value is a content-addressed blob,
// `instances/<i>/blobs/<sha256>.json` (layout.ts), holding its compact JSON: the exact bytes
// hashed. The snapshot names them in `refs`, by JSON pointer (`/variables/<name>`, `/item`,
// `/stateData/<n>`); a moved variable or item is left out, a moved state data slot is `null`.
// Blobs never change once written, and are written before the snapshot naming them. A snapshot
// without large data has no `refs` and is layout 1's byte for byte. Decided on #664 (the human
// approved the recommended layout, keeping layout 1, 2026-12-10).
import { INLINE_DATA_LIMIT, pointer, Sha256, unpointer } from "../core/index.ts";
import type { SnapshotRecord } from "./records.ts";

/** Values smaller than this stay inline whatever happens: no blob per changing counter. */
export const BLOB_FLOOR = 4 * 1024;

const encoder = new TextEncoder();

/** A value that may move out: its pointer and its compact JSON. */
type Candidate = { pointer: string; text: string; size: number };

function candidates(s: SnapshotRecord): Candidate[] {
  const out: Candidate[] = [];
  const add = (pointer: string, value: unknown) => {
    const text = JSON.stringify(value);
    out.push({ pointer, text, size: encoder.encode(text).length });
  };
  for (const [key, value] of Object.entries(s.variables ?? {})) {
    add(`/variables/${pointer(key)}`, value);
  }
  if (s.item !== undefined) add("/item", s.item);
  (s.stateData ?? []).forEach((record, i) => {
    if (record !== null) add(`/stateData/${i}`, record);
  });
  return out;
}

/** The values that move out: none under the limit, else the largest first until the rest fits. */
function chosen(s: SnapshotRecord, limit: number): Candidate[] {
  const all = candidates(s);
  let left = all.reduce((n, c) => n + c.size, 0);
  if (left <= limit) return [];
  const moved: Candidate[] = [];
  const order = all
    .filter((c) => c.size >= BLOB_FLOOR)
    .sort((a, b) => b.size - a.size || (a.pointer < b.pointer ? -1 : 1));
  for (const c of order) {
    if (left <= limit) break;
    moved.push(c);
    left -= c.size;
  }
  return moved;
}

/** The hashes of the last values hashed, by their text: an unchanged value is not hashed again. */
const hashes = new Map<string, string>();
const MAX_HASHES = 32;

function hashOf(text: string): string {
  const known = hashes.get(text);
  if (known) return known;
  const hash = new Sha256().update(encoder.encode(text)).hex();
  if (hashes.size >= MAX_HASHES) hashes.delete(hashes.keys().next().value as string);
  hashes.set(text, hash);
  return hash;
}

/**
 * The snapshot as stored: under the limit, itself; above it, with its largest values moved out and
 * named in `refs`. `blobs` holds each moved value's bytes by its hash.
 */
export function externalize(
  s: SnapshotRecord,
  limit: number = INLINE_DATA_LIMIT,
): { record: SnapshotRecord; blobs: Map<string, Uint8Array> } {
  const moved = chosen(s, limit);
  const blobs = new Map<string, Uint8Array>();
  if (!moved.length) return { record: s, blobs };
  const record: SnapshotRecord = { ...s, variables: { ...s.variables } };
  if (s.stateData) record.stateData = [...s.stateData];
  const refs: Record<string, string> = {};
  for (const c of moved) {
    const hash = hashOf(c.text);
    blobs.set(hash, encoder.encode(c.text));
    refs[c.pointer] = hash;
    const [, area, key] = c.pointer.split("/");
    if (area === "variables") delete record.variables[unpointer(key)];
    else if (area === "item") delete record.item;
    else if (area === "stateData") (record.stateData as unknown[])[Number(key)] = null;
  }
  record.refs = refs;
  return { record, blobs };
}

/**
 * A stored snapshot with its moved values back in place, read by hash (`read` gives a blob's
 * text, undefined when it is missing: then this throws).
 */
export async function resolveRefs(
  stored: SnapshotRecord,
  read: (hash: string) => Promise<string | undefined>,
): Promise<SnapshotRecord> {
  if (!stored.refs) return stored;
  const { refs, ...rest } = stored;
  const s = { ...rest, variables: { ...rest.variables } } as SnapshotRecord;
  if (rest.stateData) s.stateData = [...rest.stateData];
  for (const [pointer, hash] of Object.entries(refs)) {
    const text = await read(hash);
    if (text === undefined) {
      throw new Error(`snapshot of ${stored.instance}: the blob ${hash} of ${pointer} is missing`);
    }
    const value = JSON.parse(text);
    const [, area, key] = pointer.split("/");
    if (area === "variables") s.variables[unpointer(key)] = value;
    else if (area === "item") s.item = value;
    else if (area === "stateData") (s.stateData as unknown[])[Number(key)] = value;
  }
  return s;
}
