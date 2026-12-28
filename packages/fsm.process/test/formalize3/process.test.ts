// The Formalize3 process end to end with a scripted writer: the library is compiled for
// real; the checks and the real-agent trial are stub commands (check.sh itself takes half a minute).
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { formalize } from "../../docs/from-description-to-run/formalize3/formalize.ts";
import { type AgentCall, scriptedAdapter } from "../../src/agents/index.ts";

const F3 = join(import.meta.dirname, "../../docs/from-description-to-run/formalize3");
const talk = () => JSON.parse(readFileSync(join(F3, "examples/talk/model.json"), "utf8"));
/** The smallest process with an agent, for the tests that compile it several times. */
const small = () => ({
  title: "Notes",
  roles: [
    { id: "asker", kind: "person", description: "Asks.", starts: true, src: "someone asks" },
    {
      id: "writer",
      kind: "agent",
      description: "Writes.",
      tier: "small",
      effort: "low",
      src: "a writer",
    },
  ],
  processes: [
    {
      name: "Notes",
      description: "Write a note.",
      outcome: "note.md holds the note.",
      goal: "The asker can read it.",
      acceptance: [{ says: "The note is there.", by: "Draft", src: "a note" }],
      cells: [{ name: "note.md", kind: "file", headings: ["Note"], description: "The note." }],
      steps: [
        {
          id: "Draft",
          kind: "agent",
          role: "writer",
          description: "Write the note.",
          outcome: "note.md holds the note.",
          goal: "The asker can read it.",
          acceptance: [{ says: "The note is there.", by: "Draft.written" }],
          src: "writes a note",
          brief: "Write a short note.",
          writes: ["note.md"],
          outcomes: [
            { event: "written", description: "The note is written.", requires: ["note.md"] },
          ],
          next: { written: "done" },
        },
      ],
      ends: [{ event: "done", description: "The note is there.", src: "a note", success: true }],
    },
  ],
});
const source = join(F3, "examples/talk/source.md");

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "formalize3-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

type Said = { state: string; findings?: string; answers?: unknown };

/** A writer that gives `models[n]` on its n-th call (the last one from then on). */
const writer = (models: unknown[], said: Said[]) =>
  scriptedAdapter({ standIns: plays(models, said) });
function plays(models: unknown[], said: Said[]) {
  const read = async (call: AgentCall, path: string) => {
    let text = "";
    for await (const b of call.files.read(path)) text += new TextDecoder().decode(b);
    return text;
  };
  const play = async (call: AgentCall) => {
    const { state } = call.source;
    said.push({
      state,
      ...(state === "Fix" ? { findings: await read(call, "/findings.txt") } : {}),
      ...(state === "Answer" ? { answers: call.inputs.answers } : {}),
    });
    expect(call.agent.session).toBe("writer");
    const m = models[Math.min(said.length, models.length) - 1];
    const text = typeof m === "string" ? m : JSON.stringify(m);
    await call.files.write("/model.json", [new TextEncoder().encode(text)]);
    return { outputs: { event: "modelled" } };
  };
  return { Model: play, Answer: play, Fix: play };
}

/** A command that writes `<target>/<log>`: `lines[n]` on its n-th call, the last one from then on. */
function stub(name: string, lines: string[], log?: string) {
  const file = join(dir, `${name}.sh`);
  const pick = lines.map((l, i) => `[ $n -ge ${i} ] && text='${l}'`).join("\n");
  writeFileSync(
    file,
    `n=$(cat "$0.n" 2>/dev/null || echo 0); echo $((n+1)) > "$0.n"\n${pick}\n${log ? `mkdir -p "$2/logs/check"; echo "$text" > "$2/logs/${log}"` : 'echo "$text"'}\n`,
  );
  return file;
}
const checked = (...lines: string[]) => stub("check", lines, "check/summary.txt");

describe("Formalize3", () => {
  it("asks, takes the answers in the writer's conversation, and proves the library", async () => {
    const said: Said[] = [];
    const asked = talk();
    asked.questions = [{ id: "q1", question: "Who decides?", options: ["a", "b"], default: "a" }];
    const target = join(dir, "t");
    const commands = { check: checked("PASS       accepted (accepted)") };
    const opts = {
      source,
      target,
      trial: false,
      review: false,
      writer: writer([asked, talk()], said),
      commands,
    };
    const first = await formalize(opts);
    expect(first.end).toBe("waiting");
    expect(first.questions?.map((q) => q.id)).toContain("q1");
    // another process goes on with the run its home holds
    const out = await formalize({ ...opts, answer: async () => "q1: b" });
    expect(out).toEqual({ run: first.run, end: "formalized" });
    expect(said.map((s) => s.state)).toEqual(["Model", "Answer"]);
    expect(said[1].answers).toBe("q1: b");
    expect(existsSync(join(target, "RESULT.md"))).toBe(true);
  });

  it("sends findings to the writer, tries real agents, and sends what went wrong back once", async () => {
    const said: Said[] = [];
    const out = await formalize({
      source,
      target: join(dir, "t"),
      review: false,
      writer: writer([small()], said),
      commands: {
        check: checked("FAIL       accepted (ended rejected)", "PASS       accepted (accepted)"),
        trial: stub("trial", ["FAIL       real-accepted (ended rejected, expected accepted)"]),
      },
    });
    expect(out.end).toBe("unverified");
    expect(said.map((s) => s.state)).toEqual(["Model", "Fix", "Fix"]);
    expect(said[1].findings).toMatch(/^\[path:accepted\] ended rejected/);
    expect(said[2].findings).toMatch(/^\[trial:real-/);
  });

  it("has the contracts reviewed against the source and each process against its contract, each apart, and again after the fix", async () => {
    const said: Said[] = [];
    const seen: Record<string, Record<string, string>[]> = {};
    const finding = {
      severity: "critical",
      simple: false,
      where: "Talk/Chair",
      text: "x",
      fix: "y",
    };
    const reviewer = (kind: string, quote: string) => async (call: AgentCall) => {
      expect(call.agent.session).toBeUndefined();
      const files: Record<string, string> = {};
      for await (const e of call.files.list("/", { recursive: true })) {
        let text = "";
        for await (const b of call.files.read(e.path)) text += new TextDecoder().decode(b);
        files[e.path] = text;
      }
      seen[kind] = [...(seen[kind] ?? []), files];
      const findings = [
        { ...finding, source: quote },
        { ...finding, source: "The chair sings the proposal" },
        { ...finding, severity: "high", source: "" },
      ];
      return { outputs: { findings: files["/changes.md"] ? [] : findings } };
    };
    const target = join(dir, "t");
    const model = talk();
    const out = await formalize({
      source,
      target,
      trial: false,
      writer: scriptedAdapter({
        standIns: {
          ...plays([model], said),
          JudgeContracts: reviewer("contracts", "The chair reads the proposal"),
          JudgeProcess: reviewer(
            "process",
            String((model.processes as { goal: string }[])[0]?.goal),
          ),
        },
      }),
      commands: { check: checked("PASS       accepted (accepted)") },
    });
    expect(out.end).toBe("formalized");
    expect(said.map((s) => s.state)).toEqual(["Model", "Fix"]);
    const [byContracts, byProcess] = String(said[1]?.findings).trim().split("\n").sort().reverse();
    expect(byContracts).toBe(
      '[review:1.contracts.1] critical, Talk/Chair: x The source: "The chair reads the proposal". Suggested: y',
    );
    expect(byProcess).toMatch(/^\[review:1\.\w+\.1\] critical, Talk\/Chair: x The contract: /);
    // the first sees no process, the second no source
    expect(Object.keys(seen.contracts[0]).sort()).toEqual([
      "/answers.md",
      "/contracts.json",
      "/source.md",
    ]);
    expect(seen.contracts[0]["/contracts.json"]).not.toContain("transitions");
    const talks = seen.process.filter((f) => f["/contract.json"].includes('"process": "Talk"'));
    expect(talks).toHaveLength(2);
    expect(Object.keys(talks[0]).sort()).toEqual([
      "/contract.json",
      "/process.fsm.json",
      "/prompts.md",
      "/started-processes.json",
    ]);
    expect(talks[0]["/started-processes.json"]).not.toContain("transitions");
    expect(talks[1]["/changes.md"]).toContain(".1] critical, Talk/Chair: x");
    const result = readFileSync(join(target, "RESULT.md"), "utf8");
    expect(result).toContain("| 1 | contracts | 1 | 1 | 1 |");
  });

  it("sends a model that does not compile back at most twice, then ends unverified", async () => {
    const said: Said[] = [];
    const bad = talk();
    bad.processes[0].steps[0].next = { nowhere: "Missing" };
    const out = await formalize({
      source,
      target: join(dir, "t"),
      trial: false,
      writer: writer([bad], said),
    });
    expect(out.end).toBe("unverified");
    expect(said.map((s) => s.state)).toEqual(["Model", "Fix", "Fix"]);
    expect(said[1].findings).toMatch(/^\[model\] .*Missing/m);
  });

  it("ends unreadable without a source", async () => {
    cpSync("/dev/null", join(dir, "empty.md"));
    const out = await formalize({
      source: join(dir, "empty.md"),
      target: join(dir, "t"),
      writer: writer([{}], []),
    });
    expect(out.end).toBe("unreadable");
  });
});
