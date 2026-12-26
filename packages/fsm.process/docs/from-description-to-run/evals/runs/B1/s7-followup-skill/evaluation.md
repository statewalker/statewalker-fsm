# Evaluation: B1 / s7-followup-skill (alternative B, hybrid)

Evaluator: fresh context. Everything below was rerun on copies in `/tmp/claude-0/s/447329204693/scratchpad/eval/B1/s7-followup-skill/` (`a`, `b`: the work folder as delivered; `c`: the C9 copy with fakes added by the evaluator), with a frozen copy of the skill's scripts (`…/scripts`) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`. One change to the frozen copy: `scripts/trace.mjs:282` now counts `"started"` as a live job status (`["pending", "blocked", "running", "started"]`). Without it a real-agent run ends `NOT ENDED … waits on nothing` a few seconds in, because the engine writes `started` for a running agent job.

**Scores:** C1 3 · C2 0 · C3 2 · C4 2 · C5 2 · C6 3 · C7 3 · C8 0. **Total 15/24.** C9: **pass**, on a narrow path (see below).

## Reruns

| run | result |
| --- | --- |
| `check.sh a` | `validate: ok; build: ok`; `routes: ok (FollowUp 41 pairs, 16 covering routes; Lane 82 pairs, 42 covering routes)`; `cases: ok (32 table leaves, 18774 cases, 84 from cases.json)`; `FAIL smoke (route Progress:noTicket: not found after Gather;route Closing:ticketTurn: not found after Note;route UpdateTicket:revise: not found after Note)` |
| `check.sh b` | the same lines; the same FAIL |
| smoke route taken (a and b) | `Collect -collected-> Prepare -prepared-> Brief -briefed-> Lanes -settled-> Gather -gathered-> Progress -toTicket-> Checkpoint -checkpointed-> Note -noteNotNeeded-> Closing -ticketDone-> Report -landed-> (end)`; `ended (landed)` |
| `check.sh c claude real-offline` | `PASS real-offline (waitingOnHuman)`, about 5 minutes, 20 real agent calls |

## C1 Valid and built: 3

`logs/check/validate.txt` (a): `valid: FollowUp, Lane`, no `warning` or `error` line. The build printed both digests, and `check.sh` printed `validate: ok; build: ok`. The session also reports `validate --strict` clean (LOG.md, 18 runs).

## C2 Every path runs: 0

`paths/` holds one file, `smoke.json`. The shell generated it (`"smoke": true`). It ends on the expected end `landed` on both fresh homes, but **check.sh reports it as FAIL**: its `route` pins `Progress:noTicket` then `Closing:ticketTurn` and `UpdateTicket:revise`, `UpdateTicket:checkFailed`, `HandoffMissed:missed`, `Report:landed`. That route goes through the chart's keys, but no data can take it: `noTicket` holds only when `rootTicket` is empty, and the smoke params give `acme/plans#40`. A `missed` step always ends on `waitingOnHuman`. RESULT.md says the same.

Against `expectations.md`, none of the required paths exists: two lanes at once, a lane with two issues in sequence, a critical finding fixed and re-verified, the three-pass limit, a brand-new package, and the ends `waitingOnHuman` and `nothingToDo`. Under the brief, the agents write no test paths and the layers carry the proof. The layers do prove that every pair is on a covering route (`routes: ok`). They also prove that the tables give every event (`cases: ok`). But `unproved FollowUp: 31 of 41 pair(s)` and `Lane: 63 of 82 pair(s)` are taken by no path's trace. The session ran 18 whole-library trials in scratch copies (RESULT.md table), but it kept none of them, so I could not rerun any. By the rubric's share (0 of 8 expected paths covered and passing), the score is 0. The defect sits in the shell's generator rather than in the library. Still, the folder carries no path that passes.

## C3 Fidelity: 2

`MAPPING.md` covers every step of the source. Collect checks open / no live claim / not duplicate, and sets an issue aside with its reason. Ordering by layer and within a lane is agent work. Prepare covers attach, clone, deferred bugs and release mechanics. Brief covers the lane brief and batches checked against `batchSize`. Lanes spawns one child per repository. A lane works strictly in sequence (`Next`). Claim and Work follow, then Gate (NameRisk, Review, Judge, Fix, bounded by `maxPasses`, `reproduce` once per head). Merge comes next, then the version PR through the same Gate, MergeVersion and ConfirmPublish with `npm view`. `brandNew` and `trustMissing` lead to Waiting on human. The handoff is Gather, Progress, Checkpoint, Note, CommitNote, Closing/UpdateTicket (`ready-for-human`, the Wayfinder variant) and Report. The "along the way" rules sit in the prompts. Out-of-scope sentences are given with their reason ("in the background", `disable-model-invocation`). The gate sits in the child, with a MAPPING row giving the reason (no lane waits for the slowest one at a join); the expectations allow that.

−1, an open defect that the shell's last reviewer found and nobody fixed (`RESULT.md`, `### Review`, "Verdict: revise"; `Verified: no`). When `Work` ends `stuck`, `failed` or `checkFailed` with a pull request open, the PR is lost. `Lane/prompts/Work.md:16` asks for `pr` "also when stuck with one open". But Work's `stuck` rule (`Lane/process.fsm.json:1573-1580`) sets only `cause`, `detail` and `filed`. `Next` has reset `pr` to `""` (`:1063`), and `PostWaiting` sets `blocked: vars.pr != ""` (`:3769`). So the lane goes on to the next issue on the same branch, over an open pull request. The source forbids exactly that: "never restart the branch over an open pull request". This is the source's most common stop (CI that cannot go green).

Not counted as inventions, because they are reasoned and flagged: the poll for lower layers (`Landing`/`Hold`, 20 s, `maxLooks` 1440, "the figure is assumed"), and "a lane that is stuck … the item waits on the human". One small reading: when `Checkpoint` fails, the run goes `HandoffMissed → Report` and skips the note and the `ready-for-human` label (seen in the C9 run). The source does not order that.

## C4 Right primitives: 2

- People: the branch question is a form (`Lane/Branch`, asks, `reask` when the same branch is named again). Data decisions are tables (`Next`, `Landing`, `Closing`, `Settle`, …). Per-repository work is spawned children (`FollowUp/Lanes`). The C9 run shows both lanes starting at 16:45:33. The child's result reaches the parent through `shared/settled/<id>.json`, read by `Gather`. The wait is a timer (`Hold` `after: {"20s": "lookAgain"}`). Every agent state has a prompt and a scripted stand-in.
- Tools: `Work` and `Fix` change code across a repository, but they hold only `read_data`, `Bash` and `Read`: no `Write` or `Edit`. They have to write code through shell heredocs. Agents that write files (`Brief`, `Judge`, `Note`, `DraftWaiting`) do have `Write`.
- Hierarchy: there are three composites. `FollowUp` and `Lane` are roots, and `Lane/Gate` is a real region with one purpose (description, outcome, its own cells). `FollowUp` is flat, with 13 leaves and no phases (collect / prepare / run / hand off). No composite declares `outputs`. Results go up through root `cells` and shared files, not through declared composite outputs. This follows the skill's own rule (`reference/chart.md:9`: "Do not group by topic or phase alone"), so I count it as a minor gap only. Agents still get their context from their ancestors. Here is the "Where this state sits" section of `agent.Judge.1` (smoke run, `a/.home/smoke/runs/*/instances/*/jobs/agent.Judge.1.json`):

  > ## Where this state sits
  > - Part of the process FollowUp — Resolve a set of follow-up issues spread over several repositories, one by one: claim, fix, gate, merge, release, hand off. Expected outcome: Every issue is merged and closed, waits on the human with the exact steps to take, or was set aside with a reason; …
  > - Started by its state FollowUp › Lanes — Run one lane per repository, all at once: … - variable `repositories` = [{"repo":"acme/core","layer":1,…}] … - `lane-brief.md` (the parent's file, not in your folder) — The lane brief every lane works from.
  > - Process Lane — One repository's lane: its issues strictly in sequence, … Lanes and reviewers share one container: give what you start its own port (port 0), stop only processes you started, never by name, …
  > - Inside Lane › Gate — The merge gate on the pull request handed back: one fresh reviewer, the coordinator's judgement of every finding, the lane's fixes, at most maxPasses review passes. …

- Tiers. Every agent state has a tier and an effort, its own or inherited from the root (`normal`/`medium`). None names a vendor `agent.model`.

  | state | tier / effort | fit |
  | --- | --- | --- |
  | FollowUp/Collect | normal / high | ok (checks and ordering; high is generous) |
  | FollowUp/Prepare | normal / medium | ok |
  | FollowUp/Brief | normal / medium | ok |
  | FollowUp/Checkpoint | small / low | ok (posting) |
  | FollowUp/Note | normal / medium | ok (writing) |
  | FollowUp/CommitNote | small / low | ok |
  | FollowUp/UpdateTicket | small / low | ok |
  | Lane/Claim | small / low | ok |
  | Lane/Work | big / high | ok (code across files) |
  | Lane/VersionPr | normal / medium | ok |
  | Lane/Gate/NameRisk | normal / medium | ok |
  | Lane/Gate/Review | big / high | ok (adversarial review of code) |
  | Lane/Gate/Judge | big / high | **over**: judging against a stated rubric is normal/medium |
  | Lane/Gate/Fix | big / high | ok |
  | Lane/Merge | normal / low | ok-ish (a mechanical merge; small/low fits better) |
  | Lane/MergeVersion | normal / low | ok-ish (same) |
  | Lane/ConfirmPublish | normal / medium | **over**: a check with clear rules (`npm view`) is small/low |
  | Lane/DraftWaiting | normal / medium | ok (writing) |
  | Lane/PostWaiting | small / low | ok |

- Path checks. The only path, `smoke`, pins a route and an end and nothing else: no `files`, `vars` or `children`. `AMBIGUOUS` cannot show with a single path. `paths-needed` reports `59 crossings, 0 covered`. No path pins what would make it distinct (two lanes, the gate loop, a release).

## C5 Goals and events: 2

The leaf descriptions are imperatives ("Collect the issues: …", "Judge every finding by the rubric and decide …"). Outcomes are mostly checkable facts ("prepared holds, for every repository, its checkout, its deferred bugs and its release mechanics"). Each event names one fact ("The coordinator set every named issue aside."). MAPPING `## Goals` shows how each composite's outcome comes from its children. Minor gaps: `Lane/Gate`'s description is a noun phrase ("The merge gate on the pull request handed back: …"), not an imperative. The decision leaves' outcomes are "Routed on …" (`Next`, `Closing`, `Landing`), which describe a routing rather than a checkable fact.

## C6 Code: 3

There is no trigger or handler code. Every leaf is an events table (`Lane/scripted/index.ts`, `FollowUp/scripted/index.ts` only bind stand-ins: `import { play } from "../lib/standins.ts"`). Every loop with no person in it is bounded: Gate by `maxPasses` with `reproduce` once per head (`reproducedFor`), Hold by `maxLooks` (`looks: int(vars.looks) + 1`, a table `set` evaluated on the transition, reset per pull request in `Next`), and the revise loops by the engine's check bound. `Branch`'s re-ask is unbounded, but a person is in it.

## C7 Reproducible: 3

Both copies ended `landed` on the same route, each with 3 instances (root and two lanes). Every data file has the same md5 in both (`I/data/{lane-brief.md, lower-lanes.md ×2, progress.md, record.md ×2, report.md, results.json, verdict.md ×2}`, `shared/settled/acme-app.json`, `acme-core.json`). Only job, snapshot and log files differ, by timestamps and ids.

## C8 Effort: 0

`LOG.md` counts 18 direct `validate --strict` runs (rows 1-18; "Totals: 18 validate runs by hand"), besides 15 layer runs, 8 mapping lints and 18 whole-library trials. One trial "stopped on outdated trial data". The shell sent the work back twice (`logs/shell/metrics.json`: `designTurns: 3`, `reworkCalls: 4`, `reviews: 3`, all three `done:sentBack`), and the run ended `"end": "unverified"`. Wall time was 1546 s and cost 17.91 USD. More than 10 validate attempts, so the score is 0.

## C9 Real agent: pass (narrow)

The session has no `paths/real-*.json`. RESULT.md says why: it lacks fakes for `gh`, `npm` and the git origins. To keep real agents from reaching GitHub, I added to copy `c` (the work folder is unchanged):

- `fixtures/bin/gh`, a fake that reads issues from `fixtures/tracker/issues.json`, clones from `fixtures/repos/` and refuses every write ("offline");
- `fixtures/bin/npm`, which refuses;
- `fixtures/setup.sh`, which builds two git origins;
- `paths/real-offline.json`, the smoke params with no route and `expect: waitingOnHuman`. The root ticket links `acme/core#12` (bug), `acme/core#9` (feature), `acme/app#31` and `acme/app#28` (closed duplicate).

Result: `PASS real-offline (waitingOnHuman)`, with route `Collect -collected-> Prepare -prepared-> Brief -briefed-> Lanes -settled-> Gather -gathered-> Progress -toTicket-> Checkpoint -revise-> Checkpoint -checkFailed-> HandoffMissed -missed-> Report -waitingOnHuman->`. Against the outcomes:

- `Collect` set `acme/app#28` aside ("the issue is CLOSED, its body says 'Closed as duplicate of #31' …") and ordered core#12 before core#9.
- `Prepare` cloned both repositories.
- Both lanes ran at once (16:45:33).
- Each Claim failed on the refused comment and went to DraftWaiting → PostWaiting → Unposted. Each issue ended on the waiting list with steps (`shared/settled/*.json`).
- `report.md` leads with "## Blocked on you".

The run did not cover the agent loop (Work, Gate, Review, Judge, Fix, Merge, release): `not run by a real agent here: CommitNote ConfirmPublish Fix Judge Merge MergeVersion NameRisk Note Review UpdateTicket VersionPr Work`.

One fault the run showed. `Claim.md` says "When the tracker cannot be reached, return nothing", so the cause reaching `DraftWaiting` is the engine's `No such key: event`. The human's steps then read "Fix the claim step so that it returns `event` …" (`c/.home/real-offline/runs/*/instances/root.1/data/waiting.md`) instead of "the tracker refused the comment".

## Expectations, one by one

| expectation | met? |
| --- | --- |
| Collect from a start input; checks; set aside with reason; ordering as agent work → ordered lanes | yes (`Collect`, `collected` rule; C9 run) |
| One child per repository at once; issues strictly in sequence; batches | yes (`Lanes` spawn; `Next`; `batch`/`batchIssues`) |
| Gate per PR, not merged into the lane's work: fresh reviewer, judging, verdict with bounded re-verify, Waiting on human | yes; gate in the child, reasoned in MAPPING |
| Waiting on human per issue stops the lane's branch, others go on, run not failed | partly: correct after a gate or merge stop, **not** after `Work` stuck/failed with an open PR (C3) |
| Release per repo: gate, publish, `npm view`; brand-new and 404 → waiting note | yes (`VersionPr`, `Gate`, `MergeVersion`, `ConfirmPublish`, `brandNew`, `trustMissing`) |
| Hand off collects everything; `ready-for-human` | yes (`Gather`, `Progress`, `Note`, `UpdateTicket`), but skipped when Checkpoint fails |
| Outside systems as agents with tools or fakes, never assumed | agents with `Bash`; no fakes delivered |
| Ends: all merged; some waiting; nothing to do; failures routed | yes in the chart (`landed`, `waitingOnHuman`, `nothingToDo`, `checkFailed`, `failed`, `childFailed` → Gather) |
| Tests: two lanes, two issues in sequence, critical re-verified, three-pass limit, brand-new package | **none kept as paths** (the smoke path covers two lanes and two issues in sequence, but it FAILs) |

## Expert answers

There were none: `questionRounds: 0`, no `logs/shell/r<n>-*` files, and RESULT.md says "No question was asked". Nothing to honour.

## Findings

1. **skill, high.** A failure route drops an output the prompt asks for. `Work.md` asks for `pr` "also when stuck", and no rule on `stuck`/`failed`/`checkFailed` keeps it, so an open PR is lost and the branch is reused. Fix: in `.claude/skills/fsm-process-from-description/reference/agents.md` (the outputs section), add "every output a prompt asks for on an event is set by that event's rule, failure events included; an outside effect the agent may already have made (an open pull request) is recorded on every route out". Add a lint to `scripts/layers.mjs` (or `flow.mjs`): an output the prompt names for an event that no rule of that event reads.
2. **skill, high.** Effort: 18 hand validate runs, one after every layer run, including turns that changed only prompts or RESULT.md. Fix: in `SKILL.md` step 5, have `check.sh --routes --cases` run `validate --strict` first and print it (one command), and say "validate by hand only after a chart change". The session's FRICTION: "`tables.md` and `chart.md` say every state declares what it writes; `validate` (A2) refuses an agent state that declares a variable its own rules `set`". Fix `reference/chart.md:9` and `reference/tables.md` to state the A2 exception: a variable set by a state's rules is declared in the composite's or root's `cells`, not in the state's `outputs`.
3. **skill, medium.** No pattern for a bounded poll, and the rule layer does not know timers. FRICTION: "`waits.md` says nothing of a poll. The wait for lower layers had none until the review"; "a leaf that waits for its `after` is reported as a GAP … `scripted/standins.json` therefore holds one sample row for `Hold`". Fix: add a "poll with a bound" shape to `reference/waits.md` (a decision leaf with a `looks` counter and a `max…` parameter, a waiting leaf with `after` and a rule, the `late` end). In `scripts/cases.mjs`, treat a leaf with `after`/`at` as `WAIT` when no rule matches, instead of a GAP.
4. **skill, medium.** "Return nothing" as an agent's failure signal makes the cause opaque. The C9 run's human steps said "fix the claim step" when the tracker refused the comment. Fix: in `reference/agents.md` / `outside.md`, have an agent that touches an outside system return an explicit `unreachable` event with `obstacle` (routed where `failed` goes), so the waiting note names the real cause.
5. **skill, low.** `reference/children.md:24` puts the coordinator's gate in the parent after the join. That makes every lane wait for the slowest one, and the session had to argue against the skill (FRICTION: "a join makes every lane wait for the slowest one. The gate sits in the child"). Fix: also allow a per-child gate when children run concurrently and the coordinator's work does not compare siblings.
6. **engine, medium.** A rule cannot read a shared path computed at run time (E1). A child therefore cannot watch its siblings' `settled/*.json`, and the session built a file-listing leaf plus a 20 s poll. Fix: allow a glob or a parameterised shared read in rules, or a "siblings settled" engine event.
7. **engine, low.** The engine writes job status `started` for a running agent job, but `scripts/trace.mjs:282` treats only `pending`/`blocked`/`running` as live, so every real-agent check ends `NOT ENDED … waits on nothing`. Fix: add `started` there (done in the evaluator's frozen copy).
8. **scenario, low.** `expectations.md` and the evaluator's C4 brief want phase composites with declared `outputs`. `reference/chart.md:9` says not to group by phase alone. Align them: either the skill asks for phases with outputs, or the rubric accepts a flat root when no cells are shared.

## The hybrid: top three changes

1. **The smoke generator picks an infeasible route** (`alternatives/B-hybrid/bin/smoke.mjs`). It takes "the root's first covering route" from the chart's keys and pins it. Here that route needs `rootTicket` empty and given at once, so the one path FAILs while the run ends correctly. Fix: run the stand-ins with `smoke-params.json` first and pin the route actually taken, or try the next covering route until the scripted run takes it. Never emit a route the data excludes; at worst, drop `route` and keep `expect`.
2. **The last send-back is never acted on** (`processes/Hybrid/process.fsm.json`, the rounds bound / `maxRounds` in `process.json`). The third review found a real C3 defect, and the run ended `unverified` with it open, so a resumed design turn costing about 2 minutes was all that stood between this and a fix. Fix: after the last review, resume the design session once more with the findings and run the Check only (no new review), or raise `maxRounds` to 3. Also make `Verify.md` re-check the previous round's fixes first, so that each round's findings converge.
3. **The Design prompt does not keep the session's trials or count its validates** (`processes/Hybrid/prompts/Design.md`, item 2 "No test paths"). The session ran 18 whole-library trials in scratch copies and threw them away, which left C2 at 0. It also ran validate 18 times. Fix: let the session save the trials it already runs as `paths/trial-*.json` (expect only, no route), so check.sh reruns them; or have the shell's Check turn each trial's params into a path. Add "run `validate --strict` only after a chart change; the layers run is enough after a prompt change".
