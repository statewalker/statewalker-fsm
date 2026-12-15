// The Debug Adapter Protocol's wire format: each message is a `Content-Length: <bytes>` header,
// an empty line, then that many bytes of UTF-8 JSON. The one owner of the framing.

/** Something that gives chunks of bytes: Node's readable streams. */
export type ByteSource = {
  on(event: "data", listener: (chunk: Uint8Array | string) => void): unknown;
};

const HEADER_END = "\r\n\r\n";
const encoder = new TextEncoder();

/** One message as the bytes the wire carries. */
export function encodeMessage(message: unknown): Uint8Array {
  const body = encoder.encode(JSON.stringify(message));
  const header = encoder.encode(`Content-Length: ${body.byteLength}${HEADER_END}`);
  const out = new Uint8Array(header.byteLength + body.byteLength);
  out.set(header, 0);
  out.set(body, header.byteLength);
  return out;
}

/**
 * Reads the messages of a byte stream, calling `onMessage` with each parsed one. A message whose
 * body is not JSON goes to `onError`, and the stream reads on.
 */
export function readMessages(
  source: ByteSource,
  onMessage: (message: unknown) => void,
  onError: (error: Error) => void = () => {},
): void {
  const decoder = new TextDecoder();
  let buffer = new Uint8Array(0);
  const headerEnd = encoder.encode(HEADER_END);
  const indexOfHeaderEnd = (bytes: Uint8Array) => {
    outer: for (let i = 0; i + headerEnd.length <= bytes.length; i++) {
      for (let j = 0; j < headerEnd.length; j++) if (bytes[i + j] !== headerEnd[j]) continue outer;
      return i;
    }
    return -1;
  };
  source.on("data", (chunk) => {
    const bytes = typeof chunk === "string" ? encoder.encode(chunk) : chunk;
    const joined = new Uint8Array(buffer.byteLength + bytes.byteLength);
    joined.set(buffer, 0);
    joined.set(bytes, buffer.byteLength);
    buffer = joined;
    for (;;) {
      const end = indexOfHeaderEnd(buffer);
      if (end < 0) return;
      const header = decoder.decode(buffer.subarray(0, end));
      const length = /Content-Length:\s*(\d+)/i.exec(header);
      const start = end + headerEnd.length;
      if (!length) {
        // Not a header this protocol knows: drop it and read on.
        buffer = buffer.slice(start);
        onError(new Error(`a DAP header without Content-Length: ${header}`));
        continue;
      }
      const size = Number(length[1]);
      if (buffer.byteLength < start + size) return;
      const body = decoder.decode(buffer.subarray(start, start + size));
      buffer = buffer.slice(start + size);
      let message: unknown;
      try {
        message = JSON.parse(body);
      } catch (error) {
        onError(error as Error);
        continue;
      }
      onMessage(message);
    }
  });
}
