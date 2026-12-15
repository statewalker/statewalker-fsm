// `pnpm example <Name>` (scripts/example.mjs): runs one example process from a terminal, through
// the fsm-process CLI's `run`. The person answers each request field by field (`--forms`), or the
// example's scripted answers do (`--answers`). Agent states play the process's scripted stand-ins,
// a real agent CLI (`--agent claude|codex`), or the fake agent CLI standing in for one
// (`--fake claude|codex`: scripts/fake-agent.mjs on PATH under that name, playing the example's
// `examples/agent.json`, so the preset's own command line and output format are used).
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { type CliIo, runCli } from "../src/node/cli.ts";
import { EXAMPLES, exampleFile, exampleOf } from "./catalog.ts";

export const EXAMPLE_USAGE = `usage: pnpm example <Name> [options]

examples:
${EXAMPLES.map((e) => `  ${e.name.padEnd(14)}${e.kind}`).join("\n")}

options:
  --answers             answer from the example's scripted answers (examples/answers.json)
                        instead of asking each form in the terminal
  --agent <a>           who plays agent states: scripted (the default), claude, codex, or a
                        command template (see fsm-process --help)
  --fake <cli>          the fake agent CLI as claude or codex, playing examples/agent.json
  --params <json>       start parameters (the example's own by default)
  --home <dir>          the host's folder (a new temporary one by default)
`;

const FAKE_CLIS = ["claude", "codex"];

/** Puts the fake agent on PATH as `cli`; resolves the folder holding it. */
async function fakeOnPath(cli: string, fake: string): Promise<string> {
  const bin = await mkdtemp(join(tmpdir(), "fsm-fake-agent-"));
  const shim = join(bin, cli);
  await writeFile(shim, `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`);
  await chmod(shim, 0o755);
  return bin;
}

/** Runs the example command; resolves the exit code (0 ok, 1 failed, 2 usage). */
export async function exampleCommand(
  argv: string[],
  io: CliIo,
  { library = fileURLToPath(new URL("./processes", import.meta.url)) } = {},
): Promise<number> {
  let parsed: ReturnType<typeof parse>;
  const parse = () =>
    parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        answers: { type: "boolean" },
        agent: { type: "string" },
        fake: { type: "string" },
        params: { type: "string" },
        home: { type: "string" },
        library: { type: "string" },
        help: { type: "boolean", short: "h" },
      },
    });
  try {
    parsed = parse();
  } catch (error) {
    io.stderr(`${(error as Error).message}\n\n${EXAMPLE_USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    io.stdout(EXAMPLE_USAGE);
    return 0;
  }
  const name = positionals[0];
  if (!name) {
    io.stderr(EXAMPLE_USAGE);
    return 2;
  }
  let spec: ReturnType<typeof exampleOf>;
  try {
    spec = exampleOf(name);
  } catch (error) {
    io.stderr(`${(error as Error).message}\n`);
    return 2;
  }
  if (values.fake && !FAKE_CLIS.includes(values.fake)) {
    io.stderr(`--fake is one of ${FAKE_CLIS.join(", ")}\n`);
    return 2;
  }
  const dir = resolve(io.cwd, values.library ?? library);
  const home = values.home ?? (await mkdtemp(join(tmpdir(), `fsm-example-${name}-`)));
  await mkdir(home, { recursive: true });
  if (!values.home) io.stdout(`home: ${home}\n`);

  const args = ["run", name, "--library", dir, "--home", home, "--run", "r1"];
  const params = values.params ?? (spec.parameters && JSON.stringify(spec.parameters));
  if (params) args.push("--params", params);
  args.push(
    ...(values.answers ? ["--answers", join(dir, exampleFile(name, "answers"))] : ["--forms"]),
  );
  const agent = values.fake ?? values.agent;
  if (agent) args.push("--agent", agent);

  // The fake stands in for the CLI on PATH, for the agent processes the CLI adapter spawns.
  const saved = { PATH: process.env.PATH, script: process.env.FSM_FAKE_AGENT_SCRIPT };
  let bin: string | undefined;
  if (values.fake) {
    bin = await fakeOnPath(values.fake, join(dir, "../../scripts/fake-agent.mjs"));
    process.env.PATH = `${bin}${delimiter}${process.env.PATH ?? ""}`;
    process.env.FSM_FAKE_AGENT_SCRIPT = join(dir, exampleFile(name, "agent"));
  }
  try {
    return await runCli(args, io);
  } finally {
    if (bin) {
      process.env.PATH = saved.PATH;
      if (saved.script === undefined) delete process.env.FSM_FAKE_AGENT_SCRIPT;
      else process.env.FSM_FAKE_AGENT_SCRIPT = saved.script;
      await rm(bin, { recursive: true, force: true });
    }
  }
}
