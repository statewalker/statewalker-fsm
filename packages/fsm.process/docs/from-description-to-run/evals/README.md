# Evaluating the skill fsm-process-from-description

The skill `.claude/skills/fsm-process-from-description/` turns a written process into a running process library. This folder tests it: each **scenario** is a source to convert; each **iteration** runs every scenario in a fresh session that has only the skill, then an evaluator scores the result; the findings change the skill for the next iteration.

| Folder | Holds |
| --- | --- |
| `scenarios/<id>/source.md` | what the session converts (a procedure, or an existing skill copied verbatim) |
| `scenarios/<id>/expectations.md` | what a good result has, for the evaluator only |
| `criteria.md` | the rubric (C1 to C9) and the evaluation's output format |
| `session-prompt.md` | the prompt each test session gets |
| `runs/<iteration>/<id>/` | a session's work folder (`MAPPING.md`, `processes/`, `paths/`, `RESULT.md`, `LOG.md`, `logs/`) and its `evaluation.md`/`.json` |
| `iterations.md` | per iteration: scores, findings, and the skill changes they caused |

## Scenarios

| Id | Source | Exercises |
| --- | --- | --- |
| s1-purchase-request | a short procedure | forms, approval, a data decision, a send-back loop |
| s2-incident-runbook | a runbook | timers and escalation, agent states, a bounded retry loop, severity routing |
| s3-triage-skill | the root's `triage` skill | an existing skill with its own state machine; outside systems |
| s4-code-review-skill | the root's `code-review` skill | two parallel agent reviews, an optional branch, aggregation |
| s5-report-generation | a document workflow | fan-out of sections in parallel, nested draft/review loops in children, partial redo |
| s6-to-tickets-skill | the root's `to-tickets` skill (unseen: added in iteration 3) | a loop a person drives, agent drafting, publishing in dependency order, a tracker branch, cycle detection |
| s7-followup-skill | the root's `followup` skill (unseen: added in iteration 4) | parallel lanes per repository with sequential issues inside, a bounded review gate per pull request, per-lane human stops, releases, a collected handoff |

## Running an iteration

1. Push the skill to a branch.
2. Start one session per scenario, titled `[FSM-eval] i<n> <id>`, with `session-prompt.md` filled in; each pushes its work folder to its own branch.
3. Fetch each branch's `runs/i<n>/<id>/` and run one evaluator sub-agent per scenario with `criteria.md`.
4. Record the scores and findings in `iterations.md`, change the skill, and start the next iteration.
