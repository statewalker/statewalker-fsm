// File content in extents (statewalker-fsm#227): content moves through a run store in pieces of
// at most FILE_EXTENT bytes, so a large file is never held whole, or copied whole, while it is
// written or read. Only the text a handler gives or gets is whole (StateFiles takes and gives
// strings).

/** The most bytes content moves in at once: 256 KiB (the SQL store's extent). */
export const FILE_EXTENT = 256 * 1024;

const encoder = new TextEncoder();

/** Whether `code` is the first half of a UTF-16 surrogate pair. */
const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;

/** Whether `code` is the second half of a UTF-16 surrogate pair. */
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;

/**
 * `text` in pieces of whole characters (a surrogate pair is never cut), each at most `units`
 * UTF-16 code units long (at least 2).
 */
export function* textPieces(text: string, units = FILE_EXTENT): Generator<string> {
  for (let at = 0; at < text.length; ) {
    let end = Math.min(text.length, at + units);
    if (end < text.length && isHighSurrogate(text.charCodeAt(end - 1))) end--;
    yield text.slice(at, end);
    at = end;
  }
}

/** The UTF-8 bytes of `text`, in pieces of at most `extent` bytes (at least 4). */
export function* utf8Extents(text: string, extent = FILE_EXTENT): Generator<Uint8Array> {
  let at = 0;
  while (at < text.length) {
    const piece = new Uint8Array(Math.min(extent, (text.length - at) * 3));
    const { read, written } = encoder.encodeInto(text.slice(at, at + piece.length), piece);
    at += read;
    yield written === piece.length ? piece : piece.slice(0, written);
  }
}

/** The UTF-8 byte length of `text`, counted without encoding it. */
export function utf8Length(text: string): number {
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (isHighSurrogate(code) && isLowSurrogate(text.charCodeAt(i + 1))) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

// Text decoding has this one definition (statewalker-fsm#273): every read decodes with a
// TextDecoder of its own, made for that read. A decoder shared by two reads in flight completes a
// character cut between two chunks of one with the bytes of the other. No other module makes a
// TextDecoder (test/core/no-shared-decoder.test.ts).

/** The text of whole UTF-8 `bytes`: no character is held over from or to another call. */
export const utf8Decode = (bytes?: Uint8Array): string => new TextDecoder().decode(bytes);

/** The whole text of a UTF-8 stream (one read), decoded with a decoder of its own. */
export async function utf8Text(
  content: AsyncIterable<Uint8Array> | Iterable<Uint8Array>,
): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  for await (const bytes of content) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

/**
 * The lines of a UTF-8 stream, without their newlines; a last line with no newline (torn: its
 * writer has not finished it) is left out. Only the line being read is held.
 */
export async function* utf8Lines(content: AsyncIterable<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let pending: string[] = [];
  for await (const bytes of content) {
    const text = decoder.decode(bytes, { stream: true });
    let from = 0;
    for (let nl = text.indexOf("\n"); nl >= 0; nl = text.indexOf("\n", from)) {
      pending.push(text.slice(from, nl));
      const line = pending.length === 1 ? pending[0] : pending.join("");
      pending = [];
      from = nl + 1;
      yield line;
    }
    if (from < text.length) pending.push(text.slice(from));
  }
}
