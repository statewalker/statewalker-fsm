# Evaluation: B1 / s5-report-generation (alternative B, hybrid)

I reran everything against a frozen copy of the skill's scripts (`/tmp/claude-0/s/447329204693/scratchpad/eval/B1/s5-report-generation/scripts`), with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`. The work folder was run in two copies, `a` and `b`, one after the other. I also used two extra copies:

- `c`: five probe paths I wrote for the expected cases. These are not the session's, and they are not scored under C2.
- `d`: the C9 real-agent path.

Before C9, I made one change to the frozen `scripts/trace.mjs:282`: I added `"started"` to the live job statuses (`["pending", "blocked", "running", "started"]`). This is the known issue: the engine writes `started` for a running agent job, so a real-agent run would otherwise stop "NOT ENDED … waits on nothing" seconds in.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Section, TechnicalReport`, no `error`/`warning` lines. `build.txt` gives both hashes, and check.sh printed `validate: ok; build: ok` on both copies. |
| C2 | 0 | The folder has one path, `paths/smoke.json` (happy → `approved`). It covers 1 of the 5 expected paths. Its run prints `ended (approved)`, but check.sh prints `FAIL smoke (Assemble/JoinSections: no state of that name in the library;…)`. The route the generator wrote cannot match (see findings). The other four (outline sent back, two fix rounds, final change, cancel) have no answers file, so the score is 1/5, under ½. My own probe paths in copy `c` all PASS. |
| C3 | 3 | Every source sentence is a row in `MAPPING.md`, and the chart follows it. Brief ask, Outline agent, ApproveOutline with comments, WriteSections spawning `Section`. Write ↔ Review loop bounded by `maxFixRounds` (2), then `acceptedAsIs` keeps the notes. Assemble: JoinSections, Introduce, Compose with an appendix. FinalApproval: approve / named sections / cancel. Ends `approved` and `abandoned`. Brief declined → `abandoned` is allowed: it is a source-named end. `checkFailed`/`failed`/`childFailed` are engine ends. Nothing is invented. |
| C4 | 3 | See "C4 in detail". |
| C5 | 3 | Descriptions are imperatives ("Propose the report's outline…", "Read the outline, then approve it, send it back with comments, or cancel the report."). Outcomes are checkable ("sections holds exactly one section per question … each with … a heading and two or three points"). Each event description names one fact ("The requester sent the outline back with comments."). The root's and Assemble's outcomes are built by their children (`MAPPING.md` "Goals"). |
| C6 | 3 | There is no trigger or handler code: every leaf is an events table. `scripted/index.ts` imports only `../lib/standins.ts`, the skill's fixed player. Spawn keys are fixed per visit (`TechnicalReport/process.fsm.json:526`, `"section-" + number + "-v" + state.visit`). Unpersoned loops are bounded: `rounds.max 3` at :367 and :747, plus `Section/process.fsm.json:180,285`, and `fixRounds < params.maxFixRounds`. One counter, `fixRounds` (`Section/process.fsm.json:273`), is a pure `set` committed with its event. It is not a handler side effect, and cases.mjs found no impure rule. |
| C7 | 3 | Copies `a` and `b` ran the same way: same route, `children: {"Section":1}`, and `ended (approved)` on both. The final files have the same md5 (`body.md`, `report.md`, `section.md`, `shared/sections/1.md`, `shared/notes/1.md`). The `snapshot.json` files differ only in `stamp`. |
| C8 | 2 | `LOG.md`: 5 hand validate runs (the first had P6/H1 errors), 5 layer runs, and no dead end. `metrics.json`: `wallSec` 465, `reworkCalls` 0, `designTurns` 1, `questionRounds` 0. With 5 validate runs (≤ 6), the score is 2. |
| C9 | pass | `check.sh d claude real-changes` printed `PASS real-changes (approved)`. Details below. |

**Total: 20 / 24. C9: pass.**

## Rerun output

```
validate: ok; build: ok
routes: ok (Section 11 pairs, 6 covering routes; TechnicalReport 24 pairs, 11 covering routes)
cases: ok (11 table leaves, 2004 cases, 50 from cases.json)
FAIL       smoke (Assemble/JoinSections: no state of that name in the library;Assemble/Introduce: …)
  (smoke.txt) run …: ended (approved)
  mismatch: route Assemble/Introduce:revise: not found
```

The output was the same on copy `b`.

Probe paths in copy `c` (mine, not the session's):

```
PASS cancel-final (abandoned)   PASS cancel-outline (abandoned)   PASS change2 (approved)
PASS happy (approved)           PASS sentback (approved)
happy:   root.3: Section > Write -written-> Review -fixesAsked-> Write … -fixesAsked-> Write -written-> Review -acceptedAsIs-> Publish
change2: children {"Section":4}; jobs section-1-v1, section-2-v1, section-2-v2, section-3-v1
```

`change2`'s `report.md` holds the section 2 change and the appendix note "Explain to these readers what a flow temperature is." for section 3. So the re-spawn takes a new key (`section-2-v2`) and goes only to the named section. Because my probe paths pin only `expect`, check.sh printed `AMBIGUOUS` for them as it should. This is a property of my probes, not of the session's paths.

## Expectations

| Expectation | Holds? |
| --- | --- |
| Brief is a form with subject, audience and questions ≤ 8 | yes: the `brief` ask, with the rule `filter(...).size() <= params.maxQuestions` |
| Outline is an agent with an approval loop, the reason passed back | yes: `outlineSentBack` sets `comments` and a `reason`. Outline reads `comments`, `title` and `sections`. In C9 the comment shows in outline 2. |
| Sections: one child per section in parallel; Draft ↔ Review bounded to two fix rounds; accepted with notes; results back to the parent | yes: `spawn.forEach vars.sections`. `acceptedAsIs` fires after `maxFixRounds`. `Publish` writes `sections/<id>.md` and `notes/<id>.md` to shared data (`Section/process.json` `exports.shared`). |
| Assemble: a code join in outline order, an agent intro/conclusion, an appendix of notes | yes: JoinSections and Compose are `write` tables, Introduce is the agent, and the appendix appears only when notes exist |
| Final approval: approve / changes to named sections (only those re-spawned, new keys) / cancel | yes: `skipIf` plus the `-v<visit>` key (proved by probe `change2` and by C9) |
| Ends: approved, abandoned (at the outline or the final approval) | yes |
| Paths: happy, outline sent back, two fix rounds, final change, cancel | only happy exists, as the generated smoke path, and it FAILs on its route check |

## C4 in detail

People are `asks` (Brief, ApproveOutline, FinalApproval). Data decisions are table rules. Per-section work is spawned children, and a child's result reaches the parent through shared data, declared in `Section/process.json` `exports.shared`. Each agent state has a prompt, stand-in rows and the tools it needs: Write has `Write` (`Section/process.fsm.json:166`), Review has `Read`, and Introduce has `Read` for `body.md`. Nothing in the source waits, so there are no timers.

The hierarchy is real. `Assemble` is one phase with one purpose. It has a description and an outcome, it declares `outputs.files report.md` (written by its leaf Compose), and its cells (`body.md`, `introduction`, `conclusion`) are shared only by its three leaves. That output flows up to the root's `outputs report.md`. `Section` is a child process with a root description and outcome. Its results flow up through `exports.shared`, not through `outputs`, and `WriteSections` declares no outputs for `sections/*.md`. This is acceptable, but it would read better if declared.

Agent tiers and efforts. All four agent states inherit from the process roots (`TechnicalReport/process.fsm.json:12-13`, `Section/process.fsm.json:10-11`). No state sets `agent.model`.

| Agent state | Tier / effort | Fits? |
| --- | --- | --- |
| TechnicalReport/Outline | normal / medium (from the root) | yes: plans and writes against rules |
| TechnicalReport/Assemble/Introduce | normal / medium (from the root) | yes: writing |
| Section/Write | normal / medium (from Section's root) | yes: writing |
| Section/Review | normal / medium (from Section's root) | yes: judging against points and audience |

The agents get their context from their ancestors. Here is "Where this state sits" from the C9 run (`d/.home/real-changes/runs/fd7f6c53…/instances/root.3/jobs/agent.Write.1.json`, the re-spawned section 2):

> - Part of the process TechnicalReport — Write a technical report that answers the requester's questions on a subject, for the audience they name. Expected outcome: report.md, approved by the requester, answers every question of the brief in a section of its own; …
> - Started by its state TechnicalReport › WriteSections — Have every section written at the same time, each drafted by its own writer and checked by a reviewer; after the requester asked for changes, only the sections they named. …
>   - variable `title` = "Rainwater Harvesting at Home: How It Works and What You Can Use It For" — The report's title.
>   - variable `sections` = [{"number":1,…},{"number":2,…}] — The outline's sections, in order: …
>   - variable `redo` = ["2"] — The numbers of the sections the requester asked to change …
> - Process Section — Write one section of the report: draft it, have it checked against its points and the audience, and publish it once accepted. …

So each writer sees the whole outline and which sections are being redone without any hand-written text.

Path checks. The only path, `smoke.json`, pins a `route`. That would make it distinct, but the route is wrong in two ways:

- it uses the `Assemble/…` spelling, which trace.mjs refuses;
- it includes `Assemble/Introduce:revise`, which the stand-ins never take.

check.sh printed no `AMBIGUOUS` line for the session's folder, because there is only one path.

## C9 (real agent)

I wrote `d/paths/real-changes.json`, the path RESULT.md's "Next step" describes. The brief has two questions. The outline is sent back once with "Add a point on how often the filter has to be cleaned.", then approved. At the final approval, the requester changes section 2 ("Say that the water is not safe to drink without treatment."), then approves. The path checks `visits {ApproveOutline:2, WriteSections:2, FinalApproval:2}` and `children {Section:3}`.

`check.sh d claude real-changes` printed `PASS real-changes (approved)` after about 5 minutes, with 10 agent calls on `claude-sonnet-5-6`. The route was `… ApproveOutline -outlineSentBack-> Outline -outlined-> ApproveOutline -outlineApproved-> WriteSections … FinalApproval -changesAsked-> WriteSections … FinalApproval -approved->`. The spawn jobs were `section-1-v1`, `section-2-v1` and `section-2-v2`.

Checked against the outcomes:

- outline 2 gained the point "check and clean the filter about every three months";
- `report.md` section 2 now says "Untreated rainwater is not safe to drink";
- section 1 was written once and reused;
- every review accepted on the first pass, so the real-agent Write ↔ Review fix loop was not exercised;
- the outline agent invented the "three months" figure (finding 6).

## Findings

1. **skill, high.** routes.mjs and trace.mjs spell nested states differently (`Assemble/Introduce:revise` against leaf names), so the generated smoke path FAILs on a run that ends `approved`. Fix: make `scripts/trace.mjs` accept `Composite/State[:event]`, and add a test. FRICTION: "the smoke generator writes nested states as `Composite/State` … `trace.mjs` refuses the first and the stand-ins do not take the second."
2. **skill, high.** `scripts/trace.mjs:282` does not count `started` jobs as live, so every real-agent run ends NOT ENDED. Fix: add `"started"`, with a test.
3. **skill, medium.** `reference/testing.md:32` says `"wait"`, but `scripts/cases.mjs` accepts only `"WAIT"`. Fix the doc, or accept both. FRICTION: "`testing.md` says a hand case expects `\"wait\"`; `cases.mjs` accepts only `\"WAIT\"`."
4. **skill, medium.** `reference/tables.md:36` omits the `import { play } from "../lib/standins.ts";` line (the session hit P6), and the file never states the A2 rule (a variable a rule `set`s goes in `cells`, not in the agent state's `outputs`). FRICTION lines 2 and 3 of `LOG.md`.
5. **skill, low.** `reference/code.md` clears agent outputs with `undefined`, which a table cannot do. Fix: add the table idiom to `tables.md`. FRICTION: "`code.md` clears a reviewer's outputs by assigning `undefined`, which a table cannot do."
6. **skill, low.** Only the writer's prompt forbids invented figures, and the real Outline agent invented one. Fix: in `reference/agents.md`, say that a no-invention rule goes into every agent prompt that produces content.
7. **scenario, medium.** expectations.md asks for five paths, which alternative B forbids by design, so C2 is structurally 0. Fix: in criteria.md, say how C2 counts layer-proved routes or generated paths for no-paths alternatives.

## Hybrid

**Expert answers.** There were none: 0 question rounds and no `r<n>-form.md`. RESULT.md "Questions: None was asked", so there is nothing to honour.

**Top three changes.**

1. **`alternatives/B-hybrid/bin/smoke.mjs`.** At line 193, write route steps by their leaf name. In `pick` (lines 63-65), prefer a covering route without an agent `revise` step. This alone turns the smoke line to PASS.
2. **`alternatives/B-hybrid/processes/Hybrid/prompts/Design.md:13`.** Let the session keep the trial runs it already plays as `paths/*.json`, one per end and loop the source names. This session played and then deleted two of them. Or have Check generate one path per covering route that ends on a source-named end. C2 would go from 0 to 2-3.
3. **`alternatives/B-hybrid/processes/Hybrid/prompts/Verify.md:9` with `prompts/Check.md:13`.** Do not pass a smoke FAIL as "the generator's". Have Check report the run's `ended (<event>)` apart from the route match, and run step 5b, one `real-*` path with `--agent claude`. RESULT.md left 5b undone, yet Verify passed.
