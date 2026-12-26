# Evaluation: s5-report-generation, F1 iteration 2 (F1 fractal HFSM export)

The evaluator reran everything with a frozen copy of the skill scripts
(`/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2/s5-report-generation/eval/s5-report-generation/scripts`) and
`FSM_CLI=packages/fsm.process/scripts/cli.mjs`, on two fresh copies of the work folder (`…/eval/s5-report-generation/a` and `…/b`).
On each copy it ran `check.sh --static --paths`, then `check.sh`. It then ran one real-agent path (`…/c`) and three extra paths it
wrote itself on scratch copies (`…/d` with scripted agents, `…/e` with the real agent) to exercise the loops no generated path covers.
Nothing in the repository was changed except these two files.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate a/processes` → `valid: ReportSection, TechnicalReport`. `cli build` printed both bundle hashes. `static: ok, 0 warning(s) (2 processes, 15/15 states reached, 8 ends witnessed; 11 table leaves, 1698 cases; 25 reads checked)` on both copies. |
| C2 | 1 | 3 of the 5 expected paths exist and pass: happy (`gen-approved-1`), outline sent back once (`gen-approved-2`) and cancel at the outline and at final approval (`gen-abandoned-2`, `gen-abandoned-3`). All 9 generated paths print PASS on both copies. **Missing:** "a section that needs two fix rounds" and "final changes to one section". The static run says `not generated loop Approve:changesAsked … (TechnicalReport/Approve: no answer its form schema allows takes changesAsked)`, and the default check says `unproved ReportSection: … Review:fixesAsked, … Review:capped` and `unproved TechnicalReport: … Report/Approve:changesAsked`. 3/5 is ≥ ½ but < ¾, which scores 1. (Both loops do work: see "Extra runs".) |
| C3 | 2 | Every step of the source is in `MAPPING.md` and in the chart: brief form, outline agent with approval loop, parallel section children, the Write↔Review loop capped at two rounds of fixes with notes kept, Join/Frame/Assemble with an appendix, final approval with named sections, and the two `abandoned` ends. One invention costs a point: `GiveBrief briefDeclined → GiveBrief` (`TechnicalReport/process.fsm.json:116`) is a re-ask loop the source does not have. The source does name an `abandoned` end that a declined form could have gone to. The root rejected the part's request to add that exit (`logs/restarts.json`, round 2). The technical ends `checkFailed`, `failed` and `childFailed` are declared as technical, so they cost nothing. |
| C4 | 3 | People are `asks` (GiveBrief, ReviewOutline, Approve). Decisions are CEL `when` rules. The sections fan out with `spawn.forEach` over `vars.outline.sections` and the key `"section-" + item.id + "-v" + string(state.visit)` (`TechnicalReport/process.fsm.json:609`), so a re-spawn gets new keys, and `skipIf` leaves out sections that were not named. Results come back through shared `sections/*.md` and `notes/*.md` (the `ReportSection/process.json` exports). Write and Frame have the `Write` tool; Review has only read tools. Hierarchy and tiers are below. |
| C5 | 3 | Descriptions are imperatives, outcomes are checkable ("report.md holds the title, the introduction, every section in outline order, …"), and each event names one fact. Composite outcomes are produced by their leaves: `Outline` outputs `brief`/`outline` (written by GiveBrief and ProposeOutline); `Report` outputs `report.md` (written by Assemble). Small blemish: Review's output enum still offers `capped`, which `prompts/Review.md` tells the agent never to choose. |
| C6 | 3 | There is no hand-written trigger or handler code: everything is declarative CEL (`when`, `set`, `write`, `spawn`), so nothing outside `@statewalker/fsm.process/triggers` is imported. Spawn keys are fixed per visit. The `fixes+1` is a transition `set`, applied once per event, not a handler increment. The agent-only loop is bounded by `int(vars.fixes) < 2` (`ReportSection/process.fsm.json:84`) and `rounds.max: 3`. The other loops each have a person in them. |
| C7 | 3 | On copies a and b, all 9 paths end the same way. Instance counts are the same (2, except 1 for `gen-abandoned-2`), and the md5 of the run's `*.md` files is the same for every path compared (`e996934e…` for approved-1, approved-2 and abandoned-3 on both copies). |
| C8 | 2 | `logs/metrics.json`: wall and machine time 1037 s (17 min), expert wait 0, 10 agent calls, $2.77. There were 2 Check runs (≤ 3). Reworks: `Part1/Draft` was called 4 times for 2 parts: `Outline` again after the rejected `addExit briefDeclined` restart (a round that changed no contract), and `Report` again after Verify returned `fault` on its first pass. Add `Formalize/Revise` and that makes 3 rework calls. That is the ≤ 6 band, with one round (the restart) that ended back where it started. |
| C9 | pass | `check.sh c claude gen-approved-2` (with the F1 harness shim) reported `run 8947a306…: ended (approved)`. Route: GiveBrief → ProposeOutline → ReviewOutline -outlineSentBack→ ProposeOutline → ReviewOutline → Sections (child root.1: Write → Review -accepted→ Publish) → Join → Frame → Assemble → Approve -approved→. The report it wrote has the outline title, an introduction, the section, a conclusion and an appendix. check.sh still printed `FAIL gen-approved-2 (vars outline.sections: [{"id":"s1",…}], expected [{"id":"x","question":"x","heading":"x","points":["x","x"]}])`, because the generated path pins the scripted stand-in's agent output. That is a fault of the path, not of the library. A second real-agent run with two questions (`e/paths/hand-two.json`) printed `PASS hand-two (approved)`: each writer wrote its own section (`sections/s1.md` "Why Cache HTTP Responses", `sections/s2.md` "How Cache Invalidation Goes Wrong"). |

**Total C1–C8: 20 / 24.**

## Expectations

| Expectation | Holds? |
| --- | --- |
| Brief: a form (subject, audience, questions ≤ 8) | Yes. `giveBrief` has questions one per line, and the `briefGiven` rule enforces 1–8 non-blank lines (case "nine questions" → `reask`). |
| Outline: agent + approval loop with the reason passed back | Yes. `outlineSentBack` sets `outlineComments` with `reason: forms.reviewOutline.value.comments`, which ProposeOutline reads. |
| Sections: one child per section in parallel; Draft↔Review bounded to two fix rounds; accepted with notes; results to the parent | Yes in the chart, and the evaluator's `hand-fix` path shows it: `Write → Review -fixesAsked→ Write → Review -fixesAsked→ Write → Review -capped→ Publish`, with the appendix holding `- fix 3`. No session path ran it. |
| Assemble: code join in outline order + agent intro/conclusion + appendix | Yes. `Join` (engine write), `Frame` (agent) and `Assemble` (engine write with the appendix). |
| Final approval: approve / changes to named sections (only those re-spawned, new keys) / cancel | Yes in the chart, and the evaluator's `hand-change` path shows it: `Approve -changesAsked→ Sections → … → Approve -approved→`. The job `section-x-v2` carried `comment: "Add an example."` and `previous: "## x\n\nBody v1\n"`. No session path ran it, and every path has one section, so the `skipIf` for sections that were not named is never exercised. |
| Ends: approved, abandoned (outline or final) | Yes. |
| Paths: happy; outline sent back; two fix rounds; final changes; cancel | 3 of 5 (see C2). |

## Hierarchy, tiers and the agent's context

- The composites are real phases that share data. `Outline` (source steps 1–2) produces `brief` and `outline`; `Report` (steps 3–5) consumes them and produces `report.md`. Each has a description, an outcome and declared `outputs` that its leaves write. The cells (`outlineComments`, `redo`, `comment`, `body.md`, …) are scoped to the phase that uses them (`logs/scopes.txt`). `ReportSection` is the per-item child process. No composite is decorative.
- Tiers and efforts (all `normal`/`medium`, which fits writing and judging against rules; no vendor `agent.model`):
  - `TechnicalReport/ProposeOutline`: its own `normal`/`medium` (line 280).
  - `TechnicalReport/Frame`: inherited from `Report`/root, `normal`/`medium`.
  - `ReportSection/Write`: inherited from the ReportSection root, `normal`/`medium`.
  - `ReportSection/Review`: inherited from the ReportSection root, `normal`/`medium`.
  - A check with clear rules on `small`/`low` would have been cheaper for Review, but Review judges audience fit, so `normal` is defensible.
- "Where this state sits" from the C9 run (`c/.home/gen-approved-2/runs/8947a306…/instances/root.1/jobs/agent.Write.1.json`):
  > - Part of the process TechnicalReport — Write a technical report on a subject from the requester's brief: agree on an outline, write and review every section in parallel, assemble the report and have it approved. Expected outcome: …
  > - Started by its state TechnicalReport › Report › Sections — Start one ReportSection child per section to write: every section at first, later only the sections the requester named. …
  >   - variable `brief` = {"subject":"x","audience":"x","questions":["x"]} — …
  >   - variable `outline` = {"title":"Technical report on x","sections":[{"id":"s1",…}]} — …
  >   - variable `redo` = null — …
  > - Process ReportSection — Write one section of the report, have it reviewed for at most two rounds of fixes, then publish it. …

  The context comes from the ancestors' descriptions and inputs, not from hand-written text. But the child's own **parameters** (`id`, `heading`, `points`, `comment`, `previous`) are in no section of the prompt, while `prompts/Write.md` says "The parameters give …". The agent got them by calling `read_data` (its first tool call). It worked in the two-section run, but it depends on the agent thinking to call that tool.

## Path checks

- All 9 generated paths use one stand-in outline section (`id: "x"`), so the fan-out always spawns one child. Nothing shows parallel children, or that only named sections are re-spawned.
- Every path pins `vars."outline.sections"` to the stand-in's output, so that check is the same in every approved path and tells nothing. It also makes every real-agent run FAIL (C9). The stand-in's `id: "x"` even violates the outline schema's `pattern: "^s[1-8]$"`, and the engine accepted it.
- `paths-needed`: `15 crossings, 3 covered, 12 no path checks`. No path checks `fixes`, `notes`, `remaining`, `redo`, `comment`, `section.md`, `body.md`, `introduction.md`, `conclusion.md` or `report.md`.
- What makes each path distinct is pinned by its route (`route`/`visits`). There are no `AMBIGUOUS` lines.

## Expert answers

`logs/f1/questions.json` holds no questions, `questionRounds: 0`, so there was no expert answer to honour. The one recorded judgement (the root's rejection of `briefDeclined`: "the source names exactly two points where the requester can cancel") is in the chart: GiveBrief re-asks on decline, and its message says "You can cancel the report once its outline is proposed."

## Findings

1. **skill, high.** The path generator cannot reach a person loop whose answer is free text checked by a CEL rule. `Approve.sections` is a comma-separated string validated with `slug()`/`split()` against `vars.outline.sections`, and the generator reports `no answer its form schema allows takes changesAsked`. Yet `cases.json` already holds a proven answer for it (`Approve` → "a change to a section of the outline": `{decision: "change", sections: "s1", comment: "Add an example."}`). **Fix:** in `.claude/skills/fsm-process-from-description/scripts/smoke.mjs` (path generation for `--paths`), when no schema-derived answer takes an event, try the `forms` values of the `cases.json` rows whose `expect` is that event, and string values found in `vars` in scope (here the outline ids). In `SKILL.md`, say that a form field the rules match against data should be an `enum` built from that data or carry `examples`.
2. **skill, high.** Generated stand-ins play only the first-pass event of each agent state (`Review` always `accepted`), so agent-decided loops never run: `Review:fixesAsked` and `Review:capped` are "unproved", and the s5 path "two fix rounds" is missing. **Fix:** in `scripts/smoke.mjs`, for each agent event on a loop (an event whose target is an earlier state), generate a path with stand-in rows keyed by `attempt` that take the loop event until its bound and then the exit (fixesAsked, fixesAsked, capped), as `hand-fix` here does.
3. **skill, medium.** Generated paths pin `vars` that agent states write, using stand-in values (`outline.sections = [{id:"x",…}]`, which also break the declared `^s[1-8]$` pattern). The pin is the same in every path, and any real-agent run fails on it (C9). **Fix:** in `scripts/smoke.mjs`, leave out of `vars` the variables whose writer is an agent state (or pin only `size()`), and generate stand-in values that satisfy the declared output schema, patterns included. In `check.sh`, skip `vars` pins of agent-written variables when the agent is not `scripted`.
4. **engine, medium.** The engine accepted an agent output (`outline.sections[0].id = "x"`) that violates the declared output schema (`pattern: "^s[1-8]$"`), at least from the scripted adapter. **Fix:** validate an agent's returned `outputs` against the state's declared `outputs.variables[].schema` and treat a violation like a failed rule (send it back with the schema error).
5. **engine, low.** `src/agents/prompt.ts` (`whereItSits`) shows the spawning state's inputs but not the child process's own parameters, so the writer's id, heading and points reach the agent only if it calls `read_data`. **Fix:** add a "Parameters" list (name = value — description from `process.json`) to the prompt of every state of a spawned process.
6. **skill, low.** With one stand-in section, the fan-out is never exercised with more than one child. **Fix:** in `scripts/smoke.mjs`, make the stand-in for a variable that a `spawn.forEach` iterates hold at least two items.

No `LOG.md` exists, and the session left no `FRICTION:` lines to quote. The engine record (`logs/metrics.json`, `logs/restarts.json`) stands in for it.

## F1 itself: top three changes that would have raised the score

1. **Treat untaken person-loop and agent-loop branches as faults once.** `alternatives/F1-fractal-hfsm/src/lib/f1.ts` (`staticFindings`) counts only `not generated end` as a gap. The `not generated loop/branch Approve:changesAsked` line and the default check's `unproved … Review:fixesAsked / capped` lines end up as advisories, so Verify never sends them back. Add them to `gaps`. In `src/fractal/handlers.ts` (`Verify`), word the fault reason to ask the owning part for a hand path (`paths/hand-*.json`) with answers and attempt-keyed stand-in rows when the generator cannot reach the branch. That would have covered the two missing expected paths (C2 1 → 3).
2. **Teach the parts generable forms and loop stand-ins.** In `src/prompts/part/Draft.md`, require that a form field the rules compare with data is an `enum`/array of `enum` built from that data (for example, `sections: array of enum vars.outline.sections.map(s, s.id)`), not free text parsed with `slug()`. Also require that every agent loop comes with stand-in rows for each of its events and a `cases.json` row per event.
3. **Make the final check exercise fan-out and a real agent.** In `src/prompts/fractal/Check.md` (and the Check stage in `src/build.mjs`), fail the check when every path spawns a single child or no path re-enters a spawning state. Run one generated path with the real agent, with `vars` pins on agent-written variables ignored, so the vacuous `outline.sections` pin and a C9-style failure are caught before Report.

## Extra runs (evaluator's own, scratch only)

- `d/paths/hand-change.json` (scripted, stand-in regexes widened): `PASS hand-change (approved)`, children `{"ReportSection":2}`, with spawn jobs `section-x-v1` and `section-x-v2`.
- `d/paths/hand-fix.json` (Review stand-in returns `fixesAsked` on attempts 1–3): `PASS hand-fix (approved)`, `root.1: … Review -fixesAsked-> Write … Review -fixesAsked-> Write … Review -capped-> Publish`, and the appendix lists `- fix 3`.
- `e/paths/hand-two.json` (real agent, two questions): `PASS hand-two (approved)`, with two distinct, correct sections.
