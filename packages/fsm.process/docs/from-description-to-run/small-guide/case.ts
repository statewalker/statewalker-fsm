// The guide for one real case, by hand: nothing is sent and no mailbox is read. The lead pastes in what came, copies out
// what they send. Run it with run.mjs; `node run.mjs case.ts help` says how.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { check, read, write } from "./agents.ts";
import { type Json, openGuide } from "./guide.ts";
import { pageHtml, pageOf, pageText } from "./page.ts";
import { checkPlan } from "./plan.ts";

const HELP = `node run.mjs case.ts <folder> <command>
  new <plan.json> "<Name>=<role>[,<role>]" …   begin a case
  join "<Name>=<role>"                         somebody new takes part
  from "<Name>" "<their words>"                a message came (or - to read it from the input)
  show                                         what is to do; also written to page.html
  send <draft> ["<your text>"]                 you sent it, as it stands or in your words
  drop <draft> ["<why>"]                       it is not sent
  settle <question> [fact=value …] ["tell:<Name or role>=<words>"] ["why:<words>"]
  close <question>, keep <question>            the answer to "Close the case?"`;
const [dir = "help", command = "show", ...args] = process.argv.slice(2);
if (dir === "help") {
  console.log(HELP);
  process.exit(0);
}
const home = resolve(dir);
const named = (xs: string[]) =>
  Object.fromEntries(
    xs.map((x) => {
      const [who, roles = ""] = x.split("=");
      return [who, { roles: roles.split(",").filter(Boolean) }];
    }),
  );
const event = (): Json => {
  const [id, ...rest] = args;
  switch (command) {
    case "new": {
      const plan = JSON.parse(readFileSync(resolve(id as string), "utf8"));
      const bad = checkPlan(plan);
      if (bad.length) throw new Error(`the plan is not ready:\n${bad.join("\n")}`);
      const cast = named(rest);
      const empty = plan.roles.filter(
        (r: Json) => !Object.values(cast).some((c) => c.roles.includes(r.id)),
      );
      if (empty.length)
        throw new Error(`nobody has the role ${empty.map((r: Json) => r.id).join(", ")}`);
      return { kind: "start", plan, cast };
    }
    case "join":
      return { kind: "joined", cast: named(args) };
    case "from":
      return {
        kind: "message",
        from: id,
        text: rest[0] === "-" ? readFileSync(0, "utf8") : rest.join(" "),
      };
    case "send":
    case "drop":
      return {
        kind: "lead",
        from: "the lead",
        act: {
          do: command,
          draft: id,
          ...(command === "send" ? { text: rest[0] } : { why: rest[0] }),
        },
      };
    case "close":
    case "keep":
      return { kind: "lead", from: "the lead", act: { do: command, desk: id } };
    case "settle":
      return {
        kind: "lead",
        from: "the lead",
        act: {
          do: "settle",
          desk: id,
          why: rest.find((x) => x.startsWith("why:"))?.slice(4),
          lines: rest
            .filter((x) => !x.startsWith("why:"))
            .map((x) => {
              const at = x.indexOf("=");
              const [k, v] = [x.slice(0, at), x.slice(at + 1)];
              return k.startsWith("tell:")
                ? { kind: "tell", to: k.slice(5), what: v }
                : k.startsWith("move:")
                  ? { kind: "move", line: k.slice(5), stage: v }
                  : { kind: "fact", fact: k, value: v };
            }),
        },
      };
    case "show":
      return;
    default:
      throw new Error(HELP);
  }
};
const e = event();
const idFile = join(home, "case.id");
if (command === "new" && existsSync(idFile))
  throw new Error("there is a case in this folder already");
mkdirSync(home, { recursive: true });
const now = () => Date.now();
const ownFile = join(home, "program.json");
const g = await openGuide({
  bundles: existsSync(ownFile) ? JSON.parse(readFileSync(ownFile, "utf8")) : undefined,
  files: new NodeFilesApi({ rootDir: home }),
  now,
  id: existsSync(idFile) ? readFileSync(idFile, "utf8") : undefined,
  act: (op, x, r) =>
    op === "read"
      ? read(r, x.n)
      : op === "write"
        ? write(r, x.draft, now())
        : op === "check"
          ? check(r, x.draft, now())
          : Promise.resolve({ at: now() }),
});
writeFileSync(idFile, g.id);
if (!existsSync(ownFile)) writeFileSync(ownFile, JSON.stringify(g.bundles));
if (e) {
  const before = await g.records();
  if (e.kind === "message" && !before.cast[e.from])
    throw new Error(`${e.from} does not take part yet: join "${e.from}=<role>"`);
  if (e.act?.draft && !before.drafts[e.act.draft])
    throw new Error(`there is no draft ${e.act.draft}`);
  if (e.act?.desk && !before.desk[e.act.desk])
    throw new Error(`there is no question ${e.act.desk}`);
  await g.handle(e);
}
await g.tick();
// Drafts wait a minute for what belongs with them; here that minute is waited for, once.
if (g.wake() <= now() + 61_000) {
  await new Promise((r) => setTimeout(r, Math.max(0, g.wake() - now()) + 50));
  await g.tick();
}
const r = await g.records();
writeFileSync(join(home, "page.html"), pageHtml(r, now()));
console.log(g.closed() ? "The case is closed." : pageText(pageOf(r, now())));
g.stop();
process.exit(0);
