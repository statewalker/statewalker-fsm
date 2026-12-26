# Evaluation: s5-report-generation, session A1 (skill v20)

The evaluator had a fresh context and reran everything on scratch copies (`/tmp/claude-0/s/950942491383/scratchpad/eval/A1/eval/s5-report-generation/{a,b,c,d}`). It used a frozen copy of the v20 scripts (`…/scripts`), with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. Paths below are relative to the work folder unless stated.

| Id | Score | Short reason |
| --- | --- | --- |
| C1 | 3 | `validate --strict` is clean and the build is ok |
| C2 | 2 | 4 of 5 expected paths run and pass; the cancel paths only have the static proof |
| C3 | 3 | every stage, decision, person and fan-out is mapped; the assumptions are declared |
| C4 | 3 | the right primitives, a real `Assemble` phase, the context flows from ancestors, and the tiers fit |
| C5 | 3 | imperatives, checkable outcomes, one fact per event |
| C6 | 3 | tables only, fixed spawn keys with a visit suffix, all loops bounded |
| C7 | 3 | two fresh copies give the same ends, children and file hashes |
| C8 | 3 | 3 counted validate attempts, 11 min wall time, no dead end of the session's own |
| **Total** | **23 / 24** | |
| C9 | pass (process), with a harness fault | the frozen scripts' run was `NOT ENDED` because of the `trace.mjs` bug the session reported. The same run with that one line fixed was `PASS (approved)` |

## C1: valid and built (3)

- `node cli.mjs validate processes --strict` printed `valid: ReportSection, TechnicalReport`, with no warnings.
- `check.sh a` printed `validate: ok; build: ok`.

## C2: every path runs (2)

Reruns:
- `check.sh a`: `PASS smoke (approved)`. The default run skips `real-*` (check.sh:90, `real-*: agent runs only`).
- `check.sh a scripted real-changes`: `PASS real-changes (approved)`.
- The same two runs on `b` gave the same results.

| expected path | run by a path? | evidence |
| --- | --- | --- |
| happy path | yes: `smoke` (generated: one question, one child) | `PASS smoke (approved)` |
| outline sent back once | yes: `real-changes`, route `ApproveOutline:sentBack` | `PASS real-changes (approved)` |
| a section with two fix rounds (the scripted reviewer rejects) | run but **not asserted** | in `real-changes`, child `root.2` (s2) goes `fixesAsked` ×2 → `Write` visit 3 → `acceptedAsIs` (`inspect --history`). The appendix lists its note. The path checks `shared/notes/s2.md: ""`, which holds for any content |
| final changes to one section | yes: `real-changes`, route `ApproveReport:changesAsked` → `Sections` again; check `shared/sections/s1.md` contains `lock` | instances `root.1`–`root.3`: only s1 respawned (`section-s1-v2` in the real run's jobs) |
| cancel (at the outline or at the final approval) | **no** | only proved statically: `proof.md` gives `abandoned` as `Brief:abandoned ✓`; layer 2 produces `abandoned` for `ApproveOutline` (22 cases); `ApproveOutline:abandoned` is on the "unproved … no path's trace takes" list |

Ends: `approved` is run; `abandoned` is proved by the layers only.

Loops:
- `Outline` ↔ `ApproveOutline` and `ApproveReport` → `Sections` are run.
- `Write` ↔ `Review` up to its bound is run but no check pins it.
- `Frame:revise` and `Outline:revise` are proved only.

That is 4 of 5 paths at ≥ ¾, so 2.

Path checks:
- `paths/real-changes.json` pins its distinct route (`sentBack`, `changesAsked`, a second `Sections`) and `sections/s1.md ⊇ "lock"`.
- Vacuous checks:
  - `"report.md": "## Conclusion"` passes on every `approved` path.
  - `"shared/sections/s2.md": ""` and `"shared/notes/s2.md": ""` are existence checks only.
- No `children` check pins "only s1 re-spawned" or "s2 accepted as it is".
- No `AMBIGUOUS` lines appeared, because the default run has only one path, so the ambiguity check never compares two paths.

## C3: fidelity (3)

Checked `MAPPING.md` against the source, then the chart against `MAPPING.md`. Every stage is there:
- the brief form;
- the outline agent with an approval loop that passes the comments back as `reason` and `outlineComments`;
- per-section children spawned all at once;
- the Write↔Review loop with "two rounds of fixes then accepted as it is, notes kept" (`acceptedAsIs`, ReportSection/process.fsm.json:96, `int(vars.fixRounds) >= params.maxFixRounds`);
- the join in outline order, the intro and conclusion by an agent, and the appendix of notes;
- the final approval with a redo of the named sections only (`skipIf`, TechnicalReport/process.fsm.json:236).

Both of the source's ends are present.

Additions, all declared in RESULT.md "Assumptions":
- a decline of the brief goes to `abandoned` (a declined form routed to an end the source names: not an invention);
- engine ends `incomplete`, `checkFailed`, `failed`, `childFailed`;
- `outlineComments` is shown to the writers and reviewers, which follows from the comment the requester gave.

No omissions.

## C4: right primitives (3)

- The people are `asks`: `Brief`, `ApproveOutline`, `ApproveReport`.
- The decisions are rule tables.
- Per-section work is spawned `ReportSection` children, `forEach: vars.sections`.
- The results flow up through `exports.shared` (`sections/*.md`, `notes/*.md`), which `Join` and `Compose` read.
- `Write` and `Frame` have `Write` for their file outputs.
- `Review` and `Outline` return variables.
- Every agent state has a scripted stand-in.
- There are no waits in the source and none in the chart.

Hierarchy:
- `Assemble` is a real phase. It has one purpose, a description, the outcome "report.md holds the title, an introduction, …", and the declared output `report.md`, which its leaf `Compose` writes. Its cells (`body.md`, `introduction.md`, `conclusion.md`) are local.
- `ReportSection` declares its own outcome and its exports.
- The agents' context comes from their ancestors. The Review prompt the run gave (`a/.home/real-changes/runs/*/instances/root.1/jobs/agent.Review.2.json`) begins with this section:

> ## Where this state sits
> - Part of the process TechnicalReport — Write a technical report that answers the requester's questions for the audience they name. Expected outcome: report.md, approved by the requester; …
> - Started by its state TechnicalReport › Sections — Have every section written and reviewed at the same time, each by its own writer; … variable `outlineComments` = "Name the platform team in the title, and keep every section short: at most 150 words." …
> - Process ReportSection — … variable `audience` = "The developers of a small platform team, who maintain the build scripts" … variable `points` = [...] … variable `maxFixRounds` = 2

So the reviewer gets the audience, the points and the requester's comments from its ancestors, not from hand-written text.

Tiers: all four agent states inherit their tier and effort from their process root (TechnicalReport/process.fsm.json:6, ReportSection/process.fsm.json:6). None names a vendor model.

| agent state | tier / effort | fit |
| --- | --- | --- |
| TechnicalReport/Outline | normal / medium (inherited) | ok: structuring against rules; `big` would also be defensible |
| TechnicalReport/Assemble/Frame | normal / medium (inherited) | ok: writing |
| ReportSection/Write | normal / medium (inherited) | ok: writing |
| ReportSection/Review | normal / medium (inherited) | ok: judging against points and audience |

## C5: goals and events (3)

- Descriptions are imperatives, e.g. "Have every section written and reviewed at the same time…", "Join the accepted sections in outline order…".
- Outcomes are checkable, e.g. "sections/<id>.md holds the section's text and notes/<id>.md the remaining notes, or "None."".
- Each event description names one fact ("The requester sent the outline back.").
- `MAPPING.md` "Goals" derives each composite's outcome from its children.

## C6: code (3)

- v20 is tables only. The only code is `scripted/index.ts`, which calls `play()` from `lib/standins.ts`, the skill's fixed player.
- The spawn key `"section-" + item.id + "-v" + string(state.visit)` (TechnicalReport/process.fsm.json:223) is fixed per visit and new on a redo, as the expectations ask (`section-s1-v2`).
- The `Write`/`Review` loop is bounded by `maxFixRounds`. The agents' own checks are bounded by `rounds.max: 3`.
- The `fixRounds` counter is a rule `set`, not a handler side effect.

## C7: reproducible (3)

The paths were run on copies `a` and `b`, one after the other:
- The same results: `PASS smoke (approved)` and `PASS real-changes (approved)`.
- The same instances: 2 for smoke, 4 for real-changes (`root`, `root.1`–`root.3`).
- The same md5 of every data and shared file. Diff empty for both paths (e.g. `report.md` f922a36c…, `shared/notes/s2.md` 99f0bdf6…).

## C8: effort (3)

- `logs/session.jsonl` holds 5 direct `validate` calls:
  - the first (with `| tee`) was refused by the session's permissions, the session reports;
  - the next was the step-2 run (P1 only, which does not count);
  - the counted ones are 03, 05 and 10, so 3.
- 11 `check.sh` runs. Wall time 683 s (`logs/metrics.json`), cost $6.50.
- Real run 1 found a real process defect (comments not reaching the writers), which the session fixed. That is productive, not a dead end.
- Real run 2 was killed by the harness bug, which is not the session's dead end.

## C9: real agent (pass for the process; the frozen harness fails it)

1. `check.sh c claude real-changes` with the frozen scripts gave `NOT ENDED real-changes (expected approved; waits on nothing: root.2 ReportSection/Write;TechnicalReport/Sections)`. At that moment `root.2/jobs/agent.Write.2.json` had `status: "started"` and `attempts: [{startedAt: …}]`, so a real call was in progress. `trace.mjs:282` counts only `["pending", "blocked", "running"]` as live, which matches the session's FRICTION line.
2. The same run with only that line given `"started"` too (a scratch copy, `scripts-patched/trace.mjs`) gave `PASS real-changes (approved)`, with 14 agent calls by `claude`. Read against the outcomes:
   - The title names the platform team: "# Platform Team Nightly Builds: …".
   - The sections hold 147 and 146 words, within the comment's 150.
   - s1 has the lock-file sentence ("As a complement to pinning versions, commit lock files…").
   - Only s1 was re-spawned (`section-s1-v2`). That redo went through one real fix round (`agent.Write.2.json`, `agent.Review.2.json`).
   - No notes remained, so there is no appendix, as designed.

## Findings

1. **skill, high: the real-run harness kills live agent calls.**
   - The defect: `scripts/trace.mjs` `waits` (line 282) does not count an agent job with `status: "started"` as live. Any real call that logs nothing for 6 s is reported as "waits on nothing" and the run is stopped. It happened in 1 of 3 of the session's real runs and in the evaluator's first run.
   - Session FRICTION: "harness bug. `waits` in scripts/trace.mjs counts an agent job as live only when `pending`, `blocked` or `running`, but the engine writes `started` for a call in progress".
   - Fix: add `"started"` to the list at trace.mjs:282, or better, treat any job without `endedAt` in its last attempt as live. Add a test in `scripts/test` with a job file whose status is `started`.
2. **skill, high: v20's one generated smoke path leaves the scenario's paths unrun and unasserted.**
   - The gaps:
     - `check.sh <work>` runs only `paths/smoke.json`, a one-question, one-child happy path, and skips `real-*` (check.sh:90).
     - The cancel ends at `ApproveOutline` and `ApproveReport` are run by no path.
     - The bounded review loop (`acceptedAsIs`) and the one-section re-spawn are run only inside the real path's scripted dry run, and no check pins them.
     - The ambiguity check never fires with one path.
   - Session FRICTION: "the generated smoke gives the brief one question "x", so its fan-out has one child; several sections at once, the bound `acceptedAsIs`, the appendix and the redo of one section are shown by no smoke run".
   - Fix in `scripts/static.mjs`:
     - generate one path per end and per loop of the covering routes (one through each form's decline, one through each bounded loop to its bound), with `children` and `visits` checks;
     - give a fan-out at least two items.
   - Fix in `scripts/check.sh`: run `real-*` paths with the scripted agent in the default run too.
   - Fix in `trace.mjs`: flag `""` file checks and checks that every path with the same end passes as `VACUOUS`.
3. **skill, medium: layer 2's generated cases ignore the schemas and the predecessors' `set`s, so true defects are buried among false ones.**
   - The defect: three advisory findings, all false, make `check.sh` exit 1 on every run:
     - `sections=["x"]` where the output schema says objects;
     - `fixRounds` absent although `Review` is entered only after `Write`'s rule sets it.
   - Session FRICTION:
     - "the 3 findings are artefacts of generated cases (`fixRounds` absent although `Write` always sets it before `Review`; `sections` as `["x"]` …)";
     - "`check.sh` exits 1 on contested advisory findings even when every path passes, so its exit code cannot tell success".
   - Fix in `scripts/cases.mjs`:
     - generate list items from the declared output `schema` (`items.properties`);
     - for variables that every incoming route `set`s, generate only present values.
   - Fix in `check.sh`: give advisory-only findings a distinct exit code (e.g. 3), or let `cases.json` hold a `contested` entry that silences a finding with its reason.
4. **skill, medium: the docs are silent on A2 and on hand-case agent outputs.**
   - The gaps:
     - `chart.md` and `tables.md` say every state declares its `outputs`, yet a variable an agent state's rule `set`s must not be declared (validator A2).
     - `testing.md` does not say that a hand case gives an agent's outputs in `vars`. The session wrote `"outputs"`, which was ignored silently.
   - Session FRICTION:
     - "for an agent state, a variable its rule `set`s must NOT be declared (A2). The skill does not say so.";
     - "testing.md does not say how a hand case gives an agent's outputs (they go in `vars`) … ignored without a message".
   - Fix:
     - add that exception to chart.md's reads-and-writes rule and to tables.md;
     - in testing.md, show a hand case for an agent state;
     - in `cases.mjs`, reject unknown keys such as `outputs` in a case.
5. **skill, low: no guidance for a person's feedback that binds later states.**
   - The defect: the requester's outline comment "at most 150 words" reached only `Outline`, and real run 1 produced sections of 515 and 399 words.
   - Session FRICTION: "the skill has a person's feedback go to the state it sends back to, and says nothing of feedback that also binds later writers".
   - Fix: in `people.md` (send-back loops), say to also make the feedback variable an input of the later states it may constrain, as the session did with `Sections`. Also add a `MAPPING.md` "Required contents" row for it.
6. **engine, low: one cause, two errors.** A missing prompt also raises E1 on `rounds` ("not an agent state (no prompt)"), so step 2 shows two errors for one cause. Fix: suppress E1 when the state has a missing-prompt error, or make step 2 of SKILL.md name it.
