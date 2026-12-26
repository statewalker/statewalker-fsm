# Evaluation: A3b, s5-report-generation (skill A, v22)

The evaluator started with a fresh context and reran everything on copies under
`/tmp/claude-0/s/950942491383/scratchpad/eval/A3b/eval/s5-report-generation/`, using the frozen scripts
`skill-v22/scripts` and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.
There were four copies:

- `a` and `b`: a full `check.sh <copy>` on each, one after the other.
- `c`: the delivered `real-main` and `gen-incomplete-1`, run scripted by name, then the C9 run (`check.sh c claude real-main`, started detached and polled).
- `d`: `real-main` run scripted on its own, to read the files it wrote.

Each copy started without the session's `.home` and `logs/check`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: ReportSection, TechnicalReport` with `--strict`, no warning. `build.txt` gives both bundle hashes. check.sh: `validate: ok; build: ok`. |
| C2 | 2 | See "C2 detail". Every expected end and loop is run by some path, and each passes when it is run as the session left it. But the default `check.sh <copy>` exits 1 on both copies (`NOT ENDED gen-incomplete-1 … form final … is open and the path has no answer left for it`), because the full run writes the generated failing version over the session's takeover. The two-fix-rounds path and the final-changes path live only in `paths/real-main.json`, which the default run skips (`real-*: agent runs only`). Nothing checks the two-fix-rounds child itself. |
| C3 | 3 | All five stages, both decisions, the outline loop, the parallel group, the two-round bound, the appendix and the re-spawn of named sections are present (`MAPPING.md` "Stages", checked against `process.fsm.json`). The additions are traced: `Brief`→`abandoned` and `incomplete` with `missing`/`GiveUp` come from the owner's answers (`logs/owner-1.json`), and the engine ends `failed`, `checkFailed` and `childFailed` have no source end. The outline comments reaching the writers is listed under Assumptions. Nothing is invented without a reason. |
| C4 | 3 | See "C4 detail". People are `asks`. Decisions are table rules. Sections are spawned children (`forEach vars.outline`, key `"section-" + number + "-v" + state.visit`, `skipIf` for sections not sent back). Results come back through shared `sections/<n>.md` and `notes/<n>.md`. Agents have `Write` where they write files. The hierarchy is sound and tier/effort fit every agent state. |
| C5 | 3 | Descriptions are imperatives ("Propose the report's outline…", "Check the section against its bullet points…"). Outcomes are checkable ("report.md holds the title, an introduction, every section in outline order…"). Each event names one fact ("The requester sent the outline back with comments."). `MAPPING.md` "Goals" attributes each composite and root outcome to its children. |
| C6 | 3 | Tables only. `scripted/index.ts` only exports `play("<State>")` from the fixed `lib/standins.ts`. Loops with no person are bounded: `rounds.max: 3` on Outline, Frame, Write and Review, and `fixRounds >= params.maxFixRounds` (2) on Write↔Review. Spawn keys are fixed per visit. Handlers (`write` on Gather, Compose, Publish) are pure functions of their inputs. |
| C7 | 3 | Copies `a` and `b` give identical result lines (`diff` of PASS/FAIL lines: same). `cmp` finds all 11 `*.trace.json` byte-identical, so the end, visits, child counts and final files match. |
| C8 | 3 | `LOG.md` Totals: 3 direct validate attempts (the first had 5 real E1 from `split(string,string)`), 11 check.sh runs, wall 12 min 45 s (`metrics.json` `wallSec` 670, $4.17). The first real run ended `incomplete`, which led to a design fix rather than a dead end. Small waste: `gen-incomplete-1` was taken over twice, and the next full check rewrites it each time. |
| **Total** | **23 / 24** | |
| C9 | pass | `check.sh c claude real-main` → `PASS real-main (approved)`, exit 0. Details below. |

## C2 detail

**Expected ends and loops, and what runs them:**

| Expected | Run by a path (rerun here) | Notes |
| --- | --- | --- |
| happy path → `approved` | `smoke`, `gen-approved-1`, `gen-approved-2`: PASS | |
| outline sent back once | `gen-incomplete-2` (PASS; it ends `incomplete` because its stand-in writer fails); `real-main` scripted: PASS `approved` | The default run has no sent-back path that ends `approved`. |
| a section with two fix rounds (reviewer rejects first) | `real-main` scripted, `root.2: Write -drafted-> Review -fixesAsked-> Write … Review -fixesAsked-> Write … Review -acceptedAsIs-> Publish`. The appendix appears in `report.md` (`## Appendix: remaining reviewer notes / ### Second answer / - Give the cost as a figure.`) | Run only by name. No check in `real-main.json` pins the child route or the appendix. |
| final changes to one section, re-spawned | `real-main` scripted (`children: ReportSection 4`, `vars.redo ["1"]`, `visits.Sections 2`); delivered `gen-incomplete-1`: PASS `approved` | A full check rewrites `gen-incomplete-1`, which then does NOT END. |
| cancel at the outline / at the final approval → `abandoned` | `gen-abandoned-3`, `-4` (outline), `gen-abandoned-1`, `-5` (final), `gen-abandoned-2` (brief): PASS | |

**Shown only by the layers:**

- `Review:revise`, `Outline:revise`, `Frame:revise`, the engine ends `failed`, `checkFailed` and `childFailed`, and `FinalApproval:changesAsked` in the default run all appear on the `unproved` lines: "ReportSection: 5 of 12 pair(s) no path's trace takes … Review:acceptedAsIs, Review:revise …" and "TechnicalReport: 8 of 24 … FinalApproval:changesAsked …".
- The proof varies from run to run. The full checks on `a` and `b` say `TechnicalReport 3/6 ends reached`, and `approved` is "no route to it walks with the data". The named-path run on `c` says 6/6.

**Path checks:**

- `AMBIGUOUS smoke: its checks also pass on gen-approved-1, gen-approved-2`. Smoke checks nothing those two don't.
- `real-main.json` `"files": { "report.md": "## Conclusion", "shared/sections/1.md": "## " … }` is vacuous: every `approved` run passes it. It does not check `Review:acceptedAsIs` in a child, the appendix, or that only section 1 changed.
- Every generated path uses one question, so it spawns one child. The parallel fan-out is only tested by `real-main` (3 children, plus 1 re-spawn).

## C4 detail

**Hierarchy:**

- Root `TechnicalReport` has a description, an outcome, and `outputs` `report.md`, `status` and `missing`. Its children write them: `Compose` writes `report.md`, the form rules write `status`, `Sections` writes `missing`.
- `Assembly` is one region with one purpose. It has a description, an outcome, `outputs` `report.md` (written by `Compose`), and local `cells` for body, introduction and conclusion.
- `Sections` is a spawning leaf. The section texts flow up through shared data, not declared outputs. That is acceptable, and the outcome says so.

**Agent context:** each agent's context comes from its ancestors, not hand-written text. The C9 run's prompt `c/.home/real-main/runs/*/instances/root.1/jobs/agent.Review.1.json` (`outcome.call.prompt`) says:

> ## Where this state sits
>
> - Part of the process TechnicalReport — Write a technical report that answers a requester's questions: outline it, write every section at once, assemble it and have it approved. Expected outcome: report.md is the report the requester approved, …
> - Started by its state TechnicalReport › Sections — Have every section written at the same time, each by its own writer and reviewer; … 
>   - variable `outline` = [{"number":1,"question":"Why can retries make an outage worse?", … (cut: the first 2000 of 2144 characters of its JSON)
>   - variable `redo` = [] — The numbers of the sections sent back; empty the first time.
> - Process ReportSection — Write one section of the report and have it reviewed until it is accepted. …
>   - variable `number` = 1 — The section's number in the report.

**Tier and effort:** no agent state sets its own tier or effort, and none uses a vendor `agent.model`. The job file reports `tier: "normal", effort: "medium", model claude-sonnet-5-6`.

| Agent state | tier / effort (inherited from) | Fit |
| --- | --- | --- |
| `TechnicalReport/Outline` | normal / medium (root) | writing and structuring against rules: fits |
| `TechnicalReport/Assembly/Frame` | normal / medium (root) | writing: fits |
| `ReportSection/Write` | normal / medium (process root) | writing: fits |
| `ReportSection/Review` | normal / medium (process root) | judging against bullet points and audience: fits |

**Tools:** Write and Frame have `Read` and `Write`, Review has `Read`, Outline has `read_data` (its outputs are variables).

**Small fault:** Review's `event` enum still offers `acceptedAsIs` (the shared checker's warning `AGENT EVENT`). The prompt forbids it and the rule sends it back, so it costs nothing, but the enum should not list it.

## C9 detail

`check.sh c claude real-main` → `PASS real-main (approved)`. It made 14 agent jobs, all through the claude adapter with no errors:

- Outline: 2 jobs (the outline was sent back once).
- Writer and reviewer for sections 1 to 3, plus a re-spawned section 1.
- Frame: 2 jobs (assembled twice).

Child routes in `c/logs/check/real-main.txt`:
- `root.3: Write -drafted-> Review -fixesAsked-> Write -drafted-> Review -accepted-> Publish`. A real reviewer asked for a fix this time.
- `root.1`, `root.2` and `root.4` were each accepted at first review.

The files the agents wrote match the outcomes:

- `report.md` has the title, an introduction listing the three questions, three sections in outline order, and a conclusion.
- It has no appendix, which is right: every `shared/notes/*.md` is empty.
- The sections are 180 to 193 words. That meets the requester's comment "under 200 words", which reached the writers through `comments`.
- The re-spawned section 1 (`root.4`) holds the requested numeric example ("3 × 3 × 3 = 27 times, so 100 jobs that should make 100 calls make 2,700"), and the conclusion was brought up to date with it.

No real reviewer asked for fixes twice, so the `acceptedAsIs` branch was run only with stand-ins (`d`, `root.2`).

## Findings

1. **skill, high: the generator writes a path it cannot play, and the session cannot keep its fix.**
   - In the full check, `gen-incomplete-1` is always NOT ENDED, so `check.sh <work>` exits 1 on a correct library. The generator gates stand-in rows only by `path` and `attempt`. It cannot make the first `ReportSection` child succeed and the re-spawned one fail, and it regenerates the file over the session's takeover.
   - Session: "FRICTION: the generator gates those rows by path name and visit only, so a path that needs two children of one state to behave differently cannot be played … the generator writes the same name again on each full run (its files carry no `"generated"` mark either)."
   - Fix, in `scripts/shared` (the generator):
     - gate rows by a child's input too (e.g. `when: { "previous": { "absent": false } }`, or the spawn key), or skip generating a route it cannot play;
     - mark every generated file `"generated": true` and never overwrite one without it, as `static.mjs` already does for `smoke.json`;
     - in `reference/testing.md`, say how a takeover survives a full run.
2. **skill, high: a missing required file skips the send-back.**
   - Required file outputs bypass `rounds`. One real writer that returned `drafted` without writing lost the whole report (first real run `incomplete`, `logs/09-check-claude-real-main.txt`). The session's fix then raised four false `FLOW UNSET` and `READ BEFORE WRITE` findings.
   - Session: "FRICTION: the skill leads to an agent's file being a required output, and the engine then fails the state when the file is missing, before `rounds` can send the agent back …" and "FRICTION: that fix then raises four `FLOW UNSET` findings, whose own advice … is what the chart does."
   - Fix: in `reference/agents.md` and `reference/tables.md`, state the pattern for an agent's file: `required: false`, the success rule tests `files["x"] != ""` with a `message`, and `rounds` bounds it. Teach the data-flow check (`static.mjs`, shared `DATA READ BEFORE WRITE`) to accept a read guarded by the writer's success rule.
3. **skill, medium: the scenario's own paths are not written, run or pinned.**
   - The paths that make this scenario distinct (two fix rounds then `acceptedAsIs` with the appendix, final changes to one section) exist only in `paths/real-main.json`. The default run skips that file, and its checks are vacuous (`"report.md": "## Conclusion"`).
   - Every generated path has one question, so it spawns one child. `smoke` is AMBIGUOUS.
   - Fix:
     - `reference/testing.md`: require one scripted path per loop in the source. Each pins a child route (e.g. a `children` check with `ReportSection` route `Review:acceptedAsIs`) or a distinguishing file fragment (`"report.md": "## Appendix"`).
     - `check.sh`: also run `real-*` paths with stand-ins in the default scripted run.
     - The generator: use the path's question count of at least two.
4. **skill, medium: docs that do not match the engine and checkers.**
   - `reference/people.md:16` gives `split(forms.f.value.items, "\n")`. No such overload exists (5 E1 in `logs/01-validate.txt`). Use `lines(x)` or `x.split(",")`. Session: "FRICTION: people.md ("A list") gives `split(…)` … The engine has no such function."
   - `reference/testing.md:36` says `"wait"`, but the checker wants `WAIT` ("expected wait, got WAIT").
   - The same line says agent outputs go in `"outputs"`, but the shared checker reads only `vars`.
   - Fix all three lines.
5. **engine (checker), medium: layer 2 ignores the type of `vars.outline`.**
   - Layer 2 fills `vars.outline` with `["x"]` despite the `cells` schema (array of objects), which gives a false `RULE GAP` and `SET FAILS … No such key: number` on `Sections`.
   - The proof also varies between runs: 3/6 ends on full checks (`a`, `b`) against 6/6 on the named-path run (`c`).
   - Session: "FRICTION: layer 2 fills `vars.outline` with `["x"]` although the chart's `cells` give it a schema."
   - Fix: in `cases.mjs`, draw values from `cells` and `outputs` schemas, and make the proof's sample deterministic.
6. **skill, low:** the bullet "an agent's `event` enum lists `acceptedAsIs`" comes from the agent's outputs being the table's events. In `reference/agents.md`, say to exclude check-only events (those only the check sends) from the agent's enum.
7. **scenario, low:** the "outline sent back once" path is fair. But the expectations do not say that the scripted reviewer must reject twice to reach "accepted as it is", and a real reviewer rarely does. Name in `expectations.md` that this path is scripted, not real-agent.
