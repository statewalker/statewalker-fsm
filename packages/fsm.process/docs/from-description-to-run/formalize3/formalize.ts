// formalize.mjs <source.md> <target> [--no-trial] [--no-review] [--no-interview] [--light] [--home <dir>] [--answers <file>] runs this file: the host of the Formalize3 process. Its model writer is the claude CLI, in one conversation over the run
// (`agent.session`); its code states (`agent.adapter: "code"`) are the functions below, over the compiler and
// check.sh. A run stops when it asks the owner: its questions are printed, and the same command with
// `--answers <file>` (`<id>: <answer>` lines, empty for the defaults) goes on. So does the same command after an
// interruption: everything the run holds is in its home (<target>/.formalize by default).
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type AgentAdapter,
  type AgentCall,
  type AgentResult,
  createAgents,
  scriptedAdapter,
} from "../../../src/agents/index.ts";
import type { TierModels } from "../../../src/core/index.ts";
import { buildLibrary, singleUserPolicy } from "../../../src/index.ts";
import {
  cliAdapter,
  createNodeHost,
  type HostedRun,
  nodeBundler,
  readLibrary,
} from "../../../src/node/index.ts";
import type { Connector } from "../../automation/engine/operations.ts";
import { STANDARD } from "../../automation/engine/standard.ts";
import { findingsOf, questionsOf, readLogs, writerText } from "./compiler/findings.ts";
import { type Json, type Model, spreadStops } from "./compiler/model.ts";
import {
  allContested,
  contested,
  materialOf,
  partsOf,
  type ReviewFinding,
  reviewsOf,
  reviewText,
  sorted,
  threadOf,
} from "./compiler/review.ts";
import { weave } from "./compiler/weave.ts";

/** This folder: formalize.mjs says where it is, as a bundle no longer knows. */
const HERE = process.env.FORMALIZE3_DIR ?? fileURLToPath(new URL(".", import.meta.url));

export type FormalizeOptions = {
  source: string;
  target: string;
  /** Where the run lives (default: `<target>/.formalize`). */
  home?: string;
  /** Whether a proven library is tried with real agents (default: true). */
  trial?: boolean;
  /** Whether a library that passes its checks is reviewed against the source by a new conversation (default: true). */
  review?: boolean;
  /** Whether the owner is interviewed before anything is written (default: true). */
  interview?: boolean;
  /** Whether the writer hands in a draft that compiles, and fixes the rest with the review's findings (default: false). */
  light?: boolean;
  /** Answers a round of questions: `<id>: <answer>` lines, "" for the defaults; undefined stops the run there. */
  answer?: (questions: Json[]) => Promise<string | undefined>;
  /** The operations code can call (a JSON file, docs/automation): with it, the process is an automation. */
  operations?: string;
  /** A sample of the event that starts the automation (a JSON file). */
  event?: string;
  /** Plays the writer, and the reviewer (default: the claude CLI). */
  writer?: AgentAdapter;
  /** The check and the trial, as commands (default: check.sh, and the skill's): tests give stubs. */
  commands?: { check?: string; trial?: string };
  /** The models of the writer's tiers, over the CLI's own. */
  tiers?: TierModels;
};

export type Formalized = {
  run: string;
  /** The end reached (`formalized`, `unverified`, …), or `waiting`: the owner has questions to answer. */
  end: string;
  questions?: Json[];
};

const dec = new TextDecoder();
const enc = new TextEncoder();

async function read(call: AgentCall, path: string): Promise<string> {
  let text = "";
  if (await call.files.exists(`/${path}`))
    for await (const b of call.files.read(`/${path}`)) text += dec.decode(b, { stream: true });
  return text;
}
const write = (call: AgentCall, path: string, text: string) =>
  call.files.write(`/${path}`, [enc.encode(text)]);

/** Runs a command to its end; everything it printed. */
function run(
  cmd: string,
  args: string[],
  signal: AbortSignal,
  env: Record<string, string> = {},
  cwd?: string,
) {
  return new Promise<{ code: number; out: string }>((done, fail) => {
    const child = spawn(cmd, args, { signal, cwd, env: { ...process.env, ...env } });
    let out = "";
    child.stdout.on("data", (b) => {
      out += b;
    });
    child.stderr.on("data", (b) => {
      out += b;
    });
    child.on("error", fail);
    child.on("close", (code) => done({ code: code ?? 1, out }));
  });
}

/** The process's code states: each a function over the run's files and the target folder. */
function codeStates(opts: {
  source: string;
  target: string;
  light?: boolean;
  operations?: string;
  event?: string;
  commands?: FormalizeOptions["commands"];
}): AgentAdapter {
  const { source, target, light, operations, event } = opts;
  const at = (path: string) => join(target, path);
  /** The model as the writer left it, in the target folder. */
  const model = async (call: AgentCall): Promise<Model> => {
    const text = await read(call, "model.json");
    await mkdir(target, { recursive: true });
    await writeFile(at("model.json"), text);
    return JSON.parse(text);
  };
  /** The parts the next review reads, the files kept: on a later round, those that had something to fix, not contested. */
  const toReview = async (m: Model, round: number) => {
    const kept = at(`logs/reviewed/${round}`);
    await mkdir(kept, { recursive: true });
    for (const [path, text] of Object.entries(materialOf(target, m)))
      await writeFile(join(kept, path), text);
    const before = reviewsOf(target).filter((r) => r.round === round - 1);
    return partsOf(target).filter((part) => {
      const last = before.find((r) => r.part === part);
      return !last || !allContested(m, last);
    });
  };
  type Code = (call: AgentCall, options: { signal: AbortSignal }) => Promise<AgentResult>;
  const states: Record<string, Code> = {
    async Read(call) {
      const text = existsSync(source) ? await readFile(source, "utf8") : "";
      if (!text.trim()) return { outputs: { event: "unreadable" } };
      await mkdir(target, { recursive: true });
      if (resolve(source) !== at("source.md")) await copyFile(source, at("source.md"));
      await write(call, "source.md", text);
      for (const [from, to] of [
        ["writer/GUIDE.md", "GUIDE.md"],
        ["model.schema.json", "model.schema.json"],
        ["examples/talk/source.md", "talk/source.md"],
        ["examples/talk/model.json", "talk/model.json"],
        ["examples/trip/source.md", "trip/source.md"],
        ["examples/trip/model.json", "trip/model.json"],
        ...["plots", "seams", "held"].map((x) => [`writer/${x}.mjs`, `${x}.mjs`]),
      ])
        await write(call, `kit/${to}`, await readFile(join(HERE, from), "utf8"));
      if (operations) {
        const given: Connector[] = JSON.parse(await readFile(operations, "utf8"));
        const all = [...given.filter((c) => c.system !== STANDARD.system), STANDARD];
        const text = `${JSON.stringify(all, null, 1)}\n`;
        // beside the model, where the compiler reads it, and in the writer's kit
        await writeFile(at("operations.json"), text);
        await write(call, "kit/operations.json", text);
        if (event) {
          const sample = await readFile(event, "utf8");
          await writeFile(at("event.json"), sample);
          await write(call, "kit/event.json", sample);
        }
        for (const f of ["source.md", "operations.json", "model.json"])
          await write(
            call,
            `kit/loan/${f}`,
            await readFile(join(HERE, "examples/loan", f), "utf8"),
          );
        await write(call, "kit/CALLS.md", await readFile(join(HERE, "writer/CALLS.md"), "utf8"));
      }
      // a draft for each folder it is run in: the writer checks copies of the model at once
      const args = [join(HERE, "check-model.sh"), "model.json"];
      const drafts = at(".home/draft-");
      await write(
        call,
        "kit/check.mjs",
        `// Checks model.json, in the folder it is run from: the model, the library compiled from it, its routes and rules.\nimport { spawnSync } from "node:child_process";\nimport { createHash } from "node:crypto";\nconst draft = ${JSON.stringify(drafts)} + createHash("sha256").update(process.cwd()).digest("hex").slice(0, 8);\nprocess.exit(spawnSync("bash", [...${JSON.stringify(args)}, draft], { stdio: "inherit", env: { ...process.env, F3_TRIES: ${JSON.stringify(`${drafts}tries`)}${light ? `, F3_LIGHT: ${JSON.stringify(`${drafts}light`)}` : ""} } }).status ?? 1);\n`,
      );
      return { outputs: { event: "ready" } };
    },

    async Compile(call, { signal }) {
      const refused = async (lines: string[]) => {
        await write(
          call,
          "findings.txt",
          lines.map((l) => (l.startsWith("[") ? `${l}\n` : `[model] ${l}\n`)).join(""),
        );
        return { outputs: { problems: Math.max(1, lines.length), questions: 0 } };
      };
      let m: Model;
      try {
        m = await model(call);
      } catch (e) {
        return refused([`model.json is not JSON: ${(e as Error).message}`]);
      }
      const { code, out } = await run(
        process.execPath,
        [join(HERE, "compiler/compile.ts"), at("model.json"), target, "source.md"],
        signal,
      );
      if (code) return refused(out.split("\n").filter((l) => l.trim() && !/^model: \d+/.test(l)));
      // the checks have not run yet: only the questions are taken from what is found so far
      const compile = await readFile(at("logs/compile.json"), "utf8");
      const found = findingsOf(spreadStops(weave(m).model), {
        compile,
        strict: "",
        setup: "",
        summary: "",
      });
      const { questions } = questionsOf(m, found);
      await write(call, "questions.json", `${JSON.stringify(questions, null, 2)}\n`);
      return { outputs: { problems: 0, questions: questions.length } };
    },

    async Check(call, { signal }) {
      const m = await model(call);
      const { out } = await run(
        "bash",
        [opts.commands?.check ?? join(HERE, "check.sh"), at("model.json"), target, "source.md"],
        signal,
      );
      await writeFile(at("logs/check-sh.txt"), out);
      const tries = at(".home/draft-tries");
      if (existsSync(tries))
        await writeFile(
          at("logs/tries"),
          `${(await readFile(tries, "utf8")).split("x").length - 1}\n`,
        );
      // the next round of the writer sees all that is found again
      await rm(at(".home/draft-light"), { force: true });
      const found = findingsOf(spreadStops(weave(m).model), readLogs(target));
      await write(call, "findings.txt", writerText(found));
      const count = (to: string) => found.filter((f) => f.to === to).length;
      const parts = await toReview(m, Number(call.inputs.reviews ?? 0) + 1);
      return { outputs: { findings: count("writer"), broken: count("compiler"), parts } };
    },

    async Gather(call, { signal }) {
      const [round, part] = [Number(call.inputs.round), String(call.inputs.part)];
      const kept = at(`logs/reviewed/${round}`);
      for (const f of await readdir(kept))
        await write(call, f, await readFile(join(kept, f), "utf8"));
      const m: Model = JSON.parse(await readFile(at("model.json"), "utf8"));
      const last = reviewsOf(target).find((r) => r.round === round - 1 && r.part === part);
      if (last) {
        const args = ["-rNU1", `../${round - 1}`, "."];
        const { out } = await run("diff", args, signal, {}, kept);
        await write(
          call,
          "changes.md",
          `# What the last review sent back\n\n${reviewText(last) || "Nothing.\n"}\n# What the writer contests, and why\n\n${contested(m, part)}\n# What changed since in the files you are given\n\n${out || "Nothing.\n"}`,
        );
      }
      return { outputs: { thread: threadOf(part, m) } };
    },

    async Sort(call) {
      const [round, part] = [Number(call.inputs.round), String(call.inputs.part)];
      const found = (call.inputs.findings ?? []) as ReviewFinding[];
      const kept = at(`logs/reviewed/${round}`);
      let given = "";
      for (const f of await readdir(kept)) given += `${await readFile(join(kept, f), "utf8")}\n`;
      const review = sorted(found, given, round, part);
      await writeFile(
        at(`logs/review-${round}-${part}.json`),
        `${JSON.stringify(review, null, 2)}\n`,
      );
      return { outputs: { toFix: review.fix.length } };
    },

    async Weigh(call) {
      // a part whose review could not be made sends nothing back: RESULT.md does not list it as read
      const round = Number(call.inputs.reviews);
      const sent = reviewsOf(target).filter((r) => r.round === round);
      // a light draft comes with findings of the checks: the writer fixes both in one go
      const all = (await read(call, "findings.txt")) + sent.map(reviewText).join("");
      await write(call, "findings.txt", all);
      return { outputs: { toFix: all.split("\n").filter(Boolean).length } };
    },

    async Trial(call, { signal }) {
      const real = (await readdir(at("paths"))).find((f) => f.startsWith("real-"));
      if (!real) return { outputs: { event: "passed" }, summary: "no agent state: nothing to try" };
      const name = real.replace(/\.json$/, "");
      const skill = join(HERE, "../../../../..", ".claude/skills/fsm-process-from-description");
      const cli = join(HERE, "../../../scripts/cli.mjs");
      const { out } = await run(
        "bash",
        [opts.commands?.trial ?? join(skill, "scripts/check.sh"), target, "claude", name],
        signal,
        { FSM_CLI: process.env.FSM_CLI ?? cli },
      );
      await writeFile(at("logs/check/summary-claude.txt"), out);
      if (new RegExp(`^PASS +${name}\\b`, "m").test(out)) return { outputs: { event: "passed" } };
      const how = out.split("\n").filter((l) => /^(FAIL|NOT ENDED|REFUSED|BUILD| {2})/.test(l));
      await write(
        call,
        "findings.txt",
        `[trial:${name}] with real agents this path did not end as expected; an agent's brief, its outcomes' conditions or its fixtures are likely wrong:\n${how.slice(0, 12).join("\n").slice(0, 3000)}\n`,
      );
      return { outputs: { event: "wentWrong" } };
    },

    async Report(call, { signal }) {
      await run(
        process.execPath,
        [join(HERE, "compiler/compile.ts"), "--report", at("model.json"), target],
        signal,
      );
      const findings = await read(call, "findings.txt");
      const open = call.inputs.proven === true ? [] : findings.split("\n").filter(Boolean);
      return { outputs: { open } };
    },
  };
  return scriptedAdapter({ standIns: states });
}

/** A reviewer gets its files in the prompt: opening them one by one takes a turn each, and a tool cuts long ones. */
export const withFiles = (adapter: AgentAdapter): AgentAdapter => ({
  ...adapter,
  async *run(call, options) {
    if (call.source.state !== "Judge") {
      yield* adapter.run(call, options);
      return;
    }
    let files = "";
    for (const f of ["source.md", "answers.md", "changes.md", "library.md"])
      if (await call.files.exists(`/${f}`))
        files += `\n<file path="${f}">\n${(await read(call, f)).trimEnd()}\n</file>\n`;
    yield* adapter.run(
      { ...call, prompt: `${call.prompt}\n\n# The files, whole\n${files}` },
      options,
    );
  },
});

/** Runs Formalize3 on a source, or goes on with the run its home holds, up to its end or an open question. */
export async function formalize(options: FormalizeOptions): Promise<Formalized> {
  const source = resolve(options.source);
  const target = resolve(options.target);
  const home = resolve(options.home ?? join(target, ".formalize"));
  await mkdir(home, { recursive: true });
  const actor = { kind: "person" as const, id: "owner" };
  const host = await createNodeHost({
    home,
    actor,
    policy: singleUserPolicy(actor),
    agents: () =>
      createAgents({
        adapters: {
          code: codeStates({
            source,
            target,
            light: options.light,
            commands: options.commands,
            ...(options.operations ? { operations: resolve(options.operations) } : {}),
            ...(options.event ? { event: resolve(options.event) } : {}),
          }),
          claude: withFiles(
            options.writer ??
              cliAdapter({ preset: "claude", sessionsDir: join(home, "sessions"), tmpDir: home }),
          ),
        },
        default: "claude",
        ...(options.tiers ? { tiers: options.tiers } : {}),
      }),
  });
  try {
    const kept = join(home, "run-id");
    let hosted: HostedRun;
    if (existsSync(kept)) hosted = await host.open((await readFile(kept, "utf8")).trim());
    else {
      const library = await readLibrary(join(HERE, "processes"));
      const built = await buildLibrary(library, { bundler: nodeBundler() });
      if (!built.valid) throw new Error(built.issues.map((i) => i.message).join("\n"));
      await host.publish(built.bundles);
      hosted = await host.start("Formalize3", {
        parameters: {
          source,
          target,
          trial: options.trial ?? true,
          review: options.review ?? true,
          interview: options.interview ?? true,
          light: options.light ?? false,
        },
      });
      await writeFile(kept, `${hosted.id}\n`);
    }
    while ((await hosted.settle()) === "waiting") {
      const [open] = hosted.openRequests();
      if (!open) throw new Error(`run ${hosted.id} waits for nothing it shows`);
      const file = join(home, "runs", hosted.id, "instances", "root", "data", "questions.json");
      const questions: Json[] = JSON.parse(await readFile(file, "utf8"));
      const answers = await options.answer?.(questions);
      if (answers === undefined) return { run: hosted.id, end: "waiting", questions };
      const outcome = await hosted.answer(open.surface, { action: "accept", value: { answers } });
      if (!outcome.accepted) throw new Error(`the answer was refused: ${JSON.stringify(outcome)}`);
    }
    return { run: hosted.id, end: (await hosted.handle.finished).event ?? "failed" };
  } finally {
    await host.close();
  }
}

export async function main(args: string[]) {
  const take = (flag: string, value = false) => {
    const i = args.indexOf(flag);
    if (i < 0) return undefined;
    return args.splice(i, value ? 2 : 1).at(-1);
  };
  const home = take("--home", true);
  const answers = take("--answers", true);
  const operations = take("--operations", true);
  const event = take("--event", true);
  const trial = take("--no-trial") === undefined;
  const review = take("--no-review") === undefined;
  const interview = take("--no-interview") === undefined;
  const light = take("--light") !== undefined;
  const [source, target] = args;
  if (!target) {
    console.log(
      "usage: formalize.mjs <source.md> <target> [--no-trial] [--no-review] [--no-interview] [--light] [--home <dir>] [--answers <file>] [--operations <file> [--event <file>]]",
    );
    process.exit(2);
  }
  let given = answers === undefined ? undefined : await readFile(answers, "utf8");
  const out = await formalize({
    source,
    target,
    trial,
    review,
    interview,
    light,
    ...(home ? { home } : {}),
    ...(operations ? { operations } : {}),
    ...(event ? { event } : {}),
    // one round's answers: a later round stops the run again
    async answer() {
      const now = given;
      given = undefined;
      return now;
    },
  });
  if (out.questions) console.log(JSON.stringify(out.questions, null, 2));
  console.log(`run ${out.run}: ${out.end}`);
  process.exit(out.end === "formalized" || out.end === "waiting" ? 0 : 1);
}
