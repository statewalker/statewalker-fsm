// Shared by the scripts here. SCRATCH: the folder for run homes, materials (material/<case>/), the repository without
// evals/ (frozen/f3) and copies of the skills (skills/<skill>/). Every claude call goes through `claude()`: a clean
// configuration, no GitHub token; its cost is added to $SCRATCH/costs.jsonl, and nothing starts above the budget.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const HARNESS = dirname(fileURLToPath(import.meta.url));
export const LARGE = dirname(HARNESS);
export function fail(message) {
  console.error(message);
  process.exit(2);
}
export const S = process.env.SCRATCH ?? fail("set SCRATCH");
export const FROZEN = join(S, "frozen/f3/packages/fsm.process");
export const BUDGET = Number(process.env.BUDGET ?? 50);
export const MODEL = process.env.MODEL ?? "sonnet";

/** The JSON lines of a text; half-written ones are left out. */
export const jsonLines = (text) =>
  text.split("\n").flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });

const costs = join(S, "costs.jsonl");
export const spent = () =>
  existsSync(costs) ? jsonLines(readFileSync(costs, "utf8")).reduce((s, l) => s + l.usd, 0) : 0;
export const charge = (what, usd) =>
  appendFileSync(costs, `${JSON.stringify({ at: new Date().toISOString(), what, usd })}\n`);
export function guard(room = 0) {
  if (spent() + room > BUDGET)
    fail(`budget: ${spent().toFixed(2)} spent, ${room} more would pass ${BUDGET}`);
}

const HIDDEN = [
  "CLAUDECODE",
  "CLAUDE_CODE_USER_EMAIL",
  "CLAUDE_CODE_SESSION_ID",
  "CLAUDE_CODE_REMOTE_SESSION_ID",
  "CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD",
  "CLAUDE_ADDITIONAL_DIRECTORIES",
  "CLAUDE_EFFORT",
  "SCRATCH",
];
/** What an agent under test sees: no token, no trace of this session, the Python environment, a clean configuration. */
export function cleanEnv(extra = {}) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/^(GH_|GITHUB_|CLOUDSDK_)/.test(k) && !HIDDEN.includes(k),
    ),
  );
  const config = join(S, "cfg");
  mkdirSync(config, { recursive: true });
  return {
    ...env,
    CLAUDE_CONFIG_DIR: config,
    PATH: `${join(S, "venv/bin")}:${env.PATH}`,
    ...extra,
  };
}

export function sh(cmd, args, { cwd, env, input, timeout } = {}) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    let late = false;
    const timer =
      timeout &&
      setTimeout(() => {
        late = true;
        process.kill(-child.pid, "SIGTERM");
      }, timeout);
    child.stdout.on("data", (b) => {
      out += b;
    });
    child.stderr.on("data", (b) => {
      err += b;
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, out, err, late });
    });
    child.stdin.end(input ?? "");
  });
}

/** One claude turn. `total_cost_usd` of a resumed session includes its earlier turns. */
export async function claude(prompt, { model, cwd, tools, resume, budget, timeout, env = {} }) {
  const args = ["-p", "--output-format", "stream-json", "--verbose", "--model", model];
  args.push("--strict-mcp-config", "--permission-mode", "dontAsk");
  args.push("--tools", tools.join(","), "--allowedTools", tools.join(","));
  if (resume) args.push("--resume", resume);
  if (budget) args.push("--max-budget-usd", String(budget));
  const r = await sh("claude", args, { cwd, env: cleanEnv(env), input: prompt, timeout });
  const events = jsonLines(r.out);
  const end = events.findLast((e) => e.type === "result");
  const session = events.find((e) => e.session_id)?.session_id;
  return { ...r, events, end, session, usd: end?.total_cost_usd ?? 0 };
}

export const EXPERT = `You are the person who made the request below. Someone working on it asks you something. Answer from the request alone, briefly, as its author would; where the request is silent, say that you leave it to them and name the sensible default. Approve work that does what the request asks. You know no more than the request says: give no technical hints of your own.`;
