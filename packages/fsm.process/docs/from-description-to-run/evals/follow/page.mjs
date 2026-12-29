#!/usr/bin/env node
// page.mjs <run> [cut] [side]: one page of all cases, made by code from a side's reports: each case's state, who owes
// what, what is late, where it left the process, and the artefact behind each statement. Writes results/<run>/cases-<cut>.html.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ACTIONS, ITEMS } from "../from-artefacts/report.mjs";
import { CUTS } from "./cuts.mjs";

const here = import.meta.dirname;
const [run, cut = "T3", side = "facts"] = process.argv.slice(2);
const read = (f) => JSON.parse(readFileSync(join(here, f), "utf8"));
const { cases, facts, links } = read(`results/${run}/facts.json`);
const reports = read(`results/${run}/${side}.json`)[cut];
const artefacts = new Map(read("../from-artefacts/material/running.json").map((a) => [a.id, a]));
const T = CUTS[cut];
const e = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const ROLE = {
  manager: "Hiring manager",
  it: "IT",
  facilities: "Facilities",
  payroll: "Payroll",
  peopleOps: "People Ops",
  headOfPeople: "Head of People",
  buddy: "Buddy",
  newHire: "New colleague",
  head: "Department head",
  financeDirector: "Finance Director",
  buyer: "Buyer",
  supplier: "Supplier",
  accountsPayable: "Accounts Payable",
};
const used = new Set();
const cite = (ids) =>
  (ids ?? [])
    .filter((id) => artefacts.has(id))
    .map((id) => {
      used.add(id);
      const a = artefacts.get(id);
      return `<a href="#${id}" title="${e(`${a.at.slice(0, 10)} ${a.from}: ${a.subject}`)}">${id}</a>`;
    })
    .join(" ");
const next = (c, w) => {
  const [who, what] = ACTIONS[c.kind][w.action];
  return `<li${w.late ? ' class="late"' : ""}><b>${ROLE[who] ?? who}</b>: ${e(what)}${w.due ? `, by ${w.due}` : ""}${w.late ? " <strong>late</strong>" : ""}</li>`;
};
function row(c) {
  const r = reports[c.id];
  const mine = facts.filter((f) => f.case === c.id && f.reported < T);
  const last = mine.at(-1);
  const done = r.items.filter((i) => i.state === "done");
  const assumed = done.filter((i) => i.basis === "assumed");
  const items = r.items.map(
    (i) =>
      `<li class="${i.state}">${e(ITEMS[c.kind][i.item])}: <b>${{ done: i.basis === "assumed" ? "assumed, nothing shows it" : "done", open: "open", notNeeded: "not needed" }[i.state]}</b> ${i.date} ${cite(i.evidence)}</li>`,
  );
  return `<tr class="${r.status}"><td><b>${e(c.name)}</b><br><small>${e(c.more)}</small></td>
<td><span class="tag ${r.status}">${r.status}</span><br>${done.length} of ${r.items.filter((i) => i.state !== "notNeeded").length} done${assumed.length ? `, ${assumed.length} assumed` : ""}<br><small>last news ${last?.happened ?? ""} ${cite([last?.artefact])}</small></td>
<td><ul>${r.waitingFor.map((w) => next(c, w)).join("") || "<li>nobody</li>"}</ul></td>
<td><ul>${r.deviations.map((d) => `<li>${e(d.what)} ${cite(d.evidence)}</li>`).join("")}</ul></td></tr>
<tr class="more"><td colspan="4"><details><summary>What is behind it: ${mine.length} facts from ${Object.values(links).filter((x) => x.includes(c.id)).length} artefacts</summary><ul>${items.join("")}</ul><ol>${mine.map((f) => `<li>${f.happened} ${e(f.what)} <q>${e(f.quote)}</q> ${cite([f.artefact])}${f.standing === "new" ? "" : ` <i>${f.standing}</i>`}</li>`).join("")}</ol></details></td></tr>`;
}
const shown = cases.filter((c) => reports[c.id]);
const lateness = (c) => reports[c.id].waitingFor.filter((w) => w.late).length;
const rank = (c) =>
  (reports[c.id].status === "running" ? 0 : 1000) -
  lateness(c) * 10 -
  reports[c.id].deviations.length;
const tables = ["purchase", "onboarding"].map((kind) => {
  const rows = shown.filter((c) => c.kind === kind).sort((a, b) => rank(a) - rank(b));
  return `<h2>${kind === "purchase" ? "Purchases" : "New colleagues"}: ${rows.length}</h2><table><thead><tr><th>Case</th><th>State</th><th>Who owes what now</th><th>Left the process</th></tr></thead><tbody>${rows.map(row).join("\n")}</tbody></table>`;
});
const running = shown.filter((c) => reports[c.id].status === "running");
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>All cases on ${T.slice(0, 10)}</title>
<style>body{font:15px/1.45 system-ui;margin:2rem auto;max-width:75rem;padding:0 1rem;color:#1b1b1b;background:#fff}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;padding:.5rem;border-top:1px solid #ccc}tr.more td{border:0;padding-top:0}td:nth-child(1){width:20%}td:nth-child(2){width:15%}ul,ol{margin:0;padding-left:1.1rem}.late{color:#a11}.tag{padding:0 .4rem;border-radius:.3rem;background:#ddd}.tag.running{background:#cfe3ff}.tag.finished{background:#cdeccd}small,q{color:#555}pre{white-space:pre-wrap;background:#f5f5f5;padding:.6rem}</style>
<h1>All cases on ${T.replace("T", ", ")}</h1><p>${running.length} running, ${shown.length - running.length} over. ${running.filter(lateness).length} wait for something that is late. Made by code from ${artefacts.size} artefacts' facts; invented data.</p>
${tables.join("\n")}
<h2>The artefacts named above</h2>
${[...used]
  .sort()
  .map((id) => {
    const a = artefacts.get(id);
    return `<details id="${id}"><summary>${id}, ${a.at.replace("T", " ")}, ${e(a.kind)}, ${e(a.from)}: ${e(a.subject)}</summary><pre>${e(a.body)}${a.attachment ? `\n\n[attachment]\n${e(a.attachment)}` : ""}</pre></details>`;
  })
  .join("\n")}
<script>addEventListener("hashchange",()=>{const d=document.getElementById(location.hash.slice(1));if(d)d.open=true})</script></html>`;
writeFileSync(join(here, "results", run, `cases-${cut}.html`), html);
console.log(`cases-${cut}.html: ${shown.length} cases, ${Math.round(html.length / 1024)} kB`);
