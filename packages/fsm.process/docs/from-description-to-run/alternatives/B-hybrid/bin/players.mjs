// The code players of the hybrid's code states (Intake, Check, Report): what each state's prompt asks, done by code.
// b-agent.mjs calls them when the state's tier maps to the model `code`. Each gets { vars, dir } (the input variables
// as the prompt shows them, the step's folder) and returns the state's outputs.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const sh = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 << 20, timeout: opts.timeout ?? 20 * 60 * 1000, ...opts });
  return { code: r.status ?? (r.signal ? 124 : 1), out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trimEnd() };
};
const put = (dir, path, text) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};
function* files(root, test) {
  if (!existsSync(root)) return;
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (e.name === ".home" || e.name === "node_modules" || e.name.startsWith(".")) continue;
    const p = join(root, e.name);
    if (e.isDirectory()) yield* files(p, test);
    else if (test(p)) yield p;
  }
}

async function Intake({ vars, dir }) {
  const { source, target } = vars;
  mkdirSync(target, { recursive: true });
  if (!source || !existsSync(source) || !statSync(source).isFile()) return { event: "missing" };
  copyFileSync(source, join(dir, "source.md"));
  return { event: "copied" };
}

async function Check({ vars, dir }) {
  const { target: work, fsmCli: cli, checkScript } = vars;
  const env = { ...process.env, FSM_CLI: cli };
  const hard = [];
  const advice = [];
  const section = (title, text) => advice.push(`## ${title}`, text.trim() || "(no output)", "");
  for (const f of ["MAPPING.md", "RESULT.md", "processes"]) if (!existsSync(join(work, f))) hard.push(`MISSING ${f}`);
  for (const f of [...files(join(work, "processes"), (p) => p.endsWith(".json")), ...files(join(work, "paths"), (p) => p.endsWith(".json"))])
    try {
      JSON.parse(readFileSync(f, "utf8"));
    } catch (e) {
      hard.push(`PARSE ${relative(work, f)}: ${String(e.message).split("\n")[0]}`);
    }
  if (existsSync(join(work, "processes"))) {
    // the shared static check (check.sh --static): validate --strict, reachability with witnesses, triggers, data
    // flow; its ERROR lines are certain (hard), its warnings advice. Then the generated paths (--paths when the
    // skill's check.sh has it, else --smoke), run once by code: advice.
    const st = sh("bash", [checkScript, "--static", work], { env });
    for (const l of st.out.split("\n")) if (/^ERROR\b/.test(l)) hard.push(`STATIC ${l.replace(/^ERROR\s+/, "")}`);
    section("static (check.sh --static)", st.out.split("\n").filter((l) => !/^ERROR\b/.test(l)).join("\n"));
    section("mapping lint (check.sh --mapping)", sh("bash", [checkScript, "--mapping", work], { env }).out);
    // the design session's trial paths (.scratch/paths/*.json): each that passes is kept in paths/, each that fails is
    // dropped (named in the summary); none is required
    const trial = join(work, ".scratch", "paths");
    if (existsSync(trial)) {
      mkdirSync(join(work, "paths"), { recursive: true });
      const names = readdirSync(trial).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).filter((n) => n !== "smoke" && !n.startsWith("gen-"));
      for (const n of names) copyFileSync(join(trial, `${n}.json`), join(work, "paths", `${n}.json`));
      const real = names.filter((n) => n.startsWith("real-")); // scripted runs skip real-* paths: kept for the trial
      names.splice(0, names.length, ...names.filter((n) => !n.startsWith("real-")));
      if (real.length) section("real-agent paths (kept for the trial)", real.join(", "));
      if (names.length) {
        const r = sh("bash", [checkScript, work, ...names], { env: { ...env, CHECK_LIMIT: "60", CHECK_JOBS: "2", CHECK_LAYERS: "0" }, timeout: 20 * 60 * 1000 });
        const passed = new Set([...r.out.matchAll(/^PASS\s+(\S+)/gm)].map((m) => m[1]));
        const dropped = names.filter((n) => !passed.has(n));
        for (const n of dropped) rmSync(join(work, "paths", `${n}.json`), { force: true });
        section("the design session's trial paths (.scratch/paths)", `kept ${passed.size} of ${names.length}${dropped.length ? `; dropped (not PASS): ${dropped.join(", ")}` : ""}
${r.out.split("\n").filter((l) => /^(PASS|FAIL|REFUSED|NOT ENDED)/.test(l)).join("\n")}`);
      }
    }
    const hasPaths = /--paths(?![-\w])/.test(readFileSync(checkScript, "utf8"));
    const gen = sh("bash", [checkScript, "--static", hasPaths ? "--paths" : "--smoke", work], { env: { ...env, CHECK_LIMIT: "30", CHECK_JOBS: "2" }, timeout: 15 * 60 * 1000 });
    const keep = gen.out.split("\n").filter((l) => /^(PASS|FAIL|REFUSED|NOT ENDED|AMBIGUOUS|smoke|paths|  )/.test(l)).slice(0, 60).join("\n");
    // a generated path that fails is dropped from paths/ (named here), as a failing trial path is: the library keeps only paths that pass
    const failedGen = [...gen.out.matchAll(/^\s*(?:FAIL|NOT ENDED|REFUSED)\s+paths\/(gen-[\w-]+)\.json/gm)].map((m) => m[1]);
    for (const n of failedGen) rmSync(join(work, "paths", `${n}.json`), { force: true });
    section(`generated paths (check.sh --static ${hasPaths ? "--paths" : "--smoke"})`, `${keep || gen.out.slice(-3000)}${failedGen.length ? `\ndropped (did not pass): ${failedGen.join(", ")}` : ""}`);
    // every path of paths/ once, scripted, as the evaluator runs it: its FAIL, NOT ENDED and AMBIGUOUS lines are advice
    if (existsSync(join(work, "paths"))) {
      const full = sh("bash", [checkScript, work], { env: { ...env, CHECK_LIMIT: "60", CHECK_JOBS: "2" }, timeout: 20 * 60 * 1000 });
      const lines = full.out.split("\n").filter((l) => /^(PASS|FAIL|REFUSED|NOT ENDED|AMBIGUOUS|LAYERS FAILED|RULE|ROUTE|VALIDATE)/.test(l));
      const pass = lines.filter((l) => l.startsWith("PASS")).length;
      section("full check (check.sh <work>, every path, scripted)", `${pass} PASS\n${lines.filter((l) => !l.startsWith("PASS")).slice(0, 40).join("\n")}`);
    }
  }
  const summary = ["# Hard refusals", ...(hard.length ? hard : ["none"]), "", "# Advice", "", ...advice].join("\n");
  put(dir, "check/summary.txt", `${summary}\n`);
  mkdirSync(join(work, "logs", "check"), { recursive: true });
  writeFileSync(join(work, "logs", "check", "shell-summary.txt"), `${summary}\n`);
  return { event: "checked", hardCount: hard.length, hardLines: hard.slice(0, 20) };
}

async function Trial({ vars, dir }) {
  const { target: work, checkScript, fsmCli: cli } = vars;
  const out = (text) => put(dir, "trial/summary.txt", `${text.trim()}\n`);
  const procs = existsSync(join(work, "processes")) ? readdirSync(join(work, "processes")).filter((p) => existsSync(join(work, "processes", p, "prompts"))) : [];
  if (!procs.some((p) => readdirSync(join(work, "processes", p, "prompts")).some((f) => f.endsWith(".md") && !f.startsWith("_")))) {
    out("No trial: the library has no agent state.");
    return { event: "noTrial", trialLine: "no agent state" };
  }
  const paths = existsSync(join(work, "paths")) ? readdirSync(join(work, "paths")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [];
  let hint = {};
  try {
    hint = JSON.parse(readFileSync(join(work, "fixtures", "smoke-params.json"), "utf8"));
  } catch {}
  const expectOf = (n) => {
    try {
      return JSON.parse(readFileSync(join(work, "paths", `${n}.json`), "utf8")).expect;
    } catch {
      return undefined;
    }
  };
  const FAIL = new Set(["failed", "timedOut", "childFailed", "checkFailed", "cancel", "cancelled"]);
  const name = paths.find((n) => n.startsWith("real-")) ?? (hint.expect && paths.find((n) => n === `gen-${hint.expect}-1`)) ?? paths.find((n) => n.startsWith("gen-") && !FAIL.has(expectOf(n)));
  if (!name) {
    out("No trial: no real-* path and no generated path to a success end.");
    return { event: "noTrial", trialLine: "no path to run" };
  }
  const copy = join(process.env.B_RUN_DIR ?? dirname(work), `trial-${Date.now()}`);
  mkdirSync(dirname(copy), { recursive: true });
  sh("cp", ["-R", work, copy]);
  sh("rm", ["-rf", join(copy, ".home"), join(copy, "logs")]);
  const r = sh("bash", [checkScript, copy, "claude", name], { env: { ...process.env, FSM_CLI: cli, CHECK_LIMIT: "1200", CHECK_JOBS: "1" }, timeout: 22 * 60 * 1000 });
  const line = r.out.split("\n").find((l) => new RegExp(`^(PASS|FAIL|REFUSED|NOT ENDED)\\s+${name}\\b`).test(l)) ?? `NOT ENDED ${name} (no result line: ${r.out.split("\n").slice(-2).join(" ").slice(0, 200)})`;
  const logFile = join(copy, "logs", "check", `${name}.txt`);
  const tail = existsSync(logFile) ? readFileSync(logFile, "utf8").split("\n").slice(-40).join("\n") : r.out.slice(-3000);
  const text = `Trial: ${name} with the real agent (check.sh <copy> claude ${name})\n${line}\n\n${tail}`;
  out(text);
  mkdirSync(join(work, "logs", "check"), { recursive: true });
  writeFileSync(join(work, "logs", "check", "trial-claude.txt"), `${text}\n`);
  return { event: line.startsWith("PASS") ? "trialPassed" : "trialFailed", trialLine: `${name}: ${line}`.slice(0, 600) };
}

async function Report({ vars, dir }) {
  const { target: work, fsmCli: cli } = vars;
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const summaryFile = join(dir, "check", "summary.txt");
  const summary = existsSync(summaryFile) ? readFileSync(summaryFile, "utf8").trim() : "";
  const resultFile = join(work, "RESULT.md");
  let result = existsSync(resultFile) ? readFileSync(resultFile, "utf8") : "# RESULT (written by the shell: the design session left none)\n";
  result = result.replace(/\n## Shell \(hybrid B\)[\s\S]*$/, "\n").trimEnd();
  const verified = vars.verdict === "pass" && vars.designEnd === "done" && Number(vars.hard ?? 0) === 0 && vars.trial !== "fail";
  const why = [vars.designEnd !== "done" ? `the design turn ended ${vars.designEnd}` : "", Number(vars.hard ?? 0) > 0 ? `${vars.hard} hard refusal(s)` : "", vars.verdict !== "pass" ? `the review is ${vars.verdict ?? "none"}` : "", vars.trial === "fail" ? "the real-agent trial failed" : ""].filter(Boolean).join("; ");
  const out = [
    "## Shell (hybrid B)",
    "",
    `Rounds: ${vars.rounds ?? 0} send-back, ${vars.questionRounds ?? 0} question. Design ended: ${vars.designEnd ?? "none"}${["timedOut", "failed"].includes(vars.designEnd) ? " (the session's files are kept as it left them, unproved)" : ""}.`,
    "",
    "### Check",
    "",
    summary ? `\`\`\`\n${summary}\n\`\`\`` : "The check did not run.",
    "",
    "### Review",
    "",
    `Verdict: ${vars.verdict ?? "none"}.`,
    ...(vars.verdict === "revise" ? ["", ...(vars.finalFix === true ? ["These went back to the design session for a last fix, which no review followed (the check after it is above):", ""] : []), ...list(vars.findings).map((f) => `- ${f}`)] : []),
    "",
    "### Contested",
    "",
    ...(list(vars.contested).length ? list(vars.contested).map((f) => `- ${f}`) : ["none"]),
    "",
    "### Trial (one path with the real agent)",
    "",
    existsSync(join(dir, "trial", "summary.txt")) ? `\`\`\`\n${readFileSync(join(dir, "trial", "summary.txt"), "utf8").trim()}\n\`\`\`` : `none (${vars.trial ?? "none"})`,
    ...(vars.ownerAnswers ? ["", "### Owner", "", String(vars.ownerAnswers)] : []),
  ];
  if (!/```mermaid/.test(result) && existsSync(join(work, "processes"))) {
    const s = sh("node", [cli, "sequence", join(work, "processes")]);
    if (s.code === 0) out.push("", "### Sequence", "", "```mermaid", s.out, "```");
  }
  out.push("", verified ? "Verified: yes" : `Verified: no (${why})`, "");
  const section = out.join("\n");
  writeFileSync(resultFile, `${result}\n\n${section}`);
  put(dir, "report.md", section);
  return { event: "reported" };
}

export const players = { Intake, Check, Trial, Report };
