// What every view does on the bus: observe each request-kind call (without claiming it), learn
// the calls opened before it attached from the hub, and hear when a call closes.
import type { Commands } from "@statewalker/shared-commands";
import { VIEW_PRIORITY } from "./hub.ts";
import {
  type AnswerInput,
  AnswerRequest,
  type Closed,
  ListOpen,
  RequestClosed,
  type RequestEnvelope,
  RequestKinds,
} from "./requests.ts";

export interface RequestObserver {
  opened(env: RequestEnvelope): void;
  closed(closed: Closed): void;
}

export async function observeRequests(commands: Commands, observer: RequestObserver) {
  const seen = new Set<string>();
  const open = (env: RequestEnvelope) => {
    if (seen.has(env.id)) return;
    seen.add(env.id);
    observer.opened(env);
  };
  const disposers = RequestKinds.list().map((decl) =>
    commands.listen(
      decl as never,
      (cmd: { payload: RequestEnvelope }) => {
        open(cmd.payload);
      },
      { priority: VIEW_PRIORITY },
    ),
  );
  disposers.push(
    commands.listen(RequestClosed, (cmd) => {
      observer.closed(cmd.payload);
    }),
  );
  for (const env of await commands.call(ListOpen, {}).promise) open(env);
  return {
    answer: (input: AnswerInput) => commands.call(AnswerRequest, input).promise,
    dispose: () => {
      for (const d of disposers) d();
    },
  };
}
