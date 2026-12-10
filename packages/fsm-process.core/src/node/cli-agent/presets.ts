// The CLI agent presets: the command, the prompt's input and the stdout parser of Claude Code and
// Codex. A parser turns one stdout line into events; a `final` event carries what the CLI reports
// at its end (structured outputs, a summary, usage totals, or an error).
import type { AgentEvent } from "../../agents/index.ts";
import type { AgentUsage } from "../../core/index.ts";
import type { CommandTemplate } from "./adapter.ts";

export type CliLineEvent =
  | Exclude<AgentEvent, { type: "result" }>
  | {
      type: "final";
      outputs?: Record<string, unknown>;
      summary?: string;
      usage?: AgentUsage;
      error?: string;
    };

export type CliParser = (line: string) => CliLineEvent[];

export type Preset = { cmd: CommandTemplate; stdin: boolean; parse: CliParser };

/** Each non-empty line is text. */
export const textParser: CliParser = (line) => (line.trim() ? [{ type: "text", text: line }] : []);

export const PRESETS: Record<string, Preset> = {};
export type PresetName = "claude" | "codex";
