// Input providers: who answers a human-input stage. A terminal (a person), another agent, or a
// script. A provider says which requests it accepts, so layers can mix them — an agent answers
// format questions while a person approves the package.

import { createInterface } from "node:readline/promises";
import type { AgentCli } from "../agents/cli.ts";
import type { InputProvider, InputRequest, InputResponse } from "../types.ts";

export type ScriptedAnswer = InputResponse | ((request: InputRequest) => InputResponse | undefined);

/** Answers from a table keyed by request kind (or `state:kind`), for tests and unattended runs. */
export class ScriptedInputProvider implements InputProvider {
  readonly name: string;
  private readonly calls = new Map<string, number>();
  private readonly answers: Record<string, ScriptedAnswer | ScriptedAnswer[]>;
  constructor(answers: Record<string, ScriptedAnswer | ScriptedAnswer[]>, name = "scripted") {
    this.answers = answers;
    this.name = name;
  }
  private entry(r: InputRequest) {
    return this.answers[`${r.state}:${r.kind}`] ?? this.answers[r.kind];
  }
  accepts(request: InputRequest): boolean {
    return this.entry(request) !== undefined;
  }
  async provide(request: InputRequest): Promise<InputResponse | undefined> {
    let a = this.entry(request);
    if (Array.isArray(a)) {
      const i = this.calls.get(request.kind) ?? 0;
      this.calls.set(request.kind, i + 1);
      a = a[Math.min(i, a.length - 1)];
    }
    const response = typeof a === "function" ? a(request) : a;
    return response ? { respondent: this.name, ...response } : undefined;
  }
}

/** A person at the terminal. */
export class TerminalInputProvider implements InputProvider {
  readonly name = "terminal";

  private readonly kinds: string[];
  constructor(kinds = ["files", "questions", "review"]) {
    this.kinds = kinds;
  }
  accepts(request: InputRequest): boolean {
    return this.kinds.includes(request.kind);
  }
  async provide(request: InputRequest): Promise<InputResponse | undefined> {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      console.log(`\n━━ Input needed: ${request.state} ━━\n${request.prompt}\n`);
      if (request.kind === "files") {
        const dir = (await rl.question("Directory holding the example reports (*.md), empty to give up: ")).trim();
        return dir ? { respondent: "terminal", copyFrom: dir } : undefined;
      }
      if (request.kind === "questions") {
        const answers: Record<string, string> = {};
        for (const q of (request.payload.questions as { id: string; question: string; options?: string[] }[]) ?? []) {
          const hint = q.options?.length ? ` [${q.options.join("/")}]` : "";
          answers[q.id] = (await rl.question(`${q.question}${hint} `)).trim();
        }
        return { respondent: "terminal", answers };
      }
      if (request.kind === "review") {
        const p = request.payload as { skeleton?: string; judgements?: string[]; gate?: { gatePassed?: boolean; failures?: unknown[] } };
        console.log(p.skeleton ?? "");
        console.log(`Gate: ${p.gate?.gatePassed ? "passed" : `NOT passed (${p.gate?.failures?.length ?? 0} failures)`}`);
        for (const j of p.judgements ?? []) console.log(`  ${j}`);
        const d = (await rl.question("\nApprove the package? [a]pprove / [r]evise: ")).trim().toLowerCase();
        if (d.startsWith("r")) return { respondent: "terminal", decision: "revise", feedback: (await rl.question("Feedback: ")).trim() };
        return { respondent: "terminal", decision: "approve" };
      }
      return undefined;
    } finally {
      rl.close();
    }
  }
}

const AGENT_ROLE: Record<string, string> = {
  questions:
    "You stand in for the house's analyst, who knows its report format. Read the files named below, then answer every question " +
    "from what the examples show; where they cannot settle it, choose the answer that keeps the format closest to the majority of the examples.",
  review:
    "You stand in for the desk reviewing a report template package. Read the files named below. Approve when the skeleton shows every " +
    "section the examples print, in their order, with sensible guidance; otherwise ask for a revision with concrete feedback.",
  files:
    "You stand in for the person who supplies example reports. Write house-format example reports only if you were given their content.",
};

const AGENT_REPLY: Record<string, string> = {
  questions: '{"answers": {"<question id>": "<answer>", …}, "rationale": "<one sentence>"}',
  review: '{"decision": "approve" | "revise", "feedback": "<what to change, when revising>"}',
  files: '{"files": {"<name>.md": "<content>"}}',
};

/** Another agent answers in place of a person: one CLI call per request. */
export class AgentInputProvider implements InputProvider {
  readonly name: string;
  private readonly cli: AgentCli;
  private readonly kinds: string[];
  constructor(cli: AgentCli, kinds = ["questions", "review"]) {
    this.kinds = kinds;
    this.cli = cli;
    this.name = `agent-input(${cli.name})`;
  }
  accepts(request: InputRequest): boolean {
    return this.kinds.includes(request.kind);
  }
  async provide(request: InputRequest): Promise<InputResponse | undefined> {
    const { files, skeleton, ...rest } = request.payload as Record<string, unknown>;
    const prompt = [
      `# Input requested by stage ${request.state}`,
      "",
      AGENT_ROLE[request.kind] ?? "Answer the request.",
      "",
      `Request: ${request.prompt}`,
      "",
      files ? `Files to read (relative to the current directory): ${(files as string[]).join(", ")}` : "",
      skeleton ? `\nSkeleton:\n\n${skeleton}\n` : "",
      "Details:",
      "```json",
      JSON.stringify(rest, null, 2),
      "```",
      "",
      "Do not modify any file. Reply with ONE JSON object and nothing else:",
      AGENT_REPLY[request.kind] ?? "{}",
    ].join("\n");
    const reply = await this.cli.invoke({ prompt, cwd: request.workspaceRoot });
    if (!reply.ok || !reply.data) return undefined;
    return { respondent: this.name, ...reply.data };
  }
}
