// Whether two files hold the same bytes, read side by side a chunk at a time (never held whole):
// an alternative's files against its original's (alternatives.ts), and a run folder's working
// file against the commit that holds it (a run's copy, debug's restart-across.ts).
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
 * Whether `content` holds the bytes of `opened` (a file opened at a commit), read side by side:
 * of an LFS file, against its object as the store streams it. Comparing the bytes, not hashing
 * `content`, is what keeps a run's copy as fast as when it shipped every file
 * (statewalker/statewalker-fsm#489: a pure-JS SHA-256 of the LFS files cost more than the bytes it
 * saved). Both streams are let go at the first difference.
 */
export async function holdsContent(
  opened: OpenedBlob,
  content: AsyncIterable<Uint8Array>,
): Promise<boolean> {
  return sameBytes(opened.content, content);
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
