// The engine tools a call's tool set may list: `ask` publishes an input request on the agent state
// and waits for its answer; `read_data` reads the instance's variables, its files and the run's
// shared data. History queries and run-level operations are not tools: they are the engine API's.
import {
  type AgentVisit,
  type AnswerSchema,
  answerSchemaProblems,
  askResult,
  type InputRequest,
  type PendingAsk,
  type RunFiles,
} from "../core/index.ts";
import type { AgentTool } from "./port.ts";

export const ENGINE_TOOLS = ["ask", "read_data"] as const;
export type EngineToolName = (typeof ENGINE_TOOLS)[number];

/** The answer schema of an `ask` without one: one line of text. */
const TEXT_ANSWER: AnswerSchema = {
  type: "object",
  properties: { answer: { type: "string", title: "Answer" } },
  required: ["answer"],
};

/** The engine tools for one visit; `ask` numbers its requests `agent-ask-<n>` within the visit. */
export function engineTools(
  visit: AgentVisit,
  files: RunFiles,
  options: {
    /** Asks made in earlier turns: this turn numbers its own after them. */
    asked?: number;
    /** Ends the call's turn on an ask whose form is open (it throws). */
    suspend?: (pending: PendingAsk) => never;
  } = {},
): Record<EngineToolName, AgentTool> {
  let asked = options.asked ?? 0;
  return {
    ask: {
      name: "ask",
      description:
        "Ask a person: publishes an input request on this state and waits for the answer. " +
        "Give a message and, to get structured values, an object schema of the answer.",
      inputSchema: {
        type: "object",
        properties: {
          message: { type: "string", description: "The question." },
          schema: { type: "object", description: "The answer's object schema (optional)." },
        },
        required: ["message"],
      },
      async run(input) {
        const text = input.message;
        if (typeof text !== "string" || !text.trim()) throw new Error("ask needs a message");
        const schema = (input.schema ?? TEXT_ANSWER) as AnswerSchema;
        const problems = answerSchemaProblems(schema);
        if (problems.length) throw new Error(`the answer schema: ${problems.join("; ")}`);
        const request: InputRequest = {
          id: `agent-ask-${++asked}`,
          kind: "questions",
          message: text,
          schema,
          status: "open",
        };
        if (options.suspend && visit.request) {
          const answer = await visit.request(request);
          if (answer) return askResult(answer);
          return options.suspend({ tool: "ask", id: request.id, input: structuredClone(input) });
        }
        return askResult(await visit.ask(request));
      },
    },
    read_data: {
      name: "read_data",
      description:
        "Read run data: without input, the state, its visit, the instance's variables and the " +
        "list of its files; with `file`, one of its files; with `shared`, a file of the run's " +
        "shared data and its version.",
      inputSchema: {
        type: "object",
        properties: {
          file: { type: "string", description: "A path of the instance's files." },
          shared: { type: "string", description: "A path of the run's shared data." },
        },
      },
      async run(input) {
        const { ctx } = visit;
        if (typeof input.shared === "string") return (await ctx.shared.read(input.shared)) ?? null;
        if (typeof input.file === "string") return (await ctx.files.read(input.file)) ?? null;
        const list: string[] = [];
        if (await files.exists("/")) {
          for await (const entry of files.list("/", { recursive: true })) {
            if (entry.kind === "file") list.push(entry.path.replace(/^\/+/, ""));
          }
        }
        return {
          state: ctx.state.key,
          visit: ctx.visit,
          variables: structuredClone(ctx.variables),
          files: list.sort(),
        };
      },
    },
  };
}
