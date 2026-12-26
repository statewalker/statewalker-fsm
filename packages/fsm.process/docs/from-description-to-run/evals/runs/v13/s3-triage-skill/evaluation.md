# Evaluation: s3-triage-skill, v13 (Formalize export)

**Total 1 / 24. C9: fail (nothing to run).** The export holds no `processes/` and no `paths/`: Formalize's Draw stage failed (`STAGE FAILED (Draw: Check: the detail of phase-Apply-v1, phase-Decide-v1, phase-Intake-v1 failed its check three times.)`, logs/check/summary.txt). Only `MAPPING.md` (the model, mapped to planned phases) and `RESULT.md` exist. RESULT.md says so honestly ("The work is exported unproved").

## Rerun

Frozen scripts: `/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s3-triage-skill/eval/s3-triage-skill/scripts`; copies `a` and `b` beside them, run one after the other with `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`:

```
== a
VALIDATE FAILED (logs/check/validate.txt):
error: ENOENT: no such file or directory, scandir '.../eval/s3-triage-skill/a/processes'
== b
VALIDATE FAILED (logs/check/validate.txt):
error: ENOENT: no such file or directory, scandir '.../eval/s3-triage-skill/b/processes'
```

No path files exist, so `run-path.sh` has nothing to run either.

## Root cause (from logs/formalize-history.txt)

- Plan wrote a root `agent` block with `tier: "standard"`. Plan's check (`planProblems`, Formalize/lib/merge.ts) does not look at `agent`; Plan.md:60 says only "`agent` (optional) is the root's `{ "tier", "effort" }`", without the allowed values.
- Each Detail child validates its phase inside a harness `<Phase>Alone` whose root copies `plan.agent`. All three failed A6: `error A6 IntakeAlone IntakeAlone: agent.tier: "standard" is not a tier (edge, small, normal, big)` (lines 463, 585, 705).
- The children saw it at once: notes.md "BLOCKED on the plan, not on this phase: plan.json's `agent.tier` is "standard"" (528), "BLOCKING, needs a fix in `plan.json` (not in this phase)" (621), "BLOCKER, not fixable in this phase" (741). The trigger still retried to the bound (3 visits each), then `Detail checkFailed` went to DrawFailed rather than back to Plan.
- Intake's first revise was for an advisory only (line 472).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 0 | No `processes/`; validate errors with ENOENT on both copies. |
| C2 | 0 | No `paths/`; no expected end (readyForAgent, readyForHuman, wontfix, needsInfo, ...) has a run. |
| C3 | 0 | No chart to check against `MAPPING.md`. The model itself is faithful (see below), but the rubric scores the chart. |
| C4 | 0 | No primitives exist. The only tier in the work is the plan's root `"standard"`, which is not a tier; no agent state has a tier or effort (model/states.json has none). No agent prompt exists, so there is no "Where this state sits" section to quote. |
| C5 | 1 | Model-level only: MAPPING.md "Done when" rows are checkable facts (e.g. `ResolveItem: item holds its number, its kind (issue or PR), its category roles and its state roles ...`), and Goals name the children that produce each phase's outcome. No events or event descriptions exist ("no event keys: the charts were not drawn"). The answer to `states:bound:agentChecks` ("after which the run should tell the maintainer what failed") was not turned into an end: "the model names no end for a third failure" (MAPPING.md Loops). |
| C6 | 0 | No triggers or handlers. |
| C7 | 0 | Nothing runs; both copies fail identically at validate, which proves nothing about the process. |
| C8 | 0 | logs/metrics.json: 22 agent calls, 7 reworks (Plan revise 1, Detail revises 6), 1 question round, machine time 1016 s (1084 wall less 68 s expert wait), $8.59; 9 WritePhase calls ($4.89) on an unfixable fault; the run gave up (`ended (unverified)`, Draw failed). Verify was never reached (0 check runs). |
| C9 | fail | No library, so no path through the agent states can be run with `--agent claude`. |

## Expectations

- Roles as ends, not a copy of the label list: **met in the model** (ends readyForAgent, readyForHuman, needsInfo, wontfix, needsTriage, plus listed, setupNeeded, itemNotFound, prsNotCovered, stopped). Not in any chart.
- Agent work (categorise, verify, brief) and people (maintainer decisions, reporter answers): **model only**. The maintainer is in PickItem, SettleConflict, Direct, AnswerRound, ChooseOutcome, ConfirmOverride; the reporter's reply is moved out of the run (needsInfo end; picked up by a later /triage).
- Outside systems modelled and the gap recorded: **met in RESULT.md** (fakes table, disclaimer as a rule on every comment-posting state), none built.
- PR branch: **met in the model** (item kind issue/PR, `prsNotCovered` end, PR diff in GatherContext/VerifyClaim).
- Ends ready-for-agent (with brief), ready-for-human, wontfix, needs-info: **in the model, unproved**.

## Expert answers honoured?

All 22 answers appear in the model (RESULT.md Questions table, MAPPING.md): grilling by the maintainer (AnswerRound), override wontfix reason inferred and shown in ConfirmOverride, no needs-triage applied at start, the agent judging needsGrilling, the maintainer choosing the final outcome, a confirmation before an override, briefWanted asked only on an override, the I4/I37 reading (prsNotCovered). One is only half applied: `states:bound:agentChecks` gives the bound 3 but the end it asks for ("tell the maintainer what failed") is missing (a C5 fault). None was overridden in a chart, since there is none.

## Path checks

None exist; no `AMBIGUOUS` lines to judge.

## Findings

See evaluation.json. The three that matter:

1. **engine (Formalize Plan check)**: validate `plan.agent` tier and effort in `formalize/processes/Formalize/lib/merge.ts` `planProblems`, and list the allowed values in `formalize/processes/Formalize/prompts/Plan.md:60`.
2. **engine (Formalize Detail routing)**: in `formalize/processes/Detail/triggers/detail.ts`, treat an error on the harness root (inherited from plan.json) as a plan fault: no retry, a `planFault` event routed to Plan in `Formalize/process.fsm.json`, instead of three wasted tries per phase and DrawFailed.
3. **engine (Formalize Detail/States checks)**: do not spend a try on an advisory alone (Detail/triggers/detail.ts), and require every bounded agent loop in the model to name its end after the last failure (States stage check and prompt).

No session `FRICTION:` lines exist in this export (no LOG.md); the skill text (SKILL.md:83) is right about tiers, so no skill change is needed for this failure beyond having Formalize quote it.
