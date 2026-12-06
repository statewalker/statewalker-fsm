// Agent CLIs: one call = one process. The Claude CLI preset, and a generic command template for
// any other agent CLI (codex, gemini, a local script …).

import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseAgentReply } from "./prompt.ts";

export type AgentCall = { prompt: string; cwd: string; systemPrompt?: string; promptFile?: string };
export type AgentReply = {
  ok: boolean;
  text: string;
  data?: Record<string, unknown>;
  costUnits?: number;
  error?: string;
  raw?: string;
};

export interface AgentCli {
  readonly name: string;
  invoke(call: AgentCall): Promise<AgentReply>;
}

export type ClaudeCliOptions = {
  command?: string;
  model?: string;
  allowedTools?: string[];
  maxTurns?: number;
  timeoutMs?: number;
  extraArgs?: string[];
};

/** `claude -p` with JSON output; the prompt goes through stdin, the workspace is the cwd. */
export class ClaudeCli implements AgentCli {
  readonly name: string;
  private readonly options: ClaudeCliOptions;
  constructor(options: ClaudeCliOptions = {}) {
    this.options = options;
    this.name = `claude${options.model ? `:${options.model}` : ""}`;
  }
  async invoke(call: AgentCall): Promise<AgentReply> {
    const o = this.options;
    const args = [
      "-p",
      "--output-format",
      "json",
      "--permission-mode",
      "acceptEdits",
      "--allowedTools",
      (o.allowedTools ?? ["Read", "Write", "Edit", "Glob", "Grep"]).join(","),
      ...(o.model ? ["--model", o.model] : []),
      ...(o.maxTurns ? ["--max-turns", String(o.maxTurns)] : []),
      ...(call.systemPrompt ? ["--append-system-prompt", call.systemPrompt] : []),
      ...(o.extraArgs ?? []),
    ];
    const run = await runProcess(
      o.command ?? "claude",
      args,
      call.cwd,
      call.prompt,
      o.timeoutMs ?? 15 * 60_000,
    );
    if (run.code !== 0 && !run.stdout.trim())
      return {
        ok: false,
        text: "",
        error: `exit ${run.code}: ${run.stderr.slice(-2000)}`,
        raw: run.stdout,
      };
    let envelope: {
      result?: string;
      is_error?: boolean;
      total_cost_units?: number;
      subtype?: string;
    };
    try {
      envelope = JSON.parse(run.stdout);
    } catch {
      return {
        ok: false,
        text: run.stdout,
        error: `unparseable CLI output (exit ${run.code})`,
        raw: run.stdout,
      };
    }
    const text = envelope.result ?? "";
    return {
      ok: run.code === 0 && !envelope.is_error,
      text,
      data: parseAgentReply(text),
      costUnits: envelope.total_cost_units,
      error: envelope.is_error ? `agent error (${envelope.subtype ?? "unknown"})` : undefined,
      raw: run.stdout,
    };
  }
}

/**
 * Any CLI given as a command line: `{promptFile}` is replaced by the path of a file holding the
 * prompt; without it the prompt goes through stdin. The reply is the process's stdout.
 * Example: `codex exec --full-auto -` or `my-agent --task {promptFile}`.
 */
export class CommandCli implements AgentCli {
  readonly name: string;
  private readonly commandLine: string;
  private readonly timeoutMs: number;
  constructor(commandLine: string, timeoutMs = 15 * 60_000) {
    this.timeoutMs = timeoutMs;
    this.commandLine = commandLine;
    this.name = `cmd:${commandLine.split(/\s+/)[0]}`;
  }
  async invoke(call: AgentCall): Promise<AgentReply> {
    const promptFile = call.promptFile ?? join(call.cwd, ".process", "prompt.tmp.md");
    const usesFile = this.commandLine.includes("{promptFile}");
    if (usesFile)
      writeFileSync(
        promptFile,
        call.systemPrompt ? `${call.systemPrompt}\n\n${call.prompt}` : call.prompt,
      );
    const parts =
      this.commandLine
        .replaceAll("{promptFile}", promptFile)
        .match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
    const [cmd, ...args] = parts.map((p) => p.replace(/^["']|["']$/g, ""));
    const run = await runProcess(cmd, args, call.cwd, usesFile ? "" : call.prompt, this.timeoutMs);
    return {
      ok: run.code === 0,
      text: run.stdout,
      data: parseAgentReply(run.stdout),
      error: run.code === 0 ? undefined : `exit ${run.code}: ${run.stderr.slice(-2000)}`,
      raw: run.stdout,
    };
  }
}

type RunOutput = { code: number; stdout: string; stderr: string };

export function runProcess(
  cmd: string,
  args: string[],
  cwd: string,
  stdin: string,
  timeoutMs: number,
): Promise<RunOutput> {
  return new Promise((resolvePromise) => {
    const child = spawn(cmd, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      stderr += `\n[timeout after ${timeoutMs} ms]`;
      child.kill("SIGTERM");
    }, timeoutMs);
    child.stdout.on("data", (d) => {
      stdout += d;
    });
    child.stderr.on("data", (d) => {
      stderr += d;
    });
    child.on("error", (error) => {
      clearTimeout(timer);
      resolvePromise({ code: -1, stdout, stderr: `${stderr}\n${error.message}` });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolvePromise({ code: code ?? -1, stdout, stderr });
    });
    child.stdin.end(stdin);
  });
}
