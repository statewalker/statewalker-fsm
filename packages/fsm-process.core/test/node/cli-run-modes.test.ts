// `fsm-process run` answering without a person typing JSON: a scripted answer file (`--answers`),
// field-by-field forms in the terminal (`--forms`), and agent states through `--agent`.
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { singleUserPolicy } from "../../src/core/index.ts";
import { encodeAnswerScript } from "../../src/hitl/index.ts";
import { createNodeHost, runCli } from "../../src/node/index.ts";

const sample = fileURLToPath(new URL("../../examples/processes/Expense", import.meta.url));
const FAKE = fileURLToPath(new URL("../../scripts/fake-agent.mjs", import.meta.url));
const dirs: string[] = [];
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

/** A workspace with the Expense process and a one-state agent process, Titled. */
async function workspace() {
  const dir = await mkdtemp(join(tmpdir(), "fsm-cli-modes-"));
  dirs.push(dir);
  await cp(sample, join(dir, "processes/Expense"), { recursive: true });
  const titled = join(dir, "processes/Titled");
  for (const sub of ["prompts", "scripted", "triggers"]) {
    await mkdir(join(titled, sub), { recursive: true });
  }
  const json = (v: unknown) => JSON.stringify(v, null, 2);
  await writeFile(
    join(titled, "process.json"),
    json({ name: "Titled", version: 1, description: "A title." }),
  );
  await writeFile(
    join(titled, "process.fsm.json"),
    json({
      key: "Titled",
      description: "Find a title.",
      outcome: "Titled.",
      transitions: [
        ["", "*", "Write"],
        ["Write", "written", ""],
      ],
      states: [
        {
          key: "Write",
          description: "Write a title.",
          outcome: "Written.",
          outputs: { variables: [{ name: "title", description: "The title." }] },
          events: { written: "Written." },
        },
      ],
    }),
  );
  await writeFile(
    join(titled, "prompts/Write.md"),
    `Give a title.\nFAKE ${JSON.stringify([{ submit: { title: "Dogs" } }])}\n`,
  );
  await writeFile(
    join(titled, "scripted/write.ts"),
    `export const Write = () => ({ outputs: { title: "Cats" } });\n`,
  );
  await writeFile(
    join(titled, "triggers/write.ts"),
    `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Write = observe({ watch: ["var:title"] }, (d) => (d.get("var:title") ? { event: "written" } : undefined));\n`,
  );
  return dir;
}

/** The root instance's variables of a run in the CLI's home, as a reader sees them. */
async function variables(dir: string, run: string) {
  const host = await createNodeHost({
    home: join(dir, ".fsm-process"),
    policy: singleUserPolicy(),
  });
  try {
    return (await host.history.restore(run)).instances[0].variables;
  } finally {
    await host.close();
  }
}

async function cli(cwd: string, args: string[], input?: PassThrough) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runCli(args, {
    cwd,
    stdout: (text) => out.push(text),
    stderr: (text) => err.push(text),
    ...(input ? { stdin: input } : {}),
  });
  return { code, out: out.join(""), err: err.join("") };
}

describe("fsm-process run, answering by script, by form and by agent", { timeout: 30_000 }, () => {
  it("--answers answers each request from the script and runs to the end", async () => {
    const dir = await workspace();
    await writeFile(
      join(dir, "answers.json"),
      encodeAnswerScript({
        answers: [
          { request: "details", value: { title: "Taxi", amount: 12 } },
          { request: "ok", value: { decision: "approve" } },
        ],
      }),
    );
    const result = await cli(dir, [
      "run",
      "Expense",
      "--library",
      "processes",
      "--run",
      "r1",
      "--answers",
      "answers.json",
    ]);
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/answers\[0\] answers root\/Collect\/details/);
    expect(result.out).toMatch(/answers\[1\] answers root\/Review\/ok/);
    expect(result.out).toMatch(/run r1: ended \(approve\)/);
  });

  it("--answers refuses a broken script before it starts anything", async () => {
    const dir = await workspace();
    await writeFile(join(dir, "answers.json"), '{"answers":[{"value":{}}]}');
    const result = await cli(dir, [
      "run",
      "Expense",
      "--library",
      "processes",
      "--answers",
      "answers.json",
    ]);
    expect(result.code).toBe(2);
    expect(result.err).toMatch(/answers\[0\].*request/);
  });

  it("--forms asks each open request field by field, the lines typed ahead waiting their form", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    // Typed ahead: the review's lines arrive before its form opens.
    input.end(["Taxi", "12", "1", "fine"].join("\n").concat("\n"));
    const result = await cli(
      dir,
      ["run", "Expense", "--library", "processes", "--run", "r1", "--forms"],
      input,
    );
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/── Describe the expense \(questions\)/);
    expect(result.out).toMatch(/Title \(text, required\): /);
    expect(result.out).toMatch(/Decision \(1\) approve {2}2\) reject, required\): /);
    expect(result.out).toMatch(/run r1: ended \(approve\)/);
  });

  it("--forms re-asks a field whose value does not fit, and :decline declines", async () => {
    const dir = await workspace();
    const input = new PassThrough();
    input.end(["Taxi", "lots", "12", ":decline not mine"].join("\n").concat("\n"));
    const result = await cli(
      dir,
      ["run", "Expense", "--library", "processes", "--run", "r1", "--forms"],
      input,
    );
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/amount is a number/);
    expect(result.out).toMatch(/run r1: ended \(declined\)/);
  });

  it("--forms quits once its stdin ended, telling the lines no form could take", async () => {
    const dir = await workspace();
    const attach = join(dir, "processes/Attach");
    await mkdir(join(attach, "triggers"), { recursive: true });
    await mkdir(join(attach, "handlers/main"), { recursive: true });
    await writeFile(
      join(attach, "process.json"),
      JSON.stringify({ name: "Attach", version: 1, description: "Attach a file." }),
    );
    await writeFile(
      join(attach, "process.fsm.json"),
      JSON.stringify({
        key: "Attach",
        description: "Attach a file.",
        outcome: "Attached.",
        transitions: [
          ["", "*", "Upload"],
          ["Upload", "attached", ""],
        ],
        states: [
          {
            key: "Upload",
            description: "Upload a file.",
            outcome: "Uploaded.",
            events: { attached: "Attached." },
            outputs: { variables: [{ name: "receipt", description: "The receipt." }] },
            asks: { receipt: { kind: "files", message: "Attach the receipt" } },
          },
        ],
      }),
    );
    await writeFile(
      join(attach, "handlers/main/upload.ts"),
      `export function Upload(ctx: { form(id: string): unknown }) {\n  ctx.form("receipt");\n}\n`,
    );
    await writeFile(
      join(attach, "triggers/upload.ts"),
      `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Upload = observe({ watch: ["form:receipt"] }, (d) => ((d.get("form:receipt") as { status?: string } | undefined)?.status === "answered" ? "attached" : undefined));\n`,
    );
    const input = new PassThrough();
    input.end("receipt.pdf\n");
    const result = await cli(
      dir,
      ["run", "Attach", "--library", "processes", "--run", "r1", "--forms"],
      input,
    );
    expect(result.err).toBe("");
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/a files request needs uploads/);
    expect(result.out).toMatch(/1 line no form took: receipt\.pdf/);
  });

  it("an agent state runs its scripted stand-in without --agent", async () => {
    const dir = await workspace();
    const result = await cli(dir, ["run", "Titled", "--library", "processes", "--run", "r1"]);
    expect(result.err).toBe("");
    expect(result.out).toMatch(/run r1: ended \(written\)/);
    expect(await variables(dir, "r1")).toMatchObject({ title: "Cats" });
    expect((await cli(dir, ["inspect", "r1", "--history"])).out).toMatch(/"adapter":"scripted"/);
  });

  it("an ended stdin does not quit while an agent call is still at work", async () => {
    // statewalker-fsm#301: on the end of stdin, a run quiet for 10 × idle counted as settled, and
    // the CLI quit with the call still working and the run running.
    const dir = await workspace();
    await writeFile(
      join(dir, "processes/Titled/prompts/Write.md"),
      `Give a title.\nFAKE ${JSON.stringify([{ sleep: 600 }, { submit: { title: "Dogs" } }])}\n`,
    );
    const input = new PassThrough();
    input.end();
    const result = await cli(
      dir,
      [
        "run",
        "Titled",
        "--library",
        "processes",
        "--run",
        "r1",
        "--idle",
        "20",
        "--agent",
        `${process.execPath} ${FAKE}`,
      ],
      input,
    );
    expect(result.err).toBe("");
    expect(result.out).toMatch(/run r1: ended \(written\)/);
    expect(await variables(dir, "r1")).toMatchObject({ title: "Dogs" });
  });

  it("--agent <command> runs the agent state through that command line", async () => {
    const dir = await workspace();
    const result = await cli(dir, [
      "run",
      "Titled",
      "--library",
      "processes",
      "--run",
      "r1",
      "--agent",
      `${process.execPath} ${FAKE}`,
    ]);
    expect(result.err).toBe("");
    expect(result.out).toMatch(/run r1: ended \(written\)/);
    expect(await variables(dir, "r1")).toMatchObject({ title: "Dogs" });
    expect((await cli(dir, ["inspect", "r1", "--history"])).out).toMatch(/"adapter":"cli"/);
  });
});
