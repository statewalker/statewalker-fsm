// The agent layer: every state that has a prompt (prompts/<State>.md) gets a handler that builds
// the stage prompt from the state's declared inputs and outputs plus that file, calls the agent
// CLI in the workspace, records prompt and reply, and sets ctx.result. Variables the agent
// returns are kept only when the state declares them as outputs.

import type { ProcessContext, StateHandler } from "../../contract/context.ts";
import type { Layer, ProcessDefinition } from "../types.ts";
import { type AgentCli, ClaudeCli } from "./cli.ts";
import { buildStagePrompt } from "./prompt.ts";

export const DEFAULT_SYSTEM_PROMPT =
  "You are one stage worker of a process driven by a state machine. Work only inside the current " +
  "directory, write only the output files the stage declares, and never invent facts. End with " +
  "the JSON reply the prompt asks for.";

export type AgentLayerOptions = {
  cli: AgentCli;
  /** Build a CLI for a state that sets `agent: {model, allowedTools}` in the chart. */
  cliFor?: (options: { model?: string; allowedTools?: string[] }) => AgentCli;
};

export function agentLayer(process: ProcessDefinition, options: AgentLayerOptions): Layer {
  const system = process.prompts._system ?? DEFAULT_SYSTEM_PROMPT;
  const handlers: Record<string, StateHandler> = {};
  for (const [key, instructions] of Object.entries(process.prompts)) {
    if (key.startsWith("_")) continue;
    handlers[key] = async (ctx: ProcessContext) => {
      const agentOptions = ctx.state.config.agent as
        | { model?: string; allowedTools?: string[] }
        | undefined;
      const cli = agentOptions
        ? (options.cliFor ?? ((o) => new ClaudeCli(o)))(agentOptions)
        : options.cli;
      const prompt = buildStagePrompt(ctx, instructions);
      ctx.record("prompt.md", prompt);
      const reply = await cli.invoke({
        prompt,
        cwd: ctx.files.root,
        systemPrompt: system,
        promptFile: `${ctx.files.root}/.process/prompt.tmp.md`,
      });
      ctx.record("output.txt", reply.text);
      if (reply.raw) ctx.record("raw.json", reply.raw);
      const declared = new Set((ctx.state.outputs?.variables ?? []).map((v) => v.name));
      const returned = reply.data?.variables;
      if (returned && typeof returned === "object")
        for (const [name, value] of Object.entries(returned as Record<string, unknown>)) {
          if (declared.has(name)) ctx.vars[name] = value;
          else ctx.log(`ignored undeclared variable "${name}" returned by the agent`);
        }
      ctx.result = {
        ok: reply.ok,
        data: reply.data,
        output: reply.text,
        error: reply.error,
        costUnits: reply.costUnits,
      };
    };
  }
  return { name: `agent(${options.cli.name})`, handlers };
}
