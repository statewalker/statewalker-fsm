// node src/build.mjs: writes processes/ (the F1 library) from src/. The root Fractal, and the refinement process
// Part copied per depth as Part1..Part<MAX> (the engine refuses a spawn cycle, B3: Part cannot spawn itself, so the
// same definition is instantiated once per level; the deepest has no sub-parts). Each process gets its own copy of
// lib/ (validator P6: no imports outside the process) and lib/tools.json, the host tools the agents run.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, "..", "processes");
const MAX = 3;
const rd = (p) => fs.readFileSync(path.join(here, p), "utf8");
const w = (p, t) => { fs.mkdirSync(path.dirname(path.join(out, p)), { recursive: true }); fs.writeFileSync(path.join(out, p), typeof t === "string" ? t : `${JSON.stringify(t, null, 2)}\n`); };
fs.rmSync(out, { recursive: true, force: true });

const tools = { "tools/f1.ts": rd("lib/f1.ts"), "tools/merge.ts": rd("lib/merge.ts"), "tools/skeleton.mjs": rd("tools/skeleton.mjs"), "tools/harness.mjs": rd("tools/harness.mjs"), "tools/final-check.sh": rd("tools/final-check.sh") };
const V = (name, extra = {}) => ({ name, ...extra });
const opt = (name, extra = {}) => ({ name, required: false, ...extra });
const F = (p, extra = {}) => ({ path: p, ...extra });
const optF = (p, extra = {}) => ({ path: p, required: false, ...extra });
const hostVars = [V("fsmCli"), V("checkScript"), V("skillDir")];
const eventOut = opt("event", { description: "The event you claim; the trigger decides from the files." });

// The stand-ins' shared helpers, inlined (a scripted file's exports must name states, P3).
const standins = (p) => rd(p).replace(/^import \{[^}]*\} from "\.\/common\.ts";$/m, rd("scripted/common.ts").replace(/^export (?!type)/gm, "").replace(/^export type \{ Call \};$/m, ""));
// The deepest level has no sub-parts: its code for them stays, unexported (P3: exports name states).
const SUB = ["Split", "SubSlice", "Sub", "Gather", "Revise"];
const deepest = (t, last) => (last ? t.replace(/\/\/ <sub>[\s\S]*?\/\/ <\/sub>\n/g, "") : t);
/** Every file and variable two or more states of a chart use, declared in its root's cells (D1); the rest dropped (D2). */
function declareCells(chart) {
  const users = new Map();
  for (const s of chart.states) for (const side of ["inputs", "outputs"]) {
    for (const f of (s[side]?.files ?? []).filter((x) => side === "outputs" || x.required !== false)) users.set(`f:${f.path}`, new Set([...(users.get(`f:${f.path}`) ?? []), s.key]));
    for (const v of s[side]?.variables ?? []) users.set(`v:${v.name}`, new Set([...(users.get(`v:${v.name}`) ?? []), s.key]));
    for (const e of s.events && Array.isArray(s.events) ? s.events : []) for (const k of Object.keys(e.set ?? {})) users.set(`v:${k}`, new Set([...(users.get(`v:${k}`) ?? []), s.key]));
  }
  const desc = new Map([...(chart.cells?.files ?? []).map((f) => [`f:${f.path}`, f.description]), ...(chart.cells?.variables ?? []).map((v) => [`v:${v.name}`, v.description])]);
  const shared = [...users].filter(([, u]) => u.size >= 2).map(([k, u]) => [k, desc.get(k) ?? `Shared by ${[...u].join(", ")}.`]);
  chart.cells = { files: shared.filter(([k]) => k.startsWith("f:")).map(([k, d]) => ({ path: k.slice(2), description: d })), variables: shared.filter(([k]) => k.startsWith("v:")).map(([k, d]) => ({ name: k.slice(2), description: d })) };
}
/** An agent's outputs are checked by its trigger (revise, bounded), never by the engine's output check, which would
 * fail the run on one missing file (F1i1/s7: Rough returned no event, and the run ended failed with nothing). */
function agentOutputsOptional(chart) {
  for (const s of chart.states) if (s.agent) for (const side of ["files", "variables"]) for (const o of s.outputs?.[side] ?? []) o.required = false;
}
function lib(name) {
  w(`${name}/lib/f1.ts`, rd("lib/f1.ts"));
  w(`${name}/lib/merge.ts`, rd("lib/merge.ts"));
  w(`${name}/lib/tools.json`, tools);
}

// ---------------- Fractal (the root level) ----------------
{
  const name = "Fractal";
  const roles = ["formalizer", "owner"];
  const chart = {
    key: name,
    description: "Turn a written process into a process library by the fractal loop: draft the whole process coarsely as parts with contracts, check the contracts with code, refine every part in parallel by the same refinement process, revise the contracts the parts cannot keep and refine again the parts whose contracts changed, until no contract changes; then merge, check statically and report.",
    outcome: "out/processes holds the library, out/MAPPING.md and out/RESULT.md its mapping and report, out/logs the checks, the hierarchy and the restarts; the work is copied to the target.",
    roles,
    agent: { tier: "normal", effort: "medium" },
    cells: {
      files: [F("source.md", { description: "The source, copied." }), F("rough.json", { description: "The rough plan: the parts and their contracts." }), F("questions.json", { description: "The questions for the owner." }), F("revision.json", { description: "The last contract revision's decisions." }), F("proposals.json", { description: "This round's contract proposals." })],
      variables: [V("answers", { description: "The owner's answers." }), V("round", { description: "The refinement round." }), V("lastRough", { description: "The rough plan the last round refined." }), V("items", { description: "One item per part." }), V("faultReasons", { description: "The final check's faults by part." }), V("restarts", { description: "Every restart: level, who asked, what changed, why." }), V("stateToPart", { description: "Each state's part." }), V("verifyRounds", { description: "Final-check rounds." })],
    },
    transitions: [
      ["", "*", "Setup"],
      ["Setup", "ready", "Questions"],
      ["Questions", "ask", "Ask"], ["Questions", "clear", "Rough"], ["Questions", "revise", "Questions"], ["Questions", "checkFailed", "Rough"], ["Questions", "failed", "Rough"], ["Questions", "timedOut", "Rough"],
      ["Ask", "answered", "Rough"], ["Ask", "declined", "Rough"],
      ["Rough", "drafted", "Slice"], ["Rough", "revise", "Rough"], ["Rough", "checkFailed", ""], ["Rough", "failed", ""], ["Rough", "timedOut", ""],
      ["Slice", "sliced", "Refine"],
      ["Refine", "joined", "Gather"], ["Refine", "childFailed", "Gather"],
      ["Gather", "contractChange", "Revise"], ["Gather", "converged", "Merge"],
      ["Revise", "revised", "Slice"], ["Revise", "revise", "Revise"], ["Revise", "checkFailed", "Merge"], ["Revise", "failed", "Merge"], ["Revise", "timedOut", "Merge"],
      ["Merge", "merged", "Check"],
      ["Check", "checked", "Verify"], ["Check", "revise", "Check"], ["Check", "checkFailed", "Report"], ["Check", "failed", "Report"], ["Check", "timedOut", "Report"],
      ["Verify", "fault", "Slice"], ["Verify", "verified", "Report"],
      ["Report", "reported", "Done"], ["Report", "revise", "Report"], ["Report", "checkFailed", ""], ["Report", "failed", ""], ["Report", "timedOut", ""],
      ["Done", "formalized", ""], ["Done", "unverified", ""],
    ],
    states: [
      { key: "Setup", description: "Write the host tools the agents run into the folder.", outcome: "tools/ holds the skeleton check, the part harness and the final check; ready is true.", outputs: { files: [F("tools/f1.ts"), F("tools/merge.ts"), F("tools/skeleton.mjs"), F("tools/harness.mjs"), F("tools/final-check.sh")], variables: [V("ready")] }, events: { ready: "The handler wrote the tools." } },
      { key: "Questions", roles: ["formalizer"], timeout: "15m", description: "Copy the source and list the questions only its owner can settle: those whose answer changes a route, an end or a contract.", outcome: "source.md holds the source; questions.json lists the open questions (none for a clear source), each with a recommended answer; questionText shows them one per line.", agent: { tools: ["Read", "Write", "Bash"] }, inputs: { variables: [V("source")] }, outputs: { files: [F("source.md"), F("questions.json")], variables: [eventOut, opt("questionText", { schema: { type: "string" } })] }, events: { ask: "The check found open questions.", clear: "The check found no open question.", revise: "The check found the questions failing its check.", checkFailed: "The check found the questions failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
      { key: "Ask", roles: ["owner"], description: "Ask the process's owner the open questions.", outcome: "answers holds the owner's answers, or says the owner declined (the recommended answers hold).", inputs: { variables: [V("questionText")] }, outputs: { variables: [opt("answers")] },
        asks: { ask: { kind: "questions", addressee: { roles: ["owner"] }, message: "Answer the open questions about the process, one line per id (q1: …):\n${vars.questionText}", schema: { type: "object", properties: { answers: { type: "string", minLength: 1, description: "One line per question id: `q1: <answer>`; an id left out takes its recommended answer." } }, required: ["answers"] } } },
        events: [
          { event: "answered", description: "The owner answered the questions.", when: 'forms.ask.status == "answered"', set: { answers: "forms.ask.value.answers" } },
          { event: "declined", description: "The owner declined the form.", when: 'forms.ask.status == "declined"', set: { answers: '"(declined: take each recommended answer)"' } },
        ] },
      { key: "Rough", roles: ["formalizer"], timeout: "30m", description: "Draft the whole process at its coarsest level: its parts, each with its contract (inputs, outputs, exits), the routes between them and the ends; check the contracts with code.", outcome: "rough.json lists the parts with purposes, outcomes, source lines, roles, inputs, outputs and exits, the crossing variables with types, the transitions and the ends; logs/skeleton/summary.txt says skeleton: ok.", agent: { tier: "big", effort: "high", tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("source.md"), F("questions.json")], variables: [opt("answers"), ...hostVars] }, outputs: { files: [F("rough.json"), F("logs/skeleton/summary.txt"), optF("logs/skeleton/**")], variables: [eventOut] }, events: { drafted: "The rough plan passed the contract check.", revise: "The check found the rough plan failing its check.", checkFailed: "The check found the rough plan failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
      { key: "Slice", description: "Cut one item per part: its contract as its fixed boundary, its context and the source; mark the parts to refine this round.", outcome: "items lists every part, those to refine this round marked redo with the reason; round is raised.", inputs: { files: [F("rough.json"), F("source.md"), optF("revision.json")], variables: [opt("lastRough"), opt("faultReasons"), opt("round"), opt("maxDepth"), opt("restarts")] }, outputs: { variables: [V("items"), V("round"), V("lastRough"), V("faultReasons", { required: false }), opt("restarts")] }, events: { sliced: "The handler cut the parts." } },
      { key: "Refine", description: "Refine the parts marked redo in parallel, one Part1 child per part, keyed by part and round; the others keep their last fragment.", outcome: "Every child of this round is done: parts/<id>.json holds its fragment, proposals/<id>.json its contract proposal when it made one.", inputs: { variables: [V("items"), V("round")] }, outputs: { variables: [opt("refineKeys")] },
        spawns: ["Part1"],
        spawn: { forEach: "vars.items", key: 'item.id + "-r" + string(vars.round)', process: "Part1", skipIf: "!item.redo", into: "refineKeys",
          parameters: { id: "item.id", contract: "item.contract", files: "item.files", reason: "item.reason", previous: "item.previous", round: "vars.round", depth: "1", maxDepth: "params.maxDepth", maxRounds: "params.maxRounds", fsmCli: "params.fsmCli", checkScript: "params.checkScript", skillDir: "params.skillDir" } },
        events: [{ event: "joined", description: "The join found every child of the round ended.", when: 'children.all(c, c.status == "done")' }] },
      { key: "Gather", description: "Collect this round's contract proposals; each is a restart request, logged with who asked, what and why.", outcome: "proposals.json lists the round's proposals; restarts logs them; decision is change (to Revise, within the round limit) or converged.", inputs: { variables: [V("items"), V("round"), opt("restarts"), opt("revisions"), opt("maxRounds")] }, outputs: { files: [F("proposals.json")], variables: [V("decision"), opt("proposals"), opt("restarts"), opt("revisions")] }, events: { contractChange: "The handler found a contract proposal within the round limit.", converged: "The handler found no contract to change." } },
      { key: "Revise", roles: ["formalizer"], timeout: "30m", description: "Decide each part's contract proposal: accept it, changing every contract it touches, or reject it with the reason; check the contracts with code.", outcome: "rough.json holds the revised contracts; revision.json each decision with the parts it changed; logs/skeleton/summary.txt says skeleton: ok.", agent: { tier: "big", effort: "high", tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("rough.json"), F("proposals.json"), F("source.md")], variables: hostVars }, outputs: { files: [F("rough.json"), F("revision.json"), F("logs/skeleton/summary.txt"), optF("logs/skeleton/**")], variables: [eventOut] }, events: { revised: "The revised contracts passed the contract check.", revise: "The check found the revision failing its check.", checkFailed: "The check found the revision failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
      { key: "Merge", description: "Merge the parts' fragments into the library (merge.ts), stub any part left unrefined, flatten the composites that hide no data, and log the hierarchy and the restarts.", outcome: "out/processes holds the library; out/logs/merge.json the seams, declared cells and flattened composites; out/logs/f1.json the levels; out/logs/restarts.json every restart.", inputs: { files: [F("rough.json")], variables: [opt("restarts"), opt("round"), opt("verifyRounds"), opt("mergedFiles")] }, outputs: { files: [F("out/processes/*/process.fsm.json"), F("out/processes/*/process.json"), optF("out/processes/**"), F("out/logs/merge.json"), F("out/logs/f1.json"), F("out/logs/restarts.json"), optF("out/logs/residue.json"), optF("model/events.json")], variables: [V("processes"), V("stateToPart"), V("merged"), opt("mergedFiles")] }, events: { merged: "The handler merged the library." } },
      { key: "Check", roles: ["formalizer"], timeout: "25m", description: "Run the final check script once: validate --strict, check.sh --static --paths, scopes --flows and sequence.", outcome: "out/logs/check/summary.txt holds the static check's output with its static: and paths: lines; out/logs/validate.txt, scopes.txt and sequence.md are written.", agent: { tier: "small", effort: "low", tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("tools/final-check.sh")], variables: [V("fsmCli"), V("checkScript")] }, outputs: { files: [F("out/logs/check/summary.txt"), optF("out/logs/**"), optF("out/paths/**"), optF("out/processes/**")], variables: [eventOut] }, events: { checked: "The check found the summary written.", revise: "The check found no summary.", checkFailed: "The check found no summary a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
      { key: "Verify", description: "Route the final check's errors to the parts owning the states they name, at most twice; record warnings as advisories.", outcome: "verdict is fault (faultReasons names the parts to refine again) or clean or unresolved (residualErrors lists what stays).", inputs: { files: [F("out/logs/check/summary.txt")], variables: [V("stateToPart"), opt("verifyRounds"), opt("advisories")] }, outputs: { variables: [V("verdict"), opt("faultReasons"), opt("verifyRounds"), opt("advisories"), opt("residualErrors")] }, events: { fault: "The handler found errors a part owns.", verified: "The handler found no error left to send back." } },
      { key: "Report", roles: ["formalizer"], timeout: "20m", description: "Write MAPPING.md and RESULT.md (verification, hierarchy, restarts, ambiguities, departures, sequence) and copy the work to the target.", outcome: "out/MAPPING.md maps the source to the chart; out/RESULT.md quotes the final check and lists the hierarchy and every restart; exportedTo names the target.", agent: { tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("source.md"), F("rough.json"), F("questions.json"), F("out/logs/check/summary.txt"), F("out/logs/f1.json"), F("out/logs/restarts.json")], variables: [V("target"), V("checkScript"), opt("answers"), opt("advisories"), opt("residualErrors")] }, outputs: { files: [F("out/MAPPING.md"), F("out/RESULT.md"), optF("out/logs/mapping.txt")], variables: [eventOut, opt("exportedTo")] }, events: { reported: "The report passed its check.", revise: "The check found the report failing its check.", checkFailed: "The check found the report failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
      { key: "Done", description: "End the run: formalized when the final check left no error, else unverified.", outcome: "The library is exported; the end says whether the final check passed.", inputs: { variables: [opt("verdict")] }, events: [
        { event: "unverified", description: "The decision read errors left by the final check.", when: 'has(vars.verdict) && vars.verdict != "clean"' },
        { event: "formalized", description: "The decision read a clean final check.", when: "true" }] },
    ],
  };
  agentOutputsOptional(chart);
  declareCells(chart);
  w(`${name}/process.fsm.json`, chart);
  w(`${name}/process.json`, { name, version: 1, description: chart.description, parameters: { type: "object", properties: {
    source: { type: "string", description: "Host path of the written process." },
    target: { type: "string", description: "Host folder the work is exported to." },
    fsmCli: { type: "string", description: "Host path of the engine's CLI (packages/fsm.process/scripts/cli.mjs)." },
    checkScript: { type: "string", description: "Host path of the skill's scripts/check.sh." },
    skillDir: { type: "string", description: "Host path of the skill's folder (reference/ is read from there)." },
    maxRounds: { type: "integer", default: 2, description: "Contract revisions per level before the proposals left are recorded unresolved." },
    maxDepth: { type: "integer", default: MAX, maximum: MAX, description: "The deepest refinement level (Part<depth>)." },
  }, required: ["source", "target", "fsmCli", "checkScript", "skillDir"] } });
  w(`${name}/handlers/main/fractal.ts`, rd("fractal/handlers.ts"));
  w(`${name}/triggers/fractal.ts`, rd("fractal/triggers.ts"));
  for (const f of fs.readdirSync(path.join(here, "prompts/fractal"))) w(`${name}/prompts/${f}`, rd(`prompts/fractal/${f}`));
  w(`${name}/scripted/fractal.ts`, standins("scripted/fractal.ts"));
  lib(name);
}

// ---------------- Part1..PartMAX (the same refinement process at every level) ----------------
for (let n = 1; n <= MAX; n++) {
  const name = `Part${n}`;
  const next = n < MAX ? `Part${n + 1}` : undefined;
  const roles = ["formalizer", "owner"];
  const draftEvents = { drafted: "The part's draft passed the contract check.", proposes: "The formalizer proposed a change to the part's contract.", asks: "The formalizer listed open questions.", revise: "The check found the draft failing its check.", checkFailed: "The check found the draft failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." };
  const partFiles = [optF("cases.json"), F("phase.json"), F("logs/validate.txt"), F("logs/contract.txt"), optF("subparts.json"), optF("prompts/**"), optF("children/**"), optF("residue.json"), optF("notes.md"), optF("proposal.json"), optF("questions.json"), optF("revision.json")];
  const states = [
    { key: "Prepare", description: "Write the part's files: the source, the plan, its context with its contract, its last fragment on a redo, and the host tools.", outcome: "source.md, rough.json, context.json, previous/ and tools/ are written; given lists them.", inputs: { variables: [V("files"), opt("previous")] }, outputs: { files: [F("source.md"), F("rough.json"), F("context.json"), optF("previous/**"), optF("tools/**")], variables: [V("given")] }, events: { prepared: "The handler wrote the part's files." } },
    { key: "Draft", roles: ["formalizer"], timeout: "30m", description: "Refine this part into its internal states as tables, keeping to its contract; leave the stretches still too coarse as placeholder sub-parts with their own contracts; propose a contract change instead of making one; check the part with code.", outcome: "phase.json holds the part as one composite leaving on exactly its contract's exits; subparts.json each placeholder's contract; logs/validate.txt has no error and logs/contract.txt says contract: ok; or proposal.json asks the parent to change the contract.", agent: { tier: "normal", effort: "high", tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("context.json"), F("source.md"), F("rough.json"), optF("previous/phase.json")], variables: [V("id"), V("depth"), V("reason"), opt("partAnswers"), ...hostVars] }, outputs: { files: partFiles, variables: [eventOut, opt("written", { description: "Every file written, as paths." })] }, events: draftEvents },
    { key: "Ask", roles: ["owner"], description: "Ask the owner the part's open questions.", outcome: "partAnswers holds the owner's answers, or says the owner declined.", inputs: { files: [F("questions.json")] }, outputs: { variables: [opt("partAnswers")] },
      asks: { ask: { kind: "questions", addressee: { roles: ["owner"] }, message: "Answer the open questions of the part ${params.id} (questions.json), one line per id (q1: …).", schema: { type: "object", properties: { answers: { type: "string", minLength: 1, description: "One line per question id: `q1: <answer>`." } }, required: ["answers"] } } },
      events: [
        { event: "answered", description: "The owner answered the questions.", when: 'forms.ask.status == "answered"', set: { partAnswers: "forms.ask.value.answers" } },
        { event: "declined", description: "The owner declined the form.", when: 'forms.ask.status == "declined"', set: { partAnswers: '"(declined: take each recommended answer)"' } },
      ] },
  ];
  const transitions = [
    ["", "*", "Prepare"], ["Prepare", "prepared", "Draft"],
    ["Draft", "proposes", "Publish"], ["Draft", "asks", "Ask"], ["Draft", "revise", "Draft"], ["Draft", "checkFailed", "Assemble"], ["Draft", "failed", ""], ["Draft", "timedOut", ""],
    ["Ask", "answered", "Draft"], ["Ask", "declined", "Draft"],
  ];
  if (next) {
    transitions.push(["Draft", "drafted", "Split"], ["Split", "split", "SubSlice"], ["Split", "leaf", "Assemble"], ["SubSlice", "sliced", "Sub"], ["Sub", "joined", "Gather"], ["Sub", "childFailed", "Gather"],
      ["Gather", "contractChange", "Revise"], ["Gather", "converged", "Assemble"],
      ["Revise", "revised", "SubSlice"], ["Revise", "escalates", "Assemble"], ["Revise", "revise", "Revise"], ["Revise", "checkFailed", "Assemble"], ["Revise", "failed", "Assemble"], ["Revise", "timedOut", "Assemble"]);
    states.push(
      { key: "Split", description: "Decide whether the draft left sub-parts to refine.", outcome: "The part goes on to its sub-parts when phase.json holds placeholders below the depth limit, else to assembly.", inputs: { files: [F("phase.json")], variables: [V("depth"), V("maxDepth")] }, events: { split: "The decision read placeholders in the draft.", leaf: "The decision read no placeholder in the draft." } },
      { key: "SubSlice", description: "Cut one item per sub-part: its contract as its fixed boundary, its context and the source; mark the sub-parts to refine this round.", outcome: "subItems lists every sub-part, those to refine marked redo with the reason; subRound is raised.", inputs: { files: [F("subparts.json"), F("phase.json"), F("context.json"), F("source.md"), F("rough.json"), optF("revision.json")], variables: [V("id"), V("depth"), V("maxDepth"), opt("subRound"), opt("lastSubparts"), opt("restarts")] }, outputs: { variables: [V("subItems"), V("subRound"), V("lastSubparts"), opt("restarts")] }, events: { sliced: "The handler cut the sub-parts." } },
      { key: "Sub", description: `Refine the sub-parts marked redo in parallel, one ${next} child per sub-part (the same refinement process one level down).`, outcome: "Every child of this round is done: parts/<id>.json holds its fragment, proposals/<id>.json its proposal when it made one.", inputs: { variables: [V("subItems"), V("subRound")] }, outputs: { variables: [opt("subKeys")] },
        spawns: [next],
        spawn: { forEach: "vars.subItems", key: 'item.id + "-r" + string(vars.subRound)', process: next, skipIf: "!item.redo", into: "subKeys",
          parameters: { id: "item.id", contract: "item.contract", files: "item.files", reason: "item.reason", previous: "item.previous", round: "vars.subRound", depth: "params.depth + 1", maxDepth: "params.maxDepth", maxRounds: "params.maxRounds", fsmCli: "params.fsmCli", checkScript: "params.checkScript", skillDir: "params.skillDir" } },
        events: [{ event: "joined", description: "The join found every child of the round ended.", when: 'children.all(c, c.status == "done")' }] },
      { key: "Gather", description: "Collect this round's sub-part proposals; each is a restart request at this level, logged.", outcome: "proposals.json lists them; restarts logs them; decision is change (to Revise, within the round limit) or assemble.", inputs: { variables: [V("subItems"), V("subRound"), V("id"), V("depth"), opt("restarts"), opt("revisions"), V("maxRounds")] }, outputs: { files: [F("proposals.json")], variables: [V("decision"), opt("restarts"), opt("revisions")] }, events: { contractChange: "The handler found a sub-part proposal within the round limit.", converged: "The handler found no sub-part contract to change." } },
      { key: "Revise", roles: ["formalizer"], timeout: "30m", description: "Decide each sub-part's contract proposal: accept it inside this part, reject it, or, when it crosses this part's own contract, propose that change to the parent; check the part with code.", outcome: "subparts.json and phase.json hold the revised sub-part contracts and routes; revision.json each decision; or proposal.json asks the parent to change this part's contract.", agent: { tier: "normal", effort: "high", tools: ["Read", "Write", "Bash"] }, inputs: { files: [F("context.json"), F("phase.json"), F("subparts.json"), F("proposals.json"), F("source.md")], variables: [V("id"), ...hostVars] }, outputs: { files: partFiles, variables: [eventOut, opt("written")] }, events: { revised: "The revision passed the contract check.", escalates: "The formalizer proposed a change to the part's own contract.", revise: "The check found the revision failing its check.", checkFailed: "The check found the revision failing a third time.", failed: "The work failed.", timedOut: "The work ran out of time." } },
    );
  } else transitions.push(["Draft", "drafted", "Assemble"]);
  transitions.push(["Assemble", "assembled", "Publish"], ["Publish", "refined", ""], ["Publish", "proposed", ""]);
  states.push(
    { key: "Assemble", description: "Inline each refined sub-part into the draft and collect the files, departures, notes, levels and restarts of the whole part.", outcome: "fragment holds the part as one composite with its sub-parts inlined, every prompt and child process, the levels reached and the restarts below.", inputs: { files: [F("phase.json"), optF("subparts.json"), optF("residue.json"), optF("notes.md")], variables: [V("id"), V("depth"), V("round"), opt("written"), opt("restarts"), opt("draftFailed")] }, outputs: { variables: [V("fragment")] }, events: { assembled: "The handler assembled the part." } },
    { key: "Publish", description: "Publish the part's fragment to the run's shared data, and its contract proposal when it made one.", outcome: "parts/<id>.json holds the fragment; proposals/<id>.json the proposal, when the part proposed one.", inputs: { files: [optF("proposal.json")], variables: [V("id"), V("round"), V("depth"), opt("fragment"), opt("written"), opt("restarts"), opt("revisions")] }, outputs: { variables: [V("published")] }, events: { refined: "The handler published the refined part.", proposed: "The handler published the part with its contract proposal." } },
  );
  const chart = {
    key: name,
    description: `Refine one part of the process at depth ${n}, keeping to its contract: draft its states, refine its coarse stretches as sub-parts in parallel${next ? ` (${next})` : " (none: the deepest level)"}, revise their contracts when they cannot keep them, and propose a change of its own contract to the parent instead of making one.`,
    outcome: "parts/<id>.json in the run's shared data holds the part's fragment; the part ended refined, or proposed with proposals/<id>.json.",
    roles,
    agent: { tier: "normal", effort: "high" },
    cells: { files: [F("phase.json", { description: "The part as one composite." }), F("subparts.json", { description: "The sub-parts' contracts." }), F("context.json", { description: "The part's contract and context." })], variables: [V("restarts", { description: "The restarts at and below this level." })] },
    transitions,
    states,
  };
  agentOutputsOptional(chart);
  declareCells(chart);
  w(`${name}/process.fsm.json`, chart);
  w(`${name}/process.json`, { name, version: 1, description: chart.description, parameters: { type: "object", properties: {
    id: { type: "string", description: "The part's id: its fragment is parts/<id>.json." },
    contract: { type: "object", description: "The part's contract: purpose, outcome, source lines, roles, inputs, outputs, exits." },
    files: { type: "object", description: "The files the part works from, { path: text }." },
    reason: { type: "string", description: "Why the part is refined again (\"\" the first time)." },
    previous: { type: "object", description: "The part's last fragment on a redo, { files }, else {}." },
    round: { type: "integer", description: "The parent's refinement round." },
    depth: { type: "integer", description: "This level's depth (1 below the root)." },
    maxDepth: { type: "integer", description: "The deepest level." },
    maxRounds: { type: "integer", description: "Contract revisions per level." },
    fsmCli: { type: "string" }, checkScript: { type: "string" }, skillDir: { type: "string" },
  }, required: ["id", "contract", "files", "reason", "previous", "round", "depth", "maxDepth", "maxRounds", "fsmCli", "checkScript", "skillDir"] },
    exports: { shared: [{ path: "parts/*.json", description: "The part's fragment, one per id.", merge: true }, { path: "proposals/*.json", description: "The part's contract proposal, one per id.", merge: true }] } });
  w(`${name}/handlers/main/part.ts`, deepest(rd("part/handlers.ts"), !next));
  w(`${name}/triggers/part.ts`, deepest(rd("part/triggers.ts"), !next));
  for (const f of fs.readdirSync(path.join(here, "prompts/part"))) if (next || f !== "Revise.md") w(`${name}/prompts/${f}`, rd(`prompts/part/${f}`));
  w(`${name}/scripted/part.ts`, deepest(standins("scripted/part.ts"), !next));
  lib(name);
}
console.log(`built ${out}`);
