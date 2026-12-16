// Answerer agents: an agent that answers input requests in someone's place. It is a client of the
// run's state views like any person's: it reads each open request through the A2UI profile, runs
// its adapter with the request's answer schema as the outputs, and writes the answer to the
// request's `/answer`. The engine records the answer with the answerer's own actor
// (`answeredBy`), after the same access and addressee checks as anyone's.

import { ClientStub } from "@statewalker/webrun-views";
import type { Actor, InputRequest, RunFiles } from "../core/index.ts";
import { blockData, parseSurfaceId, REQUEST_PATHS, type StateViews } from "../hitl/index.ts";
import { consume } from "./agents.ts";
import type { AgentAdapter, AgentCall, AgentOptions } from "./port.ts";

export type AnswererOptions = {
  views: StateViews;
  run: string;
  /** The answerer's own actor, as the host identifies it (kind `agent`). */
  actor: Actor;
  adapter: AgentAdapter;
  /** The adapter's name, for its logs; and the agent options of its calls. */
  agent?: AgentOptions;
  /** Which requests it takes (all it may answer when absent). */
  accept?(request: InputRequest): boolean;
  /** Called when a call fails or its answer is refused: the request stays open for others. */
  onError?(error: unknown, request: InputRequest): void;
};

/** No files: an answerer works on the request alone. */
const noFiles: RunFiles = {
  async *read() {},
  async write() {
    throw new Error("an answerer has no files");
  },
  async *list() {},
  exists: async () => false,
  remove: async () => false,
};

/** The prompt of an answerer's call: the request as a person would see it. */
export function answerPrompt(request: InputRequest): string {
  const lines = [
    "# An input request",
    "",
    "Answer it in the place of the person it is addressed to: give the answer as your result's outputs.",
    "",
    "## Request",
    "",
    request.message,
    "",
  ];
  for (const block of blockData(request.display ?? [])) lines.push(block.text, "");
  if (request.options?.length) {
    lines.push("## Options", "");
    for (const o of request.options) lines.push(`- ${JSON.stringify(o)}`);
    lines.push("");
  }
  if (request.default) lines.push(`Default: ${JSON.stringify(request.default)}`, "");
  return lines.join("\n");
}

/**
 * Connects an answerer agent to a run's views; it answers the open requests it may answer, one call
 * each. Returns the function that disconnects it.
 */
export async function answerer(options: AnswererOptions): Promise<() => void> {
  const { port1, port2 } = new MessageChannel();
  const client = new ClientStub(`${options.actor.id}-answerer`);
  const controller = new AbortController();
  const taken = new Set<string>();

  const consider = (surfaceId: string) => {
    if (taken.has(surfaceId) || controller.signal.aborted) return;
    const model = client.serverModel(surfaceId) as { request?: InputRequest } | undefined;
    const request = model?.request;
    if (request?.status !== "open") return;
    if (!client.policy(surfaceId, REQUEST_PATHS.answer)) return; // Not addressed to it.
    if (options.accept && !options.accept(request)) return;
    taken.add(surfaceId);
    void answer(surfaceId, request);
  };

  const answer = async (surfaceId: string, request: InputRequest) => {
    const { instance, state, visit } = parseSurfaceId(surfaceId) ?? {
      instance: "",
      state: "",
      visit: Number.NaN,
    };
    const call: AgentCall = {
      prompt: answerPrompt(request),
      outputs: request.schema,
      files: noFiles,
      tools: [],
      ownTools: [],
      inputs: {},
      agent: { ...options.agent },
      source: {
        run: options.run,
        instance,
        process: "",
        hash: "",
        state,
        visit,
        call: 1,
      },
    };
    try {
      const result = await consume(
        options.adapter.run(call, { signal: controller.signal }),
        controller.signal,
        () => {},
      );
      if (!result) throw new Error("the agent returned no result");
      const outcome = await client.write(surfaceId, REQUEST_PATHS.answer, {
        action: "accept",
        value: result.outputs,
      });
      if (!outcome.accepted) throw new Error(`the answer was refused: ${JSON.stringify(outcome)}`);
    } catch (error) {
      if (!controller.signal.aborted) options.onError?.(error, request);
    }
  };

  const off = client.onChange((surfaceId, change) => {
    if (change === "created" || change === "data") consider(surfaceId);
  });
  const stop = await options.views.connect(options.run, options.actor, port1);
  client.connect(port2);
  for (const id of client.surfaceIds()) consider(id);
  return () => {
    controller.abort();
    off();
    stop();
    client.close();
    port1.close();
    port2.close();
  };
}
