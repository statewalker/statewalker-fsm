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
      stops: [{ next: "gaveUp" }],
      ends: [
        { event: "done", description: "The note is there.", src: "a note", success: true },
        { event: "gaveUp", description: "No note was made.", src: "(engine) an agent that stops" },
      ],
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
      interview: false,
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

  it("gives the writer of an automation the operations, and writes what starts it", async () => {
    const loan = join(F3, "examples/loan");
    const target = join(dir, "t");
    const seen: string[] = [];
    const model = readFileSync(join(loan, "model.json"), "utf8");
    const out = await formalize({
      source: join(loan, "source.md"),
      operations: join(loan, "operations.json"),
      event: join(loan, "event.json"),
      target,
      trial: false,
      interview: false,
      review: false,
      commands: { check: checked("PASS       lent (lent)") },
      writer: scriptedAdapter({
        standIns: {
          async Model(call: AgentCall) {
            for (const f of [
              "GUIDE.md",
              "CALLS.md",
              "event.json",
              "operations.json",
              "loan/model.json",
            ])
              if (await call.files.exists(`/kit/${f}`)) seen.push(f);
            await call.files.write("/model.json", [new TextEncoder().encode(model)]);
            return { outputs: { event: "modelled" } };
          },
        },
      }),
    });
    expect(seen).toEqual([
      "GUIDE.md",
      "CALLS.md",
      "event.json",
      "operations.json",
      "loan/model.json",
    ]);
    expect(out.end).toBe("formalized");
    const automation = JSON.parse(readFileSync(join(target, "automation.json"), "utf8"));
    expect(automation).toMatchObject({ process: "Loan", startsOn: { event: "loan.asked" } });
  });

  it("sends findings to the writer, tries real agents, and sends what went wrong back once", async () => {
    const said: Said[] = [];
    const out = await formalize({
      source,
      target: join(dir, "t"),
      review: false,
      interview: false,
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

  it("has the library read by three readers who each follow one kind of thread, and those who found something again after the fix", async () => {
    const said: Said[] = [];
    const seen: Record<string, { files: string[]; prompt: string }[]> = {};
    const finding = {
      severity: "critical",
      simple: false,
      where: "Talk/Chair",
      text: "x",
      fix: "y",
    };
    const Judge = async (call: AgentCall) => {
      expect(call.agent.session).toBeUndefined();
      const files: string[] = [];
      for await (const e of call.files.list("/", { recursive: true })) files.push(e.path);
      const kind = /What people say/.test(String(call.inputs.thread)) ? "words" : "other";
      seen[kind] = [...(seen[kind] ?? []), { files: files.sort(), prompt: call.prompt }];
      const findings = [
        { ...finding, source: "The chair reads the proposal" },
        { ...finding, source: "The chair sings the proposal" },
        { ...finding, severity: "high", source: "", text: "z" },
        { ...finding, severity: "medium", source: "" },
      ];
      return {
        outputs: { findings: kind === "words" && seen.words.length === 1 ? findings : [] },
      };
    };
    const target = join(dir, "t");
    const out = await formalize({
      source,
      target,
      trial: false,
      interview: false,
      writer: scriptedAdapter({ standIns: { ...plays([talk()], said), Judge } }),
      commands: { check: checked("PASS       accepted (accepted)") },
    });
    expect(out.end).toBe("formalized");
    expect(said.map((s) => s.state)).toEqual(["Model", "Fix"]);
    expect(String(said[1]?.findings).trim()).toBe(
      '[review:1.words.1] critical, Talk/Chair: x The source: "The chair reads the proposal". Suggested: y\n[review:1.words.2] high, Talk/Chair: z Suggested: y',
    );
    // the two who found nothing are not asked again
    expect(seen.other).toHaveLength(2);
    expect(seen.words).toHaveLength(2);
    expect(seen.other[0].files).toEqual(["/answers.md", "/library.md", "/source.md"]);
    // the files stand in the prompt: the source, every process, and what each agent is told
    const [first, again] = seen.words.map((x) => x.prompt);
    expect(first).toContain("The chair reads the proposal");
    expect(first).toContain('<file path="Talk/process.fsm.json">');
    expect(first).toContain('<file path="Talk/prompts/Draft.md">');
    expect(first).not.toContain("What the last review sent back");
    expect(again).toContain(".1] critical, Talk/Chair: x");
    const result = readFileSync(join(target, "RESULT.md"), "utf8");
    expect(result).toContain("| 1 | words | 2 | 1 | 1 |");
  });

  it("interviews the owner in the writer's conversation before the model is written", async () => {
    const said: Said[] = [];
    let given: unknown;
    const { Model, ...rest } = plays([talk()], said);
    const opts = {
      source,
      target: join(dir, "t"),
      trial: false,
      review: false,
      writer: scriptedAdapter({
        standIns: {
          ...rest,
          Interview: async (call: AgentCall) => {
            expect(call.agent.session).toBe("writer");
            const asked = [{ id: "i1", question: "Who decides?", default: "the chair" }];
            await call.files.write("/questions.json", [
              new TextEncoder().encode(JSON.stringify(asked)),
            ]);
            return { outputs: { asked: 1 } };
          },
          Model: async (call: AgentCall) => {
            given = call.inputs.answers;
            expect(await call.files.exists("/questions.json")).toBe(true);
            return Model(call);
          },
        },
      }),
      commands: { check: checked("PASS       accepted (accepted)") },
    };
    const first = await formalize(opts);
    expect(first.end).toBe("waiting");
    expect(first.questions?.map((q) => q.id)).toEqual(["i1"]);
    const out = await formalize({ ...opts, answer: async () => "i1: the speaker" });
    expect(out.end).toBe("formalized");
    expect(given).toBe("i1: the speaker");
  });

  it("sends a model that does not compile back at most twice, then ends unverified", async () => {
    const said: Said[] = [];
    const bad = talk();
    bad.processes[0].steps[0].next = { nowhere: "Missing" };
    const out = await formalize({
      source,
      target: join(dir, "t"),
      trial: false,
      interview: false,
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
