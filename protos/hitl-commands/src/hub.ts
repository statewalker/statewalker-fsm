// The coordinator approach B needs beside the bus. shared-commands lets exactly one listener
// claim a call and keeps no record of it, so to show one request in several views, tell a late
// view what is open, and refuse a second answer, one listener (this hub) claims every request
// call and keeps the open ones; views observe the calls at a higher priority and answer through
// `AnswerRequest`, whose result tells the sender whether its answer was taken.
import type { Command, Commands } from "@statewalker/shared-commands";
import {
  type Answer,
  type AnswerInput,
  AnswerRequest,
  type AnswerResult,
  ListOpen,
  RequestClosed,
  type RequestEnvelope,
  RequestKinds,
  validateAnswer,
} from "./requests.ts";

/** Views observe at this priority; the hub claims below it (a claim stops lower listeners). */
export const VIEW_PRIORITY = 10;

export class RequestHub {
  private open = new Map<string, Command<RequestEnvelope, Answer>>();
  private disposers: Array<() => void> = [];

  constructor(private commands: Commands) {
    for (const decl of RequestKinds.list()) {
      this.disposers.push(
        commands.listen(decl as never, (cmd: Command<RequestEnvelope, Answer>) => {
          this.track(cmd);
          return true;
        }),
      );
    }
    this.disposers.push(
      commands.listen(ListOpen, async () => [...this.open.values()].map((c) => c.payload)),
      commands.listen(AnswerRequest, async (cmd) => this.answer(cmd.payload)),
    );
  }

  private track(cmd: Command<RequestEnvelope, Answer>) {
    const id = cmd.payload.id;
    this.open.set(id, cmd);
    cmd.signal?.addEventListener("abort", () => this.close(id, "withdrawn"), { once: true });
  }

  private close(id: string, outcome: "answered" | "withdrawn", by?: Answer["by"]) {
    if (!this.open.delete(id)) return;
    this.commands.call(RequestClosed, by ? { id, outcome, by } : { id, outcome });
  }

  private answer({ requestId, content, by }: AnswerInput): AnswerResult {
    const cmd = this.open.get(requestId);
    if (!cmd) return { accepted: false, reason: `request ${requestId} is not open` };
    const env = cmd.payload;
    if (env.addressedTo && !env.addressedTo.some((a) => a.kind === by.kind))
      return { accepted: false, reason: `request ${requestId} is not addressed to a ${by.kind}` };
    const errors = validateAnswer(env, content);
    if (errors.length > 0) return { accepted: false, reason: errors.join("; ") };
    this.close(requestId, "answered", by);
    cmd.resolve({ content, by });
    return { accepted: true };
  }

  dispose() {
    for (const d of this.disposers) d();
  }
}
