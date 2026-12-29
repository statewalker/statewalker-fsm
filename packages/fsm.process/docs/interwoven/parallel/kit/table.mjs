// table.mjs <folder>: from the library alone, without running it: each shared fact, who writes it, which processes react to it
// with which event from which states; and what looks forgotten. `table(folder)` gives the same as data.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { readParallel } from "./library.mjs";

const strings = (s) => [...s.matchAll(/"([^"\\]*)"/g)].map((m) => m[1]);
const uniq = (l) => [...new Set(l)];
/** The top-level names of a source file with their text. */
function tops(text) {
  const at = [...text.matchAll(/^(?:export )?(?:async )?(?:function|const) (\w+)/gm)];
  return Object.fromEntries(at.map((m, i) => [m[1], text.slice(m.index, at[i + 1]?.index).replace(/^(?:export )?const \w+ = /, "").replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "")]));
}
/** The text of a name, with that of every top-level name it uses. */
function whole(all, name, seen = new Set()) {
  if (seen.has(name) || !(name in all)) return "";
  seen.add(name);
  if (!Object.hasOwn(all, name)) return ""; // a word such as "constructor"
  return [all[name], ...uniq(all[name].match(/[A-Za-z_]\w*/g) ?? []).map((w) => whole(all, w, seen))].join("\n");
}
export async function table(folder) {
  const files = readParallel(folder);
  const home = join(import.meta.dirname, "../.table");
  mkdirSync(home, { recursive: true });
  const dir = mkdtempSync(join(home, "t-"));
  const api = pathToFileURL(join(import.meta.dirname, "../../../../src/definitions/trigger-api.ts")).href;
  try {
    for (const [f, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      writeFileSync(join(dir, f), text.replace("@statewalker/fsm.process/triggers", api));
    }
    const processes = uniq(Object.keys(files).map((f) => f.split("/")[0]));
    const conditions = tops(files[`${processes[0]}/lib/conditions.ts`]);
    const asked = Object.keys(conditions).filter((k) => /holds|memberLeft|watch|Is\(/.test(conditions[k])); // names of conditions
    const reacts = []; // { process, state, event, to, condition, watch }
    const writes = []; // { process, state, file, is }
    const waiting = {}; // process -> its states that wait for more than the answer to their own call
    for (const p of processes) {
      const chart = JSON.parse(files[`${p}/process.fsm.json`]);
      const leaves = [];
      (function walk(s, above) {
        const all = [...(s.transitions ?? []).map((t) => ({ t })), ...above];
        for (const c of s.states ?? []) (c.states ? walk(c, all) : leaves.push({ key: c.key, ways: [...(s.transitions ?? []), ...above.map((x) => x.t)] }), 0);
      })(chart, []);
      const of = (kind) => Object.entries(files).filter(([f]) => f.startsWith(`${p}/${kind}/`));
      const text = Object.assign({}, ...of("triggers").map(([, t]) => tops(t)));
      const trigger = Object.assign({}, ...(await Promise.all(of("triggers").map(([f]) => import(pathToFileURL(join(dir, f)).href)))));
      waiting[p] = [];
      for (const { key, ways } of leaves) {
        const rules = trigger[key]?.rules ?? [];
        if (rules.some(([, c]) => c.watch.some((w) => /^(shared:|clock)/.test(w)) && !c.watch.some((w) => w.startsWith("job:"))) && !/^\s*first\(\["noted"|^noted$/.test(text[key])) waiting[p].push(key);
        for (const [event, c] of rules) {
          const line = whole(text, key).match(new RegExp(`\\["${event}",\\s*(.*)`))?.[1] ?? "";
          const condition = (line.match(/[A-Za-z_]\w*/g) ?? []).find((w) => asked.includes(w));
          const to = ways.find(([from, e]) => (from === key || from === "*") && e === event) ?? ways.find(([, e]) => e === event);
          reacts.push({ process: p, state: key, event, to: to?.[2], condition, watch: uniq(c.watch.filter((w) => w.startsWith("shared:")).map((w) => w.slice(8, -5))) });
        }
      }
      const exported = (JSON.parse(files[`${p}/process.json`]).exports?.shared ?? []).map((x) => x.path.replace(".json", ""));
      const handlers = Object.assign({}, ...of("handlers").map(([, t]) => tops(t)));
      for (const name of Object.keys(handlers).filter((k) => trigger[k] || /^export/m.test(k) || findState(chart, k))) {
        const body = whole(handlers, name);
        for (const file of exported) if (strings(body).includes(file)) writes.push({ process: p, state: name, file, is: uniq([...body.matchAll(/\bis: "(\w+)"/g)].map((m) => m[1])), end: /\bis: (end|ctx\.variables\.end)/.test(body) });
      }
      for (const w of writes.filter((x) => x.process === p && x.end)) w.is = uniq([...w.is, ...[...Object.values(text).join("\n").matchAll(/as\("(\w+)"/g)].map((m) => m[1]), ...[...Object.values(conditions).join("\n").matchAll(/end: [^,}]*/g)].flatMap((m) => strings(m[0]))]);
    }
    const fileNames = uniq([...writes.map((w) => w.file), ...reacts.flatMap((r) => r.watch)]).sort();
    const all = Object.entries(conditions).map(([, t]) => t).join("\n") + Object.keys(files).filter((f) => f.includes("/triggers/")).map((f) => files[f]).join("\n");
    const isRead = new Set([...all.matchAll(/\bis\b\)?\s*===\s*"(\w+)"|case "(\w+)"|\bis !== "(\w+)"/g)].flatMap((m) => m.slice(1).filter(Boolean)));
    for (const m of all.matchAll(/(\w+(?:Is|That))\((?:d, )?((?:"\w+"(?:, )?)+)|(\[(?:"\w+"(?:, )?)+\])\.includes/g)) for (const s of strings(m[2] ?? m[3])) isRead.add(s);
    const isWritten = new Set(writes.flatMap((w) => w.is));
    const handlerText = Object.keys(files).filter((f) => f.includes("/handlers/")).map((f) => files[f]).join("\n");
    const forgotten = [];
    for (const f of fileNames) {
      if (!reacts.some((r) => r.watch.includes(f))) forgotten.push(`nobody reads ${f}`);
      if (!writes.some((w) => w.file === f)) forgotten.push(`nobody writes ${f}`);
    }
    for (const s of isWritten) if (!isRead.has(s) && !new RegExp(`\\.is === "${s}"|, "${s}", `).test(handlerText)) forgotten.push(`nobody asks for "${s}"`);
    for (const s of isRead) if (!isWritten.has(s) && !strings(handlerText).includes(s)) forgotten.push(`nobody says "${s}"`);
    // a word of a fact (a property) that is written and never read, by its name
    const own = Object.keys(files).filter((f) => f.includes("/lib/") && !f.endsWith("facts.ts")).map((f) => files[f]).join("\n") + Object.keys(files).filter((f) => f.includes("/triggers/")).map((f) => files[f]).join("\n");
    for (const [f, text] of Object.entries(files).filter(([f]) => f.includes("/handlers/")))
      for (const m of text.matchAll(/\.\.\.\w+, (\w+)(?=[:, ])/g)) if (!new RegExp(`[.?{ ]${m[1]}\\b`).test(own) && !new RegExp(`[.?]${m[1]}\\b`).test(handlerText)) forgotten.push(`${f.split("/")[0]} writes "${m[1]}" and nobody reads it`);
    for (const c of asked.filter((k) => new RegExp(`export (const|function) ${k}\\b`).test(files[`${processes[0]}/lib/conditions.ts`])))
      if (!reacts.some((r) => r.condition === c) && !Object.entries(conditions).some(([k, t]) => k !== c && new RegExp(`\\b${c}\\b`).test(t)) && !new RegExp(`\\b${c}\\b`).test(Object.keys(files).filter((f) => f.includes("/triggers/")).map((f) => files[f].replace(/import[^;]*;/g, "")).join(""))) forgotten.push(`nobody uses the condition ${c}`);
    for (const r of reacts) if (r.to === undefined) forgotten.push(`${r.process}/${r.state} names "${r.event}", which its chart does not take there`);
    const untaken = [];
    for (const p of processes)
      for (const c of uniq(reacts.filter((r) => r.process === p && r.condition && r.watch.length).map((r) => r.condition))) {
        const not = waiting[p].filter((s) => !reacts.some((r) => r.process === p && r.state === s && r.condition === c));
        for (const s of not) untaken.push(`${p}/${s} does not take ${c}`);
      }
    return { files: fileNames, writes, reacts, forgotten: uniq(forgotten), untaken };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const findState = (s, k) => s.key === k || (s.states ?? []).some((c) => findState(c, k));
if (process.argv[1] === import.meta.filename) {
  const t = await table(process.argv[2]);
  console.log("| shared fact | written by | question | who reacts: event, from → to |\n| --- | --- | --- | --- |");
  for (const f of t.files) {
    const by = uniq(t.writes.filter((w) => w.file === f).map((w) => `${w.process} (${w.state}${w.is.length ? `: ${w.is.join(", ")}` : ""})`)).join("; ") || "**nobody**";
    const here = t.reacts.filter((r) => r.watch.includes(f));
    const names = uniq(here.map((r) => r.condition ?? "(its own)"));
    names.forEach((c, i) => {
      const who = {};
      for (const r of here.filter((x) => (x.condition ?? "(its own)") === c)) ((who[`${r.process} **${r.event}**`] ??= {})[r.to || "end"] ??= []).push(r.state);
      console.log(`| ${i ? "" : f} | ${i ? "" : by} | ${c} | ${Object.entries(who).map(([k, v]) => `${k} ${Object.entries(v).map(([to, from]) => `${from.join(", ")} → ${to}`).join("; ")}`).join(" · ")} |`);
    });
  }
  console.log(`\n**Looks forgotten** (${t.forgotten.length})\n${t.forgotten.map((x) => `- ${x}`).join("\n")}\n\n**Waiting states that do not take an event which another state of the same process takes** (${t.untaken.length} pairs)\n${Object.entries(Object.groupBy(t.untaken, (x) => x.replace(/^(\w+)\/\w+ does not take (\w+)$/, "$1, $2"))).map(([k, l]) => `- ${k}: not in ${l.map((x) => x.match(/\/(\w+)/)[1]).join(", ")}`).join("\n")}`);
}
