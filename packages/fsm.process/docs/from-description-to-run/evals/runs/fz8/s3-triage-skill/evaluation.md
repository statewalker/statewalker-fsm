# Evaluation: fz8 / s3-triage-skill (Formalize run that ended `childFailed`)

The run exported only `logs/`. To score it, the library the run left was taken from its home, `fzi/fz8/s3-triage-skill/home/runs/36c7589e…/instances/root.21/data/out/`: the Paths child's copy of the chart, the 19 prompts and the stand-in player. It holds no paths, fixtures or stand-in rows. The root's own copy (`instances/root/data/out`) has the same chart and prompts. It was copied to `eval/s3-triage-skill/{a,b}` and checked with `frozen-fz8`'s CLI and a copy of its `check.sh`. As an extra, it was also checked with `frozen-v1`'s layers (copy `c`).

## Why it ended `childFailed`

Formalize ran Read, then Model (one round of 20 questions, all answered in 61 s), then Draw: Plan, then Slice/Detail/Merge/Validate three times, plus GapReview. Then Make/Build spawned the Paths child (`root.21`). That child made one agent call, **WritePaths**, which ran from 14:19:36 until its `timeout: 20m` fired at 14:39:36 (root.21 history step 86 `timedOut`, step 87 `failed`). The root's `Make/Build` routes `childFailed` to the end, so the run ended there.

What the agent was doing, from its progress lines:

- 14:19 to 14:23: it read the charts and wrote the paths.
- 14:23:16 to 14:33:51: a 10.5 min silence, the first `check.sh` run over **every** path, at the default 300 s per path. The agent's own 10 min command limit cut it off. The agent then said: "The 10-minute limit cut off the first full run, but most paths had already executed. I'm reading their traces and fixing the three paths that need an empty `answers` list."
- 14:33:53 to 14:39:16: a second run, 5.4 min. The timer then cancelled the job (`jobs/agent.WritePaths.1.json`: `"status": "cancelled"`).

None of the agent's files reached the engine, so `root.21/data/out` has no `paths/` and no `scripted/standins.json`. This is fz7's finding 3 again. fz8's `WritePaths.md` said "run only the paths you wrote or changed … never every path", and on a first call that means every path.

**Does the final v1 (d18ed484, `frozen-v1`) fix the cause?** Mostly, but not fully.

What v1 fixes:
- `Paths/prompts/WritePaths.md` now asks for far fewer paths: one happy path, a path per `NEEDED` data-flow crossing, hand cases, expert-decided events and person-loop repeats. Routes, bounds, send-backs, declines and re-asks are left to layers 1 and 2.
- It says "run only the paths you wrote or changed, one or two per call, with a short limit (`CHECK_LIMIT=30 …`) … (fz8d/s5: calls of all paths at the default limit stalled the stage for 19 minutes)".
- `check.sh:140` ends a path at once on a missing stand-in row (`NOT ENDED … no stand-in row`).

What v1 does not fix:
- The 20 min timeout is still fatal and loses every file. `Paths`: `["WritePaths","timedOut","TimedOut"]`, `["TimedOut","failed",""]`. `Formalize`: `["Build","childFailed",""]`.
- The per-call limit is advice in a prompt, not enforced.
- On this chart, v1's layers report "30 crossings, 0 covered, 30 no path checks", so WritePaths would still have a lot to write.
- v1's layer 2 would refuse this chart for a false `IMPURE` (see the findings).
- v1 has not been run on s3.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate …/instances/root/data/out/processes --strict`: `valid: Triage`. `check.sh a` (after adding an empty `scripted/standins.json`, which WritePaths would have written; without it validate reports `error P6 … lib/standins.ts:21: imports "../scripted/standins.json", which is not a file of the process`): `validate.txt` gives `valid: Triage`, `build.txt` gives `Triage 332a8e52…`. |
| C2 | 0 | No path exists. `check.sh a`: `FAIL * (path file is not valid JSON)` (no `paths/*.json`). Every end in the expectations is unrun: ready-for-agent with a brief, ready-for-human, wontfix, needs-info. v1's layer 1 on copy `c`: `routes: ok (Triage 147 pairs, 55 covering routes)`, so every pair is reachable on a covering route, but nothing ran. |
| C3 | 2 | The chart covers the source. It reads the setup and refuses a missing mapping (`TellSetup` → `setupMissing`). It interprets the request (`RouteRequest`: attention, list, item). The attention list shows `[PR]`/`[issue]`, the external-PR filter and the three buckets. Role conflicts go to `SettleConflict`. GatherContext and Recommend lead to the maintainer's direction (`GiveDirection`), with unusual transitions flagged and confirmed (`AssessmentConfirmUnusual`). Verification is `VerifyClaim`; grilling is `Grill` (AskRound ↔ AnswerRound, a person loop), then `SettleOutcome`. The override is `PlanOverride` → `ConfirmChange`. There are five outcome writers, plus the three wontfix kinds and needs-triage. The disclaimer is in every prompt that posts a comment (PostAgentBrief, PostHumanBrief, PostTriageNotes, the three Close*, ApplyNeedsTriage). The PR is `request.item.type`/`setup.prsInScope`, and the side files are parameters (`agentBriefGuide`, `outOfScopeGuide`). Lost point: no MAPPING.md or RESULT.md (`check.sh`: "MAPPING.md: missing or empty"), so the trace from source to chart and the recorded outside-system gap (an expectation) are missing, and there is no fake tracker. |
| C4 | 2 | `asks` for the maintainer (PickItem, SettleConflict, GiveDirection, AssessmentConfirmUnusual, AnswerRound, SettleOutcome, ConfirmChange); CEL decisions (MappingProvided, RouteRequest, CheckRoles, NeedsGrilling, RouteOutcome, RouteWontfix, ExaminationStopped); no code. Hierarchy is much better than fz7: the root has 5 phases, each with an outcome and `outputs` (Request: setup, request, message; Assessment: item, target, status; Examination: target, status, message; Override: target, status; Outcome: message, appliedLabels, itemClosed), with sub-phases of one purpose (NeedsAttention, AssessmentContext, AssessmentDirection, Grill, OutcomeWontfix). No `cells` are declared, though. Tiers (own or inherited): small/low for ReadSetup, Interpret, ReadItem, SetStartingRole, ApplyReadyForAgent; normal/medium for ListReady, ShowAttention, GatherContext, Recommend, PlanOverride, PostAgentBrief, PostHumanBrief, PostTriageNotes, CloseImplemented, CloseRejectedBug, CloseRejectedEnhancement, ApplyNeedsTriage; normal/high for VerifyClaim; big/high for AskRound (it edits GLOSSARY.md/ADRs through the Skill tool). These fit. ListReady could be small. No `agent.model`. Lost point: no agent state has a scripted stand-in (no rows) and there is no fake tracker; C4 asks for both. "Where this state sits" cannot be quoted: no run of Triage exists. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable (root: "The maintainer's request is answered with a list, or the named item carries the roles, comment and closing the maintainer settled on, or the run says why nothing was applied."). Lost point: there are no MAPPING.md Goals, and several `set`/`reason` expressions read keys a valid input may lack. v1 layer 2: `SET FAILS … GiveDirection: undecided … No such key: number` (`vars.request.item.number` when the item came from the attention list); `SET FAILS … NeedsGrilling: settled … No such key: category`. |
| C6 | 3 | No triggers or handlers, CEL tables only. Agent loops are bounded by `rounds` (each agent leaf's `revise` self-loop). The Grill loop goes through the maintainer (AnswerRound can decline). The ConfirmChange ↔ PlanOverride loop goes through the maintainer. |
| C7 | 1 | `a` and `b` give identical `validate.txt`, `build.txt` (same hash `332a8e52…`) and `summary.txt`. But no path ran, so the reproducibility of runs was not shown. |
| C8 | 0 | The run gave up: `end: childFailed` after 2291 s machine time (2355 s wall less 65 s expert wait = 38.2 min) and $11.95. 27 agent calls, `reworkCalls` 2 (Validate's send-back of every phase for outputs required in two writers; GapReview's send-back of 4 phases). Verify never ran. Baselines: skill i17 22/24 in 22.5 min; fz6 20/24 in 25.5 min at $7.68; fz7 17/24 in 34.8 min at $6.90. |
| C9 | not run | No `real-*` path and no fixtures. With no fake `gh`, a real-agent run would act on the real issue tracker (`issueTracker`), an outward-facing action. |

**Total: 13 / 24. C9: not run.**

## Path checks

There are none. v1's `paths-needed` on copy `c` names what a path set should check: 30 crossings, e.g. `Triage: file item.json (ReadItem → SettleConflict, GatherContext, …)` and `Triage: var target (…)`.

## Expert answers (20)

The chart honours each answer that can be checked without a run:
- `cast:who-is-grilled` (the maintainer): AnswerRound is an ask.
- `cast:who-takes-ready-for-human`: the run ends at `readyForHuman`.
- `outside:tracker-access`: the `issueTracker` parameter, gh by default.
- `outside:config-location`: the `trackerConfig` parameter, defaulting to its usual place.
- `outside:agent-brief-doc` and `outside:out-of-scope-doc`: the `agentBriefGuide` and `outOfScopeGuide` parameters.
- `outside:skills-access`: AskRound has the `Skill` tool.
- `outside:repo-writes`: changes are left uncommitted.
- `states:route:RouteRequest`: a question is answered with a list.
- `states:implemented:Recommend`: wontfix is recommended, then the maintainer directs.
- `states:skip-verify:GiveDirection`: `override` → Override.
- `states:unconfirmed:NeedsGrilling`: `unconfirmed` → SettleOutcome.
- `states:after-grilling:SettleOutcome`: the maintainer names the state.
- `states:decline-after:AnswerRound`: Grill `declined` → ExaminationStopped → `stillInTriage` → ApplyNeedsTriage.
- `states:condition:ConfirmChange`: a confirmation before applying.
- The four `gap:conflict:*` answers: override first, briefs asked when going to ready-for-agent without grilling.

None is overridden.

## Findings

See `evaluation.json`. The three that matter most:

1. **A WritePaths timeout ends the run and loses everything.** Fix in `formalize/processes/Paths/process.fsm.json` (timedOut → CheckPaths/Publish with what was written) and `formalize/processes/Formalize/process.fsm.json` (Build `childFailed` → Report, unverified).
2. **WritePaths ran every path inside one 10 min Bash call.** v1's prompt asks for one or two per call, but nothing enforces it. Fix in `.claude/skills/fsm-process-from-description/scripts/check.sh` (cap the names and the limit for the stage) and `formalize/processes/Paths/prompts/WritePaths.md`.
3. **v1's `cases.mjs` IMPURE test matches `now` inside the literal `"apply-now"`**, so this chart would fail v1's layers. Fix at `scripts/cases.mjs:26/391`.
