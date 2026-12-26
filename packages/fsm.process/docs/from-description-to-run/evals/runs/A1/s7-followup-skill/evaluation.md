# Evaluation: A1 / s7-followup-skill (skill v20)

Evaluator with a fresh context. Every check below I ran again myself, on copies of the work folder (`…/scratchpad/eval/A1/eval/s7-followup-skill/{a,b,r}`), using a frozen copy of the v20 scripts (`alternatives/A-skill/skill/scripts`, last changed in commit `7453f351`) with `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | In short |
| --- | --- | --- |
| C1 | 3 | `valid: FollowUp, Gate, Lane`, with no warnings, both with and without `--strict`; the build succeeds |
| C2 | 2 | 6 of the 8 expected items pass on a scripted path, 7 of 8 when the real-agent path counts; `nothingToDo` is only proved by the layers |
| C3 | 2 | everything in the source is in the chart; one move has no stated reason (the lane asks for the branch itself, so a parked PR holds back every release) |
| C4 | 2 | the primitives are right, and so are most tiers; the root is a flat chart of 19 leaves, composites declare no `outputs`, and two tiers are off |
| C5 | 2 | descriptions are imperatives, outcomes can be checked, events name one fact; `progress.md` breaks its own outcome by listing filed issues twice |
| C6 | 3 | tables only, fixed spawn keys, every loop bounded, the only imports are the stand-in player |
| C7 | 3 | two fresh runs gave the same route, 9 instances each, and byte-identical data files |
| C8 | 2 | 5 direct validate runs; two dead ends (real run 1 killed by the harness, and a `PATH=` run the permissions refused) |
| C9 | pass | rerun with `--agent claude`: `PASS real-queue (completed)`, 15 agent calls |

**Total: 19 / 24.**

## C1: valid and built (3)

- `node cli.mjs validate b/processes` printed `valid: FollowUp, Gate, Lane`. The same with `--strict` printed the same.
- `cli build b/processes --home …/buildhome` produced bundles for FollowUp (`ee22945a…`), Gate (`024a279e…`) and Lane (`7012e211…`).
- In `check.sh` the line was `validate: ok; build: ok`.

## C2: every path runs (2)

`check.sh a` and `check.sh b` (the frozen scripts) each printed `PASS smoke (waitingOnHuman)`.

The route each run took (`a/logs/check/smoke.txt:107-118`):

- root: `… NextRelease:next → GateRelease → ReleaseVerdict:cleared → Publish:released → … ReleaseVerdict:firstPublish → AskHuman:asked → … Report:waitingOnHuman`;
- `root.1` (core): two issues in sequence;
- `root.1.1`: `Judge -reverify-> Fix -fixed-> AfterFix -recheck-> Review … Judge -merge`, a critical finding fixed and re-verified;
- `root.1.2`: `Judge -mergeAfterFix-> Fix -> AfterFix -mergeNow`;
- `root.2` (app), running at the same time as `root.1`: `IssueVerdict -held-> … NextIssue -branchNeeded-> AskBranch -renamed-> …`;
- `root.2.1`: `reverify` twice, then `Judge -passesSpent-> Park`, the three-pass limit;
- `root.2.2`: `Judge -reproduce-> Review`.

How each expected end and loop was checked:

| expected (expectations.md) | run by a path | only proved by the layers |
| --- | --- | --- |
| end: all merged and released (`completed`) | `paths/real-queue.json`, with the real agent only (PASS, C9). With stand-ins the same path FAILs: `FAIL real-queue (files fixtures/.server/log.jsonl: missing …)`, because stand-ins write no host log | proof.md:12 |
| end: some waiting on human (`waitingOnHuman`) | smoke, PASS | |
| end: nothing to do (`nothingToDo`) | none | proof.md:7 `Collect:nothingToDo ✓` |
| failures routed (`checkFailed`, `failed`, `childFailed`, the gate's breakdowns) | none | proof.md and the routes layer ("unproved … Claim:checkFailed, Judge:failed …") |
| two lanes at once | smoke (`root.1`, `root.2`) | |
| a lane with ≥ 2 issues in sequence | smoke | |
| a critical finding fixed and re-verified | smoke `root.1.1` | |
| the three-pass limit reaches Waiting on human | smoke `root.2.1` | |
| a release with a brand-new package | smoke `ReleaseVerdict:firstPublish → AskHuman` | |

That is 6 of 8 items passing on a scripted path (7 of 8 with the real path), which is at least ¾: score 2.

**The path checks themselves.**

- `smoke.json` pins the root route (22 steps) and lines of `progress.md`, `report.md` and `shared/lanes/app.json`. It pins **no child route**: none of the child loops the scenario asks for has a `children` or `visits` check. That covers re-verify, three passes, reproduce and `AskBranch`. They happen in the trace but are not asserted. Only the `report.md` line about `acme/app#12` depends on the three-pass end, and only indirectly.
- With a single scripted path, `check.sh` printed no `AMBIGUOUS` line. The checks are not vacuous, but they are thin.
- `real-queue.json` pins the effects on the host (`"op":"merge"`, the close of #4, the publish, `<!-- gate:`, and `!"issue":"acme/queue#5"`). Those are good, discriminating checks.

## C3: fidelity (2)

I checked `MAPPING.md` against `source.md`, then the charts against `MAPPING.md`. Every stage is there:

- collect, check and order, with set-aside reasons (`Collect`, whose rule counts each issue once);
- claim and prepare;
- the lane brief;
- parallel lanes (`Lanes` spawns one `Lane` per repository);
- issues in strict sequence (`NextIssue`/`LogIssue`);
- the gate: risk, a fresh reviewer each pass, judging by the rubric with class d for new authority and fail-open raised to at least high, merge / mergeAfterFix / re-verify bounded by `maxPasses` / Waiting on human;
- releases in layer order, gated, then publish, `npm view`, a first publish and an untrusted 404 each going to `AskHuman`;
- the hand-off: progress comment, note only when needed, link, `ready-for-human` or a Wayfinder comment, and the report.

Narrowings that are stated with reasons, and so cost nothing:

- batching is marked out of scope, with its context-window reason (`MAPPING.md:45`);
- the gate runs inside the `Lane` child (`MAPPING.md:44`);
- the merge order between repositories is not enforced (`MAPPING.md:42`).

**−1:**

- The source says the lane "stops for that repository and **hands back**", and then the coordinator asks for another branch. In the chart, the lane itself asks (`Lane/AskBranch`, reached by `NextIssue:branchNeeded` while `branchBlocked` holds, in `Lane/process.fsm.json`). The lane therefore does not hand back.
- Because `Lanes` joins every child (`children.all(c, … c.end == "handedBack")`), one parked pull request holds back the gate, publish and hand-off of **every** repository until a person answers.
- `MAPPING.md:26` maps the row without listing it under "Moved". The expectation "the lane hands back … the other lanes go on" is only half met: the other lanes go on working, but their releases wait.

Nothing is invented beyond the stated assumptions (`RESULT.md` "Assumptions"). The 2 h agent timeouts are a workaround for the harness, and the session says so.

## C4: right primitives (2)

What is right:

- The person is an `asks` form (`AskBranch`, `roles: ["human"]`).
- Data decisions are tables: `NextIssue`, `IssueVerdict`, `ReleaseVerdict`, `AfterFix`, `NeedsHuman` and the others.
- Per-repository work is spawned children: `Lanes` spawns over `vars.lanes` with key `"lane-" + item.id`.
- The gate is a spawned child, `Gate`, with key `"gate-" + slug(item.ref)`.
- Agent work is prompts with stand-ins in `scripted/standins.json`.
- `Write` is given exactly to the states that write files: `Brief`, `WriteNote`, `Review`, `Judge`, `WorkIssue` and `Fix`.
- A child's result reaches its parent: `HandBack` writes the shared file `lanes/<id>.json`, which `Gather` reads; `RecordGate` writes `gates/<id>.json`, which `IssueVerdict` and `ReleaseVerdict` read.
- Outside systems are fakes: `fixtures/bin/gh` and `fixtures/bin/npm`.

**Hierarchy (−1).**

- `FollowUp` is one flat chart of 19 leaves, with no phase composites for collect/prepare, lanes, release and hand-off.
- The three composites (`FollowUp`, `Lane`, `Gate`) declare `outputs = null`. Their results travel up as shared files written by handlers, not as declared outputs that their leaves write.
- Agent context does flow from the ancestors' descriptions and inputs, with no hand-written text. This is from the smoke run, in `instances/root.1/jobs/agent.WorkIssue.1.json`:

  > ## Where this state sits
  >
  > - Part of the process FollowUp — Resolve a set of follow-up issues spread over several repositories: claim, fix, gate, merge, release, hand off. Expected outcome: Every issue is merged and closed, set aside with its reason, or waiting on human with its steps; …
  > - Started by its state FollowUp › Lanes — Run one lane per repository, all at once. Expected outcome: Every lane handed back: its result is in lanes/<id>.json.
  >   - variable `request` = "acme/plans#2" — …
  >   - variable `lanes` = [{"id":"core",…},{"id":"app",…}] — The lanes.
  > - Process Lane — Work one repository's issues strictly in sequence, each through the gate, then hand back the repository's version pull request. Expected outcome: …
  >   - variable `repo` = "acme/core" — …  variable `branch` = "followup-session" …

  A lane's agent sees every lane's issues, through the parent's `lanes` input. That is harmless, but it is noise.

**Tiers and efforts.** These are inherited from the root (`normal`/`medium`) unless the state sets its own. No state sets a vendor `agent.model`. The real run resolved them to Sonnet (normal), Opus (big) and Haiku (small).

| state | tier / effort | fit |
| --- | --- | --- |
| FollowUp/Collect | normal / medium (inherited) | ok: checking and ordering by rules |
| FollowUp/Claim | small / low | ok |
| FollowUp/Prepare | normal / medium (inherited) | ok |
| FollowUp/Brief | normal / low | ok |
| FollowUp/Publish | normal / medium (inherited) | ok |
| FollowUp/AskHuman | small / low | ok |
| FollowUp/Checkpoint | normal / low | ok |
| FollowUp/WriteNote | normal / medium (inherited) | ok |
| FollowUp/PostNote | small / medium | ok |
| FollowUp/FlagTicket | small / low | ok |
| Lane/WorkIssue | big / high | ok: code across files |
| Lane/LandIssue | small / low | ok: mechanical |
| Lane/OpenVersion | normal / medium | ok-ish: a lookup; small would do |
| Gate/NameRisk | small / low | **too low**: naming the risk classes of a diff is judgment, not extraction |
| Gate/Review | big / high | ok: an adversarial review |
| Gate/Judge | big / high | **high**: judging against a written rubric is normal / medium by the rubric |
| Gate/Fix | big / high | ok |
| Gate/Park | small / low | ok |

## C5: goals and events (2)

What holds:

- Descriptions are imperatives ("Collect the follow-up issues…", "Take the lane's next issue…").
- Outcomes are checkable facts ("gates/<id>.json holds the decision, the head commit, the record…").
- Event descriptions name one fact ("The gate's decision read merge.").
- `MAPPING.md` "Goals" ties each part of a composite's outcome to the leaves that produce it.

**−1:**

- `ComposeProgress`'s outcome promises "a Filed: line per issue filed". The rule concatenates every lane log's `filed` and every gate's `filed` with no dedupe, and the gate's `filed` takes `judged[].reason` for `action == "file"`, which includes findings that refer to an issue already filed.
- Smoke `report.md`: `Filed: acme/core#30: the login test is flaky` appears twice.
- The real run's `progress.md:10-11` lists `acme/queue#8` twice, while the fake records four `create-issue` ops (#7, #8, #10, #11).
- `RESULT.md` also shows the session misread layer 1: Gate's proof `NameRisk:failed → Park:parked → RecordGate:cleared` (`proof.md:16`) is impossible. The session noticed and said so, to its credit.

## C6: code (3)

- There is no trigger or handler code (v20 is tables only).
- `scripted/index.ts` only exports `play("<State>")`. The imports, over all files, are `../lib/standins.ts` and `../scripted/standins.json`.
- Spawn keys are fixed: `"lane-"+item.id` and `"gate-"+slug(item.ref)`.
- Loops are bounded:
  - review by `maxPasses` (`Judge:passesSpent` when `int(vars.pass) >= params.maxPasses`);
  - `reproduce` once per pass (`asked`);
  - `revise` by rounds;
  - the per-item loops by list length.
- The only loop with no bound is the person's re-ask (`AskBranch`), and a person is in it.

## C7: reproducible (3)

- `check.sh a` and `check.sh b`, one after the other, gave output identical apart from timings (`diff` printed `SAME`).
- Both have 9 instances, the same route for every instance, and the same md5 for every file under `instances/*/data/` (21 files, `diff ad bd` printed `DATA SAME`).
- Only logs and snapshots differ, because they hold timestamps.

## C8: effort (2)

From `LOG.md` (lines 8–46) and `logs/metrics.json`:

- 5 direct `validate` runs and 11 `check.sh` runs;
- 2595 s of wall time, $11.03, 245 turns.

Dead ends:

- Real run 1 was killed by `check.sh` (`NOT ENDED … waits on nothing: root.1.1 Gate/Review`), and the session waited about 9 min on it.
- A direct `PATH=… cli run --agent claude` was refused by the permissions.

With ≤ 6 validate runs and dead ends, the score is 2.

## C9: real agent (pass)

`check.sh r claude real-queue` ran detached on a fresh copy. It printed `PASS real-queue (completed)`, with 15 agent calls. The route was:

- root: `… ReleaseVerdict:cleared → Publish:released → … Checkpoint:checkpointed → NeedsHuman:clear → Report:completed`;
- `root.1` (one issue);
- `root.1.1` (`Judge -merge`);
- `root.2` (the version PR's gate).

The known harness bug (`trace.mjs:282` treats only `pending`/`blocked`/`running` as live, while the engine writes `"started"`, `src/core/job-records.ts:206`) did **not** trigger. The session's 2 h `timeout` on every agent state hides it, so I did not need to patch my scratch copy. There is one run to report.

What the agents wrote, read against the outcomes, from the fake's `world/.server/log.jsonl`:

- A claim comment went on `acme/queue#4` naming the session branch `followup-session`. This is the fix from run 1.
- PR #6 was created. The gate record was posted on #6 **before** `merge`, and the merge used `matched` = `head` = `27f791c9…`. Then the close comment and `close acme/queue#4`.
- `acme/queue#5` (the duplicate) was untouched.
- Version PR #9 was gated, with its record posted, then merged. Then `publish @acme/queue@1.0.1`.
- The `Progress:` comment went on `acme/plans#7`.
- `report.md` begins `## Blocked on you\n\nNothing.`.
- The reviewer (`root.1.1/data/review.md`) tested the change through `npm pack` and install ("Production path"). It filed two real pre-existing release-path faults in the fake as out of scope (F1, F2, medium, class `none`).

Not run by a real agent: `AskHuman`, `Fix`, `FlagTicket`, `Park`, `PostNote` and `WriteNote`. That leaves no real loop: no fix, no re-verify. The one defect seen is the duplicated `acme/queue#8` line under C5.

## Findings

1. **skill, high: `scripts/trace.mjs` (`waits`, line 282) ignores the job status `started`.**
   - What it causes: `check.sh` kills a healthy real agent after 6 quiet seconds.
   - From the session: "FRICTION: `check.sh` kills a healthy real agent that logs nothing for 6 seconds. `trace.mjs waits` looks for jobs with status `pending`, `blocked` or `running`; the engine writes `"status": "started"` …" (`LOG.md:29`).
   - The cost: one wasted real run, and a 2 h `timeout` pasted onto all 18 agent states of the library to get around the check (`LOG.md:33`). That changes the process.
   - Fix: add `"started"` to the live statuses in `trace.mjs`, and add a test in `scripts/test` with a `started` job.
2. **skill, high: layer 2 and the data flow give false findings no correct library can silence, and layer 2 is not deterministic.**
   - From the session: "FRICTION: `cases.mjs` fills `vars.release.repo` and the like independently, absent included … `cases.json` cannot silence them: 'cases: ok' cannot be reached" and "`static.mjs` scans the text of a `write` for `vars.x`, so a read guarded by `has(vars.x)` … is still reported `FLOW UNSET`" (`LOG.md:20-21`).
   - The same library gave 17 findings in the session's `logs/15-check.txt`, and in my reruns 17 (with earlier traces in `logs/check/`) or 23 (on a fresh copy). The extra six include `Claim: nothingToDo … No such key: setAside`, though `Collect` always outputs `setAside`. Case counts halve too (`Lanes: 24 of 68` against `12 of 34`).
   - Fix:
     - in `cases.mjs`, generate an object variable whole, from the shapes its writers' `set`/outputs give it, and drop "absent" for a variable every route in writes;
     - in `static.mjs`, treat `has(vars.x) ? … : …` and `"x" in files` as guards;
     - make the case generation independent of `logs/check/*.trace.json`, or say in `testing.md` that it is seeded by them.
3. **skill, medium: the one scripted path proves the root's route but asserts none of the child loops the scenario's tests ask for, and two of the three ends run on no scripted path.**
   - The smoke path has no `children` or `visits` checks. `completed` runs only with the real agent, since its dry run FAILs on host-log checks: "`FAIL` only on the checks of the host's log, which stand-ins never write" (`LOG.md:26`). `nothingToDo` runs on none.
   - Fix:
     - In `static.mjs`/`paths-needed.mjs`, give the generated smoke path one `children` route check per child loop it takes (`reverify`, `passesSpent`, `reproduce`).
     - In `testing.md`, generate one short scripted path per end that a decision rule reaches (here `nothingToDo` and `completed`), not just one smoke path.
     - In `agents.md`, let host-log `files` checks be marked real-only, so that the dry run of `real-*.json` can PASS.
4. **skill, medium: the hierarchy is left flat.**
   - `FollowUp` has 19 leaves and no phases, and no composite declares `outputs`. Children report through handler-written shared files instead.
   - Fix: `chart.md` should require a phase composite once a chart passes about 7–9 leaves, with a description, an outcome and declared `outputs` its leaves write. It should show a child's result as the child root's declared output, not as a shared file.
5. **skill, medium: `chart.md` contradicts the validator.**
   - From the session: "FRICTION: `chart.md` says 'Every state declares its reads and writes: `outputs` for what it writes' …; the validator refuses exactly that on an agent state (A2)" (`LOG.md:14`).
   - Fix: in `chart.md` (and `tables.md`), say that an agent state does not list the variables its rules `set`, since the engine infers them.
6. **skill, low: the layers' proof claims an end through a route no run can take.**
   - Gate `cleared`: `NameRisk:failed → Park:parked → RecordGate:cleared` (`proof.md:16`). From the session: "'Every end proved' is weaker than it reads" (`LOG.md:44`).
   - Fix: in `layers.mjs`/`static.mjs`, carry the `set` values of the steps before into each step's case, or mark the proof as "per step" in `proof.md`'s header.
7. **skill, low: no guidance on deduplicating accumulated lists.**
   - The result is the duplicated `Filed:` lines (C5).
   - Fix: in `tables.md`, show the idiom for appending to a list variable without duplicates (`filter(x, !acc.exists(…))`), and that an agent's output should return issue references rather than prose reasons for such lists.
8. **skill, low: step 2's "done when only A3" is wrong for agent states with `rounds`.**
   - Each such state also reports E1 until its prompt exists (`LOG.md:9`). Fix: in `SKILL.md` step 2, say "A3, plus E1 for `rounds` on a state with no prompt yet".
9. **scenario, low: the expectations say "the lane hands back" but do not say whether the branch question may be asked inside the lane.** The model's choice, a form inside the child, is reasonable, except that it holds back every release. The expectations could name that consequence.
