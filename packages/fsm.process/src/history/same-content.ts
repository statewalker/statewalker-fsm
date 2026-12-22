// Whether two files hold the same bytes, read side by side a chunk at a time (never held whole):
// an alternative's files against its original's (alternatives.ts), and a run folder's working
// file against the commit that holds it (a run's copy, debug's restart-across.ts).
import { Sha256 } from "../core/index.ts";
import type { OpenedBlob } from "./repository.ts";

/**
 * Whether two opened files hold the same bytes: their sizes first, then their SHA-256 when both
 * are known (LFS objects), else the bytes.
 */
export async function sameContent(a: OpenedBlob | undefined, b: OpenedBlob | undefined) {
  if (!a || !b || a.size !== b.size) return false;
  if (a.sha256 && b.sha256) return a.sha256 === b.sha256;
  return sameBytes(a.content, b.content);
}

/**
 * Whether `content` holds the bytes of `opened` (a file opened at a commit): of an LFS file, its
 * size and SHA-256 against the pointer's, in one pass over `content` (the object is never read);
 * else the bytes side by side. `opened.content` is read only in the second case.
 */
export async function holdsContent(
  opened: OpenedBlob,
  content: AsyncIterable<Uint8Array>,
): Promise<boolean> {
  if (!opened.sha256) return sameBytes(opened.content, content);
  const sha = new Sha256();
  let size = 0;
  for await (const part of content) {
    size += part.length;
    if (size > opened.size) return false;
    sha.update(part);
  }
  return size === opened.size && sha.hex() === opened.sha256;
}

/** Whether two streams give the same bytes, compared as they come; both are let go at the end. */
async function sameBytes(a: AsyncIterable<Uint8Array>, b: AsyncIterable<Uint8Array>) {
  const left = a[Symbol.asyncIterator]();
  const right = b[Symbol.asyncIterator]();
  let x: Uint8Array = new Uint8Array(0);
  let y: Uint8Array = new Uint8Array(0);
  try {
    for (;;) {
      if (!x.length) {
        const next = await left.next();
        x = next.done ? x : next.value;
        if (next.done) {
          if (y.length) return false;
          // The right one ends too, past empty chunks.
          for (let more = await right.next(); !more.done; more = await right.next()) {
            if (more.value.length) return false;
          }
          return true;
        }
        continue;
      }
      if (!y.length) {
        const next = await right.next();
        if (next.done) return false;
        y = next.value;
        continue;
      }
      const n = Math.min(x.length, y.length);
      for (let i = 0; i < n; i++) if (x[i] !== y[i]) return false;
      x = x.subarray(n);
      y = y.subarray(n);
    }
  } finally {
    await left.return?.();
    await right.return?.();
  }
}
