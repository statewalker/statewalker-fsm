// `pnpm example <Name>`: one command runs any example from a terminal, through the fsm-process CLI.
// Here every example runs to its end with its scripted answers; the agent examples with their
// scripted stand-ins and with the fake agent CLI standing in for Claude Code and for Codex (their
// presets' real command lines and output formats); and one example answered form by form.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { EXAMPLES, runsOn } from "../../examples/catalog.ts";
import { exampleCommand } from "../../examples/run.ts";
import { singleUserPolicy } from "../../src/core/index.ts";
import { createNodeHost } from "../../src/node/index.ts";

const homes: string[] = [];
afterEach(async () => {
  for (const dir of homes.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

async function home() {
  const dir = await mkdtemp(join(tmpdir(), "fsm-example-"));
  homes.push(dir);
  return dir;
}

async function example(argv: string[], stdin?: PassThrough) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await exampleCommand(argv, {
    cwd: process.cwd(),
    stdout: (t) => out.push(t),
    stderr: (t) => err.push(t),
    ...(stdin ? { stdin } : {}),
  });
  return { code, out: out.join(""), err: err.join("") };
}

/** The root's variables and the history's agent entries of run r1 in `dir`. */
async function finished(dir: string) {
  const host = await createNodeHost({ home: dir, policy: singleUserPolicy() });
  try {
    const state = await host.history.restore("r1");
    const agents: { adapter?: string; usage?: unknown }[] = [];
    for await (const e of host.history.entries("r1", "root")) {
      if (e.type === "agent") agents.push(e as never);
    }
    return { variables: state.instances[0].variables, agents };
  } finally {
    await host.close();
  }
}

describe("pnpm example <Name>", { timeout: 60_000 }, () => {
  for (const spec of EXAMPLES) {
    it(`${spec.name} runs to its end with --answers`, async () => {
      const dir = await home();
      const result = await example([spec.name, "--answers", "--home", dir]);
      expect(result.err).toBe("");
      expect(result.code).toBe(0);
      expect(result.out).toContain(`run r1: ended (${spec.ends.event})`);
      expect((await finished(dir)).variables).toMatchObject(spec.variables ?? {});
    });
  }

  for (const spec of EXAMPLES.filter((e) => e.kind === "agents" && runsOn(e, "fake-cli"))) {
    for (const cli of ["claude", "codex"] as const) {
      it(`${spec.name} runs its agent states through ${cli}'s CLI (the fake)`, async () => {
        const dir = await home();
        const result = await example([spec.name, "--answers", "--fake", cli, "--home", dir]);
        expect(result.err).toBe("");
        expect(result.out).toContain(`run r1: ended (${spec.ends.event})`);
        const { variables, agents } = await finished(dir);
        expect(variables).toMatchObject(spec.variables ?? {});
        expect(agents.length).toBeGreaterThan(0);
        for (const agent of agents) {
          expect(agent.adapter).toBe(cli);
          // the preset's parser read the fake's last line, in that CLI's format
          expect(agent.usage).toMatchObject({ inputTokens: 120, outputTokens: 40 });
        }
      });
    }
  }

  it("asks the forms in the terminal without --answers", async () => {
    const dir = await home();
    const input = new PassThrough();
    input.end(["Taxi", "12", "1", ""].join("\n").concat("\n"));
    const result = await example(["Expense", "--home", dir], input);
    expect(result.code).toBe(0);
    expect(result.out).toMatch(/Title \(text, required\): /);
    expect(result.out).toContain("run r1: ended (approve)");
  });

  it("lists the examples, and refuses an unknown one", async () => {
    const listed = await example([]);
    expect(listed.code).toBe(2);
    for (const spec of EXAMPLES) expect(listed.err).toContain(spec.name);
    const unknown = await example(["Nope"]);
    expect(unknown.code).toBe(2);
    expect(unknown.err).toMatch(/no example "Nope"/);
  });
});
