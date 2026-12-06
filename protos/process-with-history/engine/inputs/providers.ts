// Input providers: who answers a request for data a person would normally give. They know the
// generic kinds — "questions", "approval", "files" — never a process.

import { createInterface } from "node:readline/promises";
import type { InputRequest, InputResponse } from "../../contract/context.ts";
import type { AgentCli } from "../agents/cli.ts";
import type { InputProvider } from "../types.ts";

type Req = InputRequest & { state: string; workspaceRoot?: string };
type Question = { id: string; question: string; options?: string[] };

export type ScriptedAnswer = InputResponse | ((request: Req) => InputResponse | undefined);

/** Answers from a table keyed by `state:kind`, `state` or `kind`; a list steps through answers. */
export class ScriptedInputProvider implements InputProvider {
  readonly name: string;
  private readonly answers: Record<string, ScriptedAnswer | ScriptedAnswer[]>;
  private readonly calls = new Map<string, number>();
  constructor(answers: Record<string, ScriptedAnswer | ScriptedAnswer[]>, name = "scripted") {
    this.answers = answers;
    this.name = name;
  }
  private keyOf(r: Req): string | undefined {
    return [`${r.state}:${r.kind}`, r.state, r.kind].find((k) => this.answers[k] !== undefined);
  }
  accepts(request: Req): boolean {
    return this.keyOf(request) !== undefined;
  }
  async provide(request: Req): Promise<InputResponse | undefined> {
    const key = this.keyOf(request) as string;
    let a = this.answers[key];
    if (Array.isArray(a)) {
      const i = this.calls.get(key) ?? 0;
      this.calls.set(key, i + 1);
      a = a[Math.min(i, a.length - 1)];
    }
    const response = typeof a === "function" ? a(request) : a;
    return response ? { respondent: this.name, ...response } : undefined;
  }
}

/** Unattended defaults: the first option of each question (or "yes"), approve, no files. */
export const UNATTENDED: Record<string, ScriptedAnswer> = {
  questions: (r) => ({
    answers: Object.fromEntries(
      ((r.payload.questions as Question[]) ?? []).map((q) => [q.id, q.options?.[0] ?? "yes"]),
    ),
  }),
  approval: { decision: "approve" },
  files: () => undefined,
};

/** A person at the terminal. */
export class TerminalInputProvider implements InputProvider {
  readonly name = "terminal";
  accepts(request: Req): boolean {
    return ["questions", "approval", "files"].includes(request.kind);
  }
  async provide(request: Req): Promise<InputResponse | undefined> {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      console.log(`\n━━ Input needed: ${request.state} ━━\n${request.prompt}`);
      if (request.files?.length) console.log(`Files: ${request.files.join(", ")}`);
      if (request.kind === "files") {
        const dir = (
          await rl.question("Directory to copy the files from (empty to give up): ")
        ).trim();
        return dir ? { respondent: "terminal", copyFrom: dir } : undefined;
      }
      if (request.kind === "questions") {
        const answers: Record<string, string> = {};
        for (const q of (request.payload.questions as Question[]) ?? []) {
          const hint = q.options?.length ? ` [${q.options.join(" / ")}]` : "";
          answers[q.id] = (await rl.question(`${q.question}${hint} `)).trim();
        }
        return { respondent: "terminal", answers };
      }
      if (typeof request.payload.summary === "string") console.log(request.payload.summary);
      const d = (await rl.question("\n[a]pprove / [r]evise: ")).trim().toLowerCase();
      if (d.startsWith("r"))
        return {
          respondent: "terminal",
          decision: "revise",
          feedback: (await rl.question("Feedback: ")).trim(),
        };
      return { respondent: "terminal", decision: "approve" };
    } finally {
      rl.close();
    }
  }
}

const REPLY: Record<string, string> = {
  questions: '{"answers": {"<question id>": "<answer>", …}, "rationale": "<one sentence>"}',
  approval: '{"decision": "approve" | "revise", "feedback": "<what to change, when revising>"}',
  files: '{"files": {"<name>": "<content>"}}',
};

/** Another agent answers in a person's place: one CLI call per request. */
export class AgentInputProvider implements InputProvider {
  readonly name: string;
  private readonly cli: AgentCli;
  private readonly kinds: string[];
  constructor(cli: AgentCli, kinds = ["questions", "approval"]) {
    this.cli = cli;
    this.kinds = kinds;
    this.name = `agent-input(${cli.name})`;
  }
  accepts(request: Req): boolean {
    return this.kinds.includes(request.kind);
  }
  async provide(request: Req): Promise<InputResponse | undefined> {
    const prompt = [
      `# Input requested by stage ${request.state}`,
      "",
      request.role ??
        "You stand in for the person who would answer this. Judge from the files only.",
      "",
      `Request: ${request.prompt}`,
      "",
      request.files?.length
        ? `Read first (relative to the current directory): ${request.files.join(", ")}`
        : "",
      "",
      "Details:",
      "```json",
      JSON.stringify(request.payload, null, 2),
      "```",
      "",
      "Do not modify any file. Reply with ONE JSON object and nothing else:",
      REPLY[request.kind] ?? "{}",
    ].join("\n");
    const reply = await this.cli.invoke({ prompt, cwd: request.workspaceRoot ?? process.cwd() });
    if (!reply.ok || !reply.data) return undefined;
    return { respondent: this.name, ...reply.data };
  }
}
