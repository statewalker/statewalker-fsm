// A large file's write by reference (statewalker-fsm#227, option B; run layout 3): its `write`
// entry holds the content's SHA-256 and byte size (`ref`, `size`) in place of its text, and the
// content is stored once as the run's object (the run repository's LFS object of that oid), which
// the commit reuses. Whether a write refers, and what an entry's content is, are decided and read
// only here.
import { utf8Length } from "../core/index.ts";
import type { HistoryEntry, WriteEntry } from "./entries.ts";

/** A file's content by reference: the SHA-256 of its bytes (lowercase hex) and their number. */
export type ContentRef = { ref: string; size: number };

/**
 * Content above this many bytes is referred to (1 MiB): the size above which the run repository
 * commits a file as an LFS object, so the write's object and the commit's are one.
 */
export const REF_THRESHOLD = 1024 * 1024;

/** The first run layout whose write entries may refer to their content. */
export const REF_LAYOUT = 3;

/** What a write left logged for a file: its text, its removal (`null`), or its reference. */
export type LoggedContent = string | null | ContentRef;

/** Whether a run of `layout` logs a write of `bytes` bytes by reference. */
export const refersByContent = (layout: number, bytes: number) =>
  layout >= REF_LAYOUT && bytes > REF_THRESHOLD;

/** Whether a run of `layout` logs a write of `text` (null: a removal) by reference. */
export const refersToText = (layout: number, text: string | null) =>
  text !== null &&
  layout >= REF_LAYOUT &&
  text.length * 3 > REF_THRESHOLD &&
  refersByContent(layout, utf8Length(text));

/** The fields a write entry holds for its content: the text, `null`, or the reference. */
export const contentFields = (
  content: LoggedContent,
): { content: string | null } | { ref: string; size: number } =>
  isRef(content) ? { ref: content.ref, size: content.size } : { content };

const isRef = (value: LoggedContent): value is ContentRef =>
  value !== null && typeof value === "object";

/** A write entry's reference, when it refers to its content. */
export function writeRefOf(entry: HistoryEntry): ContentRef | undefined {
  if (entry.type !== "write" || !("ref" in entry)) return undefined;
  return { ref: entry.ref, size: entry.size };
}

/** What a write entry logged: its text, `null` (a removal), or its reference. */
export const loggedContent = (entry: WriteEntry): LoggedContent =>
  writeRefOf(entry) ?? (entry as { content: string | null }).content;

/** Whether a write entry removed its file. */
export const isRemoval = (entry: WriteEntry) => loggedContent(entry) === null;

const decoder = new TextDecoder();

/**
 * The bytes of what was logged for a file: `undefined` for a removal, the text encoded, or the
 * object's bytes, read through `open` (whole: a caller that reads a range uses `openLogged`).
 */
export async function loggedBytes(
  logged: LoggedContent,
  open: (ref: ContentRef) => Promise<AsyncIterable<Uint8Array> | undefined>,
): Promise<Uint8Array | undefined> {
  if (logged === null) return undefined;
  if (!isRef(logged)) return new TextEncoder().encode(logged);
  const content = await open(logged);
  if (!content) throw new Error(`the run holds no object ${logged.ref}`);
  const out = new Uint8Array(logged.size);
  let at = 0;
  for await (const part of content) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The text of what was logged for a file (`null` for a removal), its object read when a ref. */
export async function loggedText(
  logged: LoggedContent,
  open: (ref: ContentRef) => Promise<AsyncIterable<Uint8Array> | undefined>,
): Promise<string | null> {
  if (logged === null || !isRef(logged)) return logged;
  return decoder.decode(await loggedBytes(logged, open));
}

/** A reference, when `logged` is one. */
export const refOf = (logged: LoggedContent): ContentRef | undefined =>
  isRef(logged) ? logged : undefined;
