// The code players of the hybrid's code states (Intake, Check, Report): what each state's prompt asks, done by code.
// b-agent.mjs calls them when the state's tier maps to the model `code`. Each gets { vars, dir } (the input variables
// as the prompt shows them, the step's folder) and returns the state's outputs.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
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
    const v = sh("node", [cli, "validate", "--strict", join(work, "processes")], { env });
    const lines = v.out.split("\n");
    for (const l of lines) if (/^error\b/.test(l)) hard.push(`VALIDATE ${l}`);
    section("validate --strict", lines.filter((l) => !/^error\b/.test(l)).join("\n"));
    section("layers (check.sh --routes --cases --paths-needed)", sh("bash", [checkScript, "--routes", "--cases", "--paths-needed", work], { env }).out);
    section("mapping lint (check.sh --mapping)", sh("bash", [checkScript, "--mapping", work], { env }).out);
    section("data flow on every route (flow.mjs)", sh("node", [join(here, "flow.mjs"), work], { env }).out);
    const g = sh("node", [join(here, "smoke.mjs"), work], { env });
    if (g.code === 0 && existsSync(join(work, "paths", "smoke.json"))) {
      const r = sh("bash", [checkScript, work, "smoke"], { env: { ...env, CHECK_LIMIT: "120", CHECK_LAYERS: "0", CHECK_JOBS: "1" }, timeout: 10 * 60 * 1000 });
      const keep = r.out.split("\n").filter((l) => /^(PASS|FAIL|REFUSED|NOT ENDED|AMBIGUOUS|VALIDATE|BUILD|  )/.test(l)).slice(0, 40).join("\n");
      section("smoke run (smoke.mjs, then check.sh <work> smoke)", `${g.out}\n${keep || r.out.slice(-2000)}`);
    } else section("smoke run (smoke.mjs)", `no smoke path: ${g.out}`);
  }
  const summary = ["# Hard refusals", ...(hard.length ? hard : ["none"]), "", "# Advice", "", ...advice].join("\n");
  put(dir, "check/summary.txt", `${summary}\n`);
  mkdirSync(join(work, "logs", "check"), { recursive: true });
  writeFileSync(join(work, "logs", "check", "shell-summary.txt"), `${summary}\n`);
  return { event: "checked", hardCount: hard.length, hardLines: hard.slice(0, 20) };
}

async function Report({ vars, dir }) {
  const { target: work, fsmCli: cli } = vars;
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const summaryFile = join(dir, "check", "summary.txt");
  const summary = existsSync(summaryFile) ? readFileSync(summaryFile, "utf8").trim() : "";
  const resultFile = join(work, "RESULT.md");
  let result = existsSync(resultFile) ? readFileSync(resultFile, "utf8") : "# RESULT (written by the shell: the design session left none)\n";
  result = result.replace(/\n## Shell \(hybrid B\)[\s\S]*$/, "\n").trimEnd();
  const verified = vars.verdict === "pass" && vars.designEnd === "done" && Number(vars.hard ?? 0) === 0;
  const why = [vars.designEnd !== "done" ? `the design turn ended ${vars.designEnd}` : "", Number(vars.hard ?? 0) > 0 ? `${vars.hard} hard refusal(s)` : "", vars.verdict !== "pass" ? `the review is ${vars.verdict ?? "none"}` : ""].filter(Boolean).join("; ");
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
    ...(vars.verdict === "revise" ? ["", ...list(vars.findings).map((f) => `- ${f}`)] : []),
    "",
    "### Contested",
    "",
    ...(list(vars.contested).length ? list(vars.contested).map((f) => `- ${f}`) : ["none"]),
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

export const players = { Intake, Check, Report };
