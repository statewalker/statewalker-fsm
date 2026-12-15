// A DAP client for the tests: it speaks the wire format (Content-Length framing) to an adapter
// over a pair of streams, as an IDE does over the adapter's stdin and stdout.
import { PassThrough } from "node:stream";
import { type DapConnector, serveDap } from "../src/index.ts";
import { encodeMessage, readMessages } from "../src/protocol.ts";

type Message = { seq: number; type: string; [key: string]: unknown };
export type DapEvent = { event: string; body?: Record<string, unknown> };
export type DapResponse = {
  success: boolean;
  command: string;
  message?: string;
  body?: Record<string, unknown>;
};

export type DapClient = {
  /** Sends a request; resolves its response (failed ones too). */
  send(command: string, args?: Record<string, unknown>): Promise<DapResponse>;
  /** Sends a request; resolves its body, throws on a failed response. */
  request<T = Record<string, unknown>>(command: string, args?: Record<string, unknown>): Promise<T>;
  /** Resolves the first event named `event` (after `since`) that `match` accepts. */
  event(event: string, match?: (e: DapEvent) => boolean, since?: number): Promise<DapEvent>;
  /** Every event received so far. */
  events: DapEvent[];
  close(): void;
};

/** Connects a client to an adapter served with `connector`. */
export function dapClient(connector: DapConnector): DapClient {
  const toAdapter = new PassThrough();
  const fromAdapter = new PassThrough();
  const served = serveDap(toAdapter, fromAdapter, connector);
  let seq = 1;
  const pending = new Map<number, (r: DapResponse) => void>();
  const events: DapEvent[] = [];
  const waiters = new Set<() => void>();
  readMessages(fromAdapter, (raw) => {
    const message = raw as Message;
    if (message.type === "response") {
      pending.get(message.request_seq as number)?.(message as unknown as DapResponse);
      pending.delete(message.request_seq as number);
    } else if (message.type === "event") {
      events.push({ event: message.event as string, body: message.body as DapEvent["body"] });
      for (const wake of [...waiters]) wake();
    }
  });
  const send = (command: string, args?: Record<string, unknown>) =>
    new Promise<DapResponse>((resolve) => {
      const id = seq++;
      pending.set(id, resolve);
      toAdapter.write(
        encodeMessage({
          seq: id,
          type: "request",
          command,
          ...(args ? { arguments: args } : {}),
        }),
      );
    });
  return {
    events,
    send,
    async request<T>(command: string, args?: Record<string, unknown>) {
      const response = await send(command, args);
      if (!response.success) throw new Error(`${command}: ${response.message}`);
      return (response.body ?? {}) as T;
    },
    event(event, match = () => true, since = 0) {
      return new Promise<DapEvent>((resolve, reject) => {
        const timer = setTimeout(() => {
          waiters.delete(check);
          reject(
            new Error(`no ${event} event; got ${events.map((e) => e.event).join(", ") || "none"}`),
          );
        }, 10_000);
        const check = () => {
          const found = events.slice(since).find((e) => e.event === event && match(e));
          if (!found) return;
          clearTimeout(timer);
          waiters.delete(check);
          resolve(found);
        };
        waiters.add(check);
        check();
      });
    },
    close() {
      served.close();
      toAdapter.end();
    },
  };
}
