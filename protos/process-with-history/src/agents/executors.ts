// Executors for `agent` stages: one that calls an agent CLI, one that runs scripted TS functions
// in place of an agent (offline runs, tests, fault injection).

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PROMPTS_DIR } from "../config.ts";
import type { Executor, StageContext, StageResult } from "../types.ts";
import type { AgentCli } from "./cli.ts";
import { buildStagePrompt } from "./prompt.ts";

export const STAGE_SYSTEM_PROMPT =
  "You are one stage worker of a process driven by a state machine. Work only inside the current " +
  "directory, write only the output files the stage declares, and never invent facts: the house " +
  "format comes from the example reports alone. End with the JSON reply the prompt asks for.";

export type AgentStageExecutorOptions = { promptsDir?: string; systemPrompt?: string; extraContext?: string };

/** Builds the stage prompt from the state config and calls an agent CLI in the workspace. */
export class AgentStageExecutor implements Executor {
  readonly name: string;
  private readonly cli: AgentCli;
  private readonly options: AgentStageExecutorOptions;
  constructor(cli: AgentCli, options: AgentStageExecutorOptions = {}) {
    this.cli = cli;
    this.options = options;
    this.name = `agent(${cli.name})`;
  }

  async run(ctx: StageContext): Promise<StageResult> {
    const file = ctx.state.config.stage?.prompt;
    const promptPath = file ? join(this.options.promptsDir ?? PROMPTS_DIR, file) : undefined;
    const instructions = promptPath && existsSync(promptPath) ? readFileSync(promptPath, "utf8") : (ctx.state.config.description ?? "");
    const prompt = buildStagePrompt(ctx, this.options.extraContext ? `${instructions}\n\n${this.options.extraContext}` : instructions);
    ctx.workspace.writeText(`${ctx.recordDir}/prompt.md`, prompt);
    const reply = await this.cli.invoke({
      prompt,
      cwd: ctx.workspace.root,
      systemPrompt: this.options.systemPrompt ?? STAGE_SYSTEM_PROMPT,
      promptFile: ctx.workspace.abs(`${ctx.recordDir}/prompt.md`),
    });
    ctx.workspace.writeText(`${ctx.recordDir}/output.txt`, reply.text);
    if (reply.raw) ctx.workspace.writeText(`${ctx.recordDir}/raw.json`, reply.raw);
    return { ok: reply.ok, data: reply.data, output: reply.text, error: reply.error, costUnits: reply.costUnits };
  }
}

export type ScriptedStage = (ctx: StageContext) => Record<string, unknown> | undefined | Promise<Record<string, unknown> | undefined>;

/** Runs a TS function per state key instead of an agent. Missing keys are an error. */
export class ScriptedAgentExecutor implements Executor {
  readonly name = "scripted-agent";
  private readonly stages: Record<string, ScriptedStage>;
  constructor(stages: Record<string, ScriptedStage>) {
    this.stages = stages;
  }
  async run(ctx: StageContext): Promise<StageResult> {
    const fn = this.stages[ctx.state.key];
    if (!fn) return { ok: false, error: `No scripted stage for ${ctx.state.key}` };
    const data = (await fn(ctx)) ?? { status: "done" };
    return { ok: true, data };
  }
}
