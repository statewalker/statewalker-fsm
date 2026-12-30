// case.ts: a real case, led by hand with a plain agent. It sends nothing: the lead copies in what people write and sends
// themselves what they approve. `node ../small-guide/run.mjs case.ts help` says how.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ask, spent } from "../small-guide/ask.ts";
import { act, type Case, type Entry, isDue, question, stateOf, turned } from "./core.ts";
import { pageHtml, pageText } from "./page.ts";

const HELP = `node ../small-guide/run.mjs case.ts <case folder> <command>
  new <process folder> "<how it begins>" "<Name>=<what they are>" …
                             begin; the folder holds source.md, and if there are any answers.json and plan.json
  from "<Name>" "<their words>"     a message came (- reads it from the input)
  join "<Name>=<what they are>" …   somebody new takes part
  send <draft> ["<your text>"] ["why:<words>"]   you sent it, as it stands or in your words
  drop <draft> ["<why>"]            it is not sent
  answer <question> "<words>"       your answer to the agent
  tell "<words>"                    something the agent should know
  close, keep "<why>"               the case is over, or it is not
  show                              what is to do; the agent looks at the case if its time has come
Each command also writes page.html. The folder holds everything that was said: keep it private.`;

const [dir = "help", command = "show", ...args] = process.argv.slice(2);
if (dir === "help") {
  console.log(HELP);
  process.exit(0);
}
const home = resolve(dir);
const now = () => (process.env.NOW ? Date.parse(process.env.NOW) : Date.now());
const file = (name: string) => join(home, name);
const read = (path: string) => readFileSync(path, "utf8");
const optional = (path: string) => (existsSync(path) ? JSON.parse(read(path)) : undefined);
const named = (xs: string[]) => {
  const bad = xs.find((x) => !/^[^=]+=.+/.test(x));
  if (!xs.length || bad)
    throw new Error(`give people as "<Name>=<what they are>"${bad ? `, not "${bad}"` : ""}`);
  return Object.fromEntries(
    xs.map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]),
  );
};

function entry(log: Entry[]): Entry | undefined {
  const [id, ...rest] = args as [string, ...string[]];
  const why = rest.find((x) => x.startsWith("why:"))?.slice(4);
  const words = rest.filter((x) => !x.startsWith("why:")).join(" ");
  switch (command) {
    case "from":
      return act(log, now(), {
        kind: "from",
        from: id,
        text: words === "-" ? readFileSync(0, "utf8") : words,
      });
    case "join":
      return act(log, now(), { kind: "joined", people: named(args) });
    case "send":
      return act(log, now(), { kind: "send", draft: id, text: words, why });
    case "drop":
      return act(log, now(), { kind: "drop", draft: id, why: why ?? words });
    case "answer":
      return act(log, now(), { kind: "answer", question: id, text: words });
    case "tell":
      return act(log, now(), { kind: "tell", text: args.join(" ") });
    case "close":
      return act(log, now(), { kind: "close" });
    case "keep":
      return act(log, now(), { kind: "keep", text: args.join(" ") });
    case "show":
      return;
    default:
      throw new Error(HELP);
  }
}

try {
  if (command === "new") {
    if (existsSync(file("log.json"))) throw new Error("there is a case in this folder already");
    const [from, begins, ...people] = args as [string, string, ...string[]];
    if (!from || !begins) throw new Error(HELP);
    const start = { at: now(), kind: "start", text: begins, people: named(people) };
    // The case keeps the process as it was when it began.
    const process_ = {
      source: read(join(resolve(from), "source.md")),
      answers: optional(join(resolve(from), "answers.json")) ?? [],
      plan: optional(join(resolve(from), "plan.json")),
    };
    mkdirSync(home, { recursive: true });
    writeFileSync(file("process.json"), JSON.stringify(process_, null, 1));
    save([start]);
  }
  const c: Case = {
    ...JSON.parse(read(file("process.json"))),
    log: JSON.parse(read(file("log.json"))),
  };
  const e = command === "new" ? undefined : entry(c.log);
  // Written down before the agent is asked: if that fails, nothing said is lost, and `show` asks again.
  if (e) {
    c.log.push(e);
    save(c.log);
  }
  if (isDue(stateOf(c.log), now())) {
    const q = question(c, now());
    const r = await ask({ label: "case", ...q });
    c.log.push(turned(c, r, now(), spent.usd));
    save(c.log);
  }
  writeFileSync(file("page.html"), pageHtml(c, now()));
  console.log(pageText(c, now()));
  process.exit(0);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

function save(log: Entry[]) {
  writeFileSync(file("log.new"), `${JSON.stringify(log, null, 1)}\n`);
  renameSync(file("log.new"), file("log.json"));
}
