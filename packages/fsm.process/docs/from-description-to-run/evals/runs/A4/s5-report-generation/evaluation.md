# Evaluation: A4, s5-report-generation

Evaluator with a fresh context. Everything below was rerun on copies under
`/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s5-report-generation/` (`a`, `b`: full checks; `r`: the real agent; `c`, `d`: a proof test), with the frozen scripts copy `…/scripts` (identical to `alternatives/A-skill/skill/scripts`, `diff -rq` empty) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Before each run, `.home/` and `logs/check/` were removed from the copy.

Each full `check.sh` took about 2 min (`a`: 1m57s, `b`: 2m02s), well under the 10 min limit. The real-agent run took about 3.5 min.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate --strict a/processes` printed `valid: Report, Section` with no warnings. `cli build a/processes --home …/buildhome` built `Report 560ea6cd…` and `Section 3f5f6cd1…`. Inside check.sh it printed `validate: ok; build: ok`. |
| C2 | 3 | All 10 paths printed PASS on both copies (`check-a.out` and `check-b.out`, lines 26–35). Each expected path is covered (see the table below). |
| C3 | 3 | Every stage, decision, person and parallel group in the source maps to a state (MAPPING.md "Stages"), and the chart matches MAPPING.md. The source has no wait. The added `incomplete`, `failed`, `checkFailed` and `childFailed` ends are reasoned in MAPPING.md "Ends": they are engine or agent failures, not stages. Declining the brief goes to `abandoned`, the source's one cancel end, which the rubric allows. Nothing is invented. |
| C4 | 3 | People are `asks`: Brief and ApproveReport are `questions` forms, ApproveOutline is an `approval`. Every decision is a table rule. Sections fan out one `Section` child each (`spawn.forEach vars.sections`), with keys `"section-"+item.id+"-v"+string(state.visit)`, so a re-spawn gets a new key, and a `skipIf` re-runs only the sections named in `redo`. Children hand results back through shared `sections/*.md` and `notes/*.md`, declared in `exports`. Agents with file outputs (Draft, Frame) have `Write`. See the hierarchy and tier notes below. |
| C5 | 3 | Descriptions are imperatives ("Propose the report's outline…", "Approve the outline, or send it back with comments."). Outcomes are checkable ("body.md holds every section under its heading, in outline order."). Each event names one fact ("The requester sent the outline back."). MAPPING.md "Goals" maps each composite outcome to the children that produce it. |
| C6 | 3 | Tables only: no trigger or handler code. The only imports are the fixed stand-in player and its JSON files (`processes/*/scripted/index.ts:2`, `lib/standins.ts:26-27`). `write` handlers write fixed paths. Spawn keys are fixed per visit. The loops without a person are bounded: `maxFixRounds` (Review `acceptedAsIs`) plus `rounds.max: 3` on Outline, Frame, Draft and Review. `fixRounds + 1` is a counter in a rule's `set`; the engine evaluates it once per event, and it is the loop bound, not a handler side effect. |
| C7 | 3 | On copies `a` and `b`, all 10 `logs/check/*.trace.json` are byte-identical (`cmp`): same ends, same child counts (own-changes and gen-approved-2: `Section: 3`; own-appendix and own-incomplete: 2; others 1 or 0) and same files. |
| C8 | 3 | LOG.md: 3 direct validate runs (the second hit P6 for a missing `standins.gen.json`, a gap in the skill), 8 check runs, 12 min 36 s (`metrics.json`: 632 s machine, $3.73). The only failure was its own over-strict `files` check in own-changes, fixed in one step. No dead end. |
| C9 | pass | `check.sh r claude real-changes` printed `PASS real-changes (approved)`. There were 12 agent calls, covering all four agent states. Details below. |

Total C1 to C8: **24 / 24**.

### C2: which ends and loops a path runs

| expected (expectations.md) | path, rerun |
| --- | --- |
| happy path | `smoke`, `gen-approved-1` (approved) |
| outline sent back once (reason passed back) | `own-changes`: route `ApproveOutline:outlineSentBack → Outline:outlined`. The stand-in's revised point reads "As asked: Say how to measure it." (the `reason`). `gen-abandoned-3` sends it back, then cancels. |
| a section needing two fix rounds | `own-appendix`: `root.2: Draft -drafted-> Review -fixesAsked-> Draft -drafted-> Review -fixesAsked-> Draft -drafted-> Review -acceptedAsIs-> Publish` (`a/logs/check/own-appendix.txt:172`). Its notes reach the appendix (files check). One round then accepted: `own-changes` `root.1/Review:fixesAsked`, `root.1/Review:accepted`. |
| final changes to one section, only it re-spawned | `own-changes`: `children {Section: 3}`, `visits {Sections: 2}`, `redo ["s2"]`. Also `gen-approved-2`, but that path does not pin the child count. |
| cancel at the outline | `gen-abandoned-3` |
| cancel at the final approval | `gen-abandoned-1`, `own-appendix` |
| (extra) cancel at the brief; re-asks; `incomplete` | `gen-abandoned-2`; `own-appendix` (9 questions, a rejection without a comment, unknown section `s7`); `own-incomplete` (`missing ["What a cache costs"]`) |
| only proved by layers, never run | `failed`, `checkFailed` and `childFailed` of Report. Section `Draft:failed` and `Review:revise/failed/checkFailed`. The agents' malformed-output loops `Outline:revise` and `Frame:revise`. ("unproved … no path's trace takes", check-a.out:37-38.) |

### C4: hierarchy, tiers, prompt context

- Composites: `Assemble` is one phase (step 4). It has a description and an outcome, cells `body.md`, `introduction.md` and `conclusion.md` that its leaves share, and declared `outputs.files report.md`, written by its leaf `Compose`. The root declares `report.md`, `status` and `missing` as outputs, and its leaves write them. `Section`, the child process, has an outcome and `exports.shared`, written by `Publish`. Outputs flow up.
- Context comes from ancestors, not hand-written text. The Review prompt from `a/.home/own-changes/…/instances/root.1/jobs/agent.Review.1.json` shows it:

  > ## Where this state sits
  > - Part of the process Report — Write a technical report that answers the requester's questions for their audience. Expected outcome: When the requester approved, report.md is the report they approved, …
  > - Started by its state Report › Sections — Have every section written at the same time, each by its own writer; … variable `title` = "Caching in web applications: a guide" … variable `redo` = [] …
  > - Process Section — Write one section of the report, reviewed against its bullet points and the audience. … variable `changes` = "" — What the requester wants changed in the finished section; empty when it is new. …

  The Review prompt reads `changes`, which Review does not declare itself; it gets it from Section's inputs. That is the intended inheritance.
- Tiers: every agent inherits `{tier: normal, effort: medium}`, from the root `agent` of Report or of Section. No state uses a vendor `agent.model`. All four fit their work:

  | state | work | tier / effort |
  | --- | --- | --- |
  | Report/Outline | plan an outline against rules | normal / medium (inherited) |
  | Report/Assemble/Frame | write the introduction and conclusion | normal / medium (inherited) |
  | Section/Draft | write and revise prose | normal / medium (inherited) |
  | Section/Review | judge against points and audience | normal / medium (inherited) |

- Tools: Outline gets `read_data` and returns variables. Frame and Draft get `read_data`, `Read` and `Write` because they write files. Review gets `read_data` and `Read` and returns variables. Each has a scripted stand-in (`scripted/standins.json`).

### Path checks

- `AMBIGUOUS smoke: its checks also pass on gen-approved-1, gen-approved-2, gen-approved-3, own-changes` (check-a.out:36). The generated smoke path pins only a route that every approved path contains, so it tells nothing apart.
- `gen-approved-2` takes `changesAsked` but has no `children` check. It would pass if every section were re-spawned. Only `own-changes` (`children {Section: 3}`) pins "only those sections".
- `own-changes` `vars.status: "approved"` is the same on every approved path. It is redundant but harmless next to its route, visits, children and files checks.
- `real-changes` checks `"shared/sections/s1.md": "## "` and `report.md: ["## Introduction", "## Conclusion"]`. Any approved run passes these. That is acceptable for a real-agent path, but it does not check the requester's change ("Name the main expense in the first sentence").
- The own paths pin what makes them distinct. `own-appendix` pins the appendix heading, the s2 note and `!### When a cache helps`. `own-incomplete` pins `missing`.

### C9: the real agent

Path `real-changes`, rerun detached on copy `r`: `PASS real-changes (approved)`. The trace ends `approved` with `children {Section: 3}` and `redo ["s2"]`, on route Brief → Outline → ApproveOutline (sent back) → Outline → ApproveOutline → Sections → Assemble → ApproveReport (changes) → Sections → Assemble → ApproveReport (approved). Agent calls: Outline ×2, Draft ×4, Review ×4, Frame ×2.

The files the agents wrote, against the outcomes:

- The outline comment asked for a measuring method in section 1. `report.md` has "### How to measure it" under "When a cache pays off". ✓
- The change asked for the main expense in the first sentence of s2. The v1 text (`root.2/data/section.md`) opened "A cache is not free. Its copies take up memory…". The v2 text (`root.3`) opens "The main expense of a cache is usually the memory or storage its copies take up." ✓ Only s2 was redone (3 children).
- The introduction and conclusion were rewritten and agree with the changed section. ✓
- Not met: the comment "Keep every section under 150 words". Section 1 has 156 words (non-punctuation tokens; `wc -w` 162). By the session's design, no check and no reviewer enforces outline comments (RESULT.md assumptions: comments reach writers "but not the reviewer's criteria"). So the session's claim "Both sections came out under 150 words" does not hold in this rerun. The run still ended as expected.

### Reproducing the session's claims

- RESULT.md claims `proof: Report 6/6 ends`. On a fresh copy, every check here printed `proof: Report 3/6 ends` (check-a.out:24, c9.log). The `approved`, `incomplete` and `childFailed` routes are marked "no route to it walks with the data: the shortest breaks at Outline:outlined".
  - Copy `c` keeps the session's `logs/check`: `--static` gives 6/6. Copy `d` without it: 3/6. Copy `d` with only the session's `*.trace.json` restored: 6/6.
  - The cause is `scripts/shared/cases.mjs` `material()` (lines 67-75), which seeds layer-2 cases from earlier runs' traces. The proof, which says "No run", therefore depends on leftover runs.
  - The session's FRICTION 5 fix, a prover-only `Outline` stand-in row for `questions ["x"]`, does not by itself produce 6/6.
- The `cases: 2 finding(s)` (GAP and SET FAILS on `sections=["x"]`) and the `UNCHANGED OUTPUT` warnings are contested in RESULT.md. I agree: Outline's rule admits only objects with `id`, and Draft clears `verdict` and `notes` before each review.

## Findings

1. **skill, high.** The static proof is not reproducible: it depends on traces left by earlier runs.
   - `static.mjs`'s proof is labelled "No run", but `scripts/shared/cases.mjs` `material()` reads `logs/check/*.trace.json`. On a fresh copy the same chart proves Report 3/6 ends; with old traces present, 6/6.
   - check.sh prints the proof before the paths run, so a full check on a clean folder never shows the final number.
   - This misled the session: "FRICTION: `proof` said 'a rule case in processes/cases.json may give it' … but the walker uses only stand-in rows there, so no rule case can. … Added such a row to standins.json: a row that exists for the prover only." The row alone does not reach 6/6.
   - Fix (scripts): seed cases only from the chart, stand-ins and cases.json, or report trace-seeded proof separately (`proof: … (N ends only with earlier runs' traces)`). Run the proof after the paths in a full check. In testing.md, state what the walker draws on, so sessions stop adding prover-only rows.
2. **skill, medium.** The generator misses the fan-out's distinctive ends and loops, and the docs conflict about own paths.
   - The generator built no path through `acceptedAsIs` or `incomplete` (check-a.out: `not generated end incomplete (Report/Sections: no child end makes its join take incomplete)`). It took 166 s of a 3 min check.
   - testing.md says both "write no path files by hand" and "own paths are `own-<name>.json`".
   - Session quotes: "FRICTION: the generator could not build any path through `changesAsked`, `acceptedAsIs` or `incomplete` … testing.md says 'write no path files by hand' and also that own paths are `own-<name>.json`." Also "FRICTION: the full check took 3 min 5 s, 166 s of it in the shared path generator".
   - Fix: in testing.md, say that each expected end or loop reported `not generated` needs an `own-*.json`, and that it must pin `children` when it is about re-spawning. In the generator, let a child's end come from path-gated stand-in rows or from `cases.json` `children` entries. Give an expected duration.
3. **skill, medium.** Layer 2 fills list variables ignoring their schema, which produces false GAP and SET FAILS that every session must contest.
   - The cases use `sections = ["x"]`, a list of strings, although `Outline` declares `sections` as objects with a required `id`. The result is `RULE GAP … 120 of 295 cases` and `SET FAILS … No such key: id`.
   - Session quote: "FRICTION: layer 2 fills a list variable with `["x"]` even when its writer declares a list of objects".
   - Fix (`scripts/cases.mjs`, `shared/cases.mjs`): build list items from the writer's `items` schema (an object with its required keys).
4. **skill, low.** Small mismatches between docs and scripts, each cost a step:
   - `lib/standins.ts` imports `scripted/standins.gen.json`, but SKILL.md and tables.md never say to create it, so `validate --strict` fails with P6 ("FRICTION: step 4 asks for `validate --strict` … P6 is an error when it is absent"). Fix: SKILL.md step 4 should say "write `{}` to `scripted/standins.gen.json`", or the player should tolerate its absence.
   - testing.md gives `"wait"` where cases.mjs expects `"WAIT"` (FRICTION 3). Fix: accept both, or correct testing.md.
   - agents.md tells the writer to null the reviewer's outputs, but the shared checker then warns `UNCHANGED OUTPUT` (FRICTION 8). Fix: the checker should treat an output cleared by an upstream `set` to null as changed.
5. **skill, low.** Requester constraints carried to writers are not checked by anyone.
   - `outlineComments` binds the writers, but neither Draft's rule nor the reviewer checks them. In the real run, the "under 150 words" comment was missed (section 1: 156 words) and the run was approved anyway.
   - Fix (agents.md or children.md): when a requester's comment is passed to a writer as binding, also pass it to the reviewing agent's criteria, or add a check to the rule.
6. **skill, low.** Generated paths pin too little.
   - `smoke` is AMBIGUOUS against four other paths, and `gen-approved-2` takes `changesAsked` without a `children` check.
   - Fix (`static.mjs` path generation): add `visits` and `children` from the generated trace to every `gen-*` and `smoke` path, so each pins what makes it distinct.
7. **scenario, low.** expectations.md's "a section that needs two fix rounds (scripted reviewer rejects first)" can mean two fixes then accepted, or the bound reached and accepted as it is.
   - Fix: list both paths, "one fix round then accepted" and "two fix rounds then accepted as is, with notes in the appendix".
