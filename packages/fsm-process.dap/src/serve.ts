// A DAP session over a pair of byte streams: an IDE's connection to the adapter (stdin and stdout
// for the stdio adapter). Requests are answered one at a time, in the order they came.
import { type ByteSource, encodeMessage, readMessages } from "./protocol.ts";
import { type DapConnector, type DapRequest, DapSession } from "./session.ts";

/** Where the adapter writes: Node's writable streams. */
export type ByteSink = { write(chunk: Uint8Array): unknown };

export type ServedDap = {
  /** Ends the session as a disconnect would (the client went away). */
  close(): Promise<void>;
};

export function serveDap(
  input: ByteSource & { on(event: "end" | "close", listener: () => void): unknown },
  output: ByteSink,
  connector: DapConnector,
): ServedDap {
  let seq = 1;
  const session = new DapSession(connector, (message) => {
    output.write(encodeMessage({ seq: seq++, ...message }));
  });
  let queue: Promise<void> = Promise.resolve();
  readMessages(input, (message) => {
    const request = message as DapRequest;
    if (request?.type !== "request" || typeof request.command !== "string") return;
    queue = queue.then(() => session.handle(request));
  });
  const close = () => {
    queue = queue.then(() => session.dispose());
    return queue;
  };
  input.on("end", () => void close());
  return { close };
}
