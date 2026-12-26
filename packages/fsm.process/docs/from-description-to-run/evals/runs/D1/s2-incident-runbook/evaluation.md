# Evaluation: D1, s2-incident-runbook

**Total 16/24. C9: fail.** The chart follows the source, but the runbook's own escalation (nobody acknowledges) ends `failed` at run time, and no generated path shows it.

Everything was rerun on two fresh copies with a frozen copy of the scripts. Modified test copies are named where used.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on both copies; no warning; `logs/validate-strict.txt`: `valid: Incident`. |
| C2 | 1 | 12 of 14 paths pass. Of 7 expected routes, 4 are covered and pass: SEV1 resolved, false alarm, rediagnose bound, backup acknowledges (reached by a decline, not a timeout). SEV3 does not end (`engineer-confirm-not-back`: `waits on nothing: Incident/CommanderConfirm`). SEV2 with a postmortem and both pages timing out have no path. RESULT.md lists the timeouts as unproved pairs but does not say why they were not tested. |
| C3 | 2 | Every stage, person, branch and timer is in the chart and in MAPPING.md; the four open routes were asked and recorded. One point off for the `alert` default `(monitoring gave no alert text)`: not in the source, and it lets an incident start with no alert. It is recorded as a departure. |
| C4 | 2 | People are `asks`, waits are `after: 15m`, severity routing is an event table, agents have `Write` and stand-ins. The chart is flat (12 leaves, no composite), though the two pages, and mitigation with its confirmations, are phases with shared data. Details below. |
| C5 | 2 | Descriptions are imperatives and events mostly one fact. Weak outcomes: `PostmortemNeeded` ("A SEV3 is resolved; a SEV2 goes to the postmortem") describes routing and omits SEV1, which bypasses it; `Postmortem` ("holds the drafted postmortem") names no content, and only non-emptiness is checked. |
| C6 | 1 | `Escalate`'s write fails when diagnosis.md is absent, so a source end is unreachable from its source route (below). Otherwise sound: rounds and rediagnoses are bounded, rules are pure, no handler code. |
| C7 | 3 | Same result line for all 14 paths on both copies. End, steps, children, files and variables are identical in the 12 recorded traces; the two stalled paths stall at the same state. |
| C8 | 2 | 2 `compile --check` runs, 4 `check.sh` runs, 320 s machine time. One dead end: the third check run hung on the refused `alert` parameter and was stopped. The four runs were used up and the result left unverified. |

## The escalation failure

In a copy with both timers cut to 2 s and no answers:

```
FAIL       x-timeout-both (expected escalated, got failed)
route: Incident > PageOnCall -unanswered-> PageBackup -unanswered-> Escalate -failed-> (end)
"check":"error","message":"the entry of Escalate failed: write[0].content: No such key: dia...
```

- Declining both pages, which needs no timer, fails the same way.
- Guarding the read with `"diagnosis.md" in files` makes both end `escalated` with the right escalation.md.
- In the same copy, a timeout followed by the backup's acknowledgement passes. With stand-in files that match their severity, both `engineer-confirm` paths and a hand-written SEV2 path with a postmortem pass, so that routing is right and the generated samples are wrong.

## Hierarchy, context and agents

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | yes: writing and judging |
| `Postmortem` | normal | medium | yes: writing |

The root declares diagnosis.md, postmortem.md, escalation.md, severity and mitigationNotes as outputs, and its leaves write them. No `agent.model` is set. The prompt of `agent.Diagnose.1.json` (C9 run) says:

> ## Where this state sits
>
> - Process Incident — Take a monitoring alert through acknowledgement, diagnosis and mitigation to a closed or escalated incident. Expected outcome: The incident is resolved (with postmortem.md for SEV1 and SEV2), closed as a false alarm, or escalated with escalation.md.

With no composite, that is all the inherited context; the prompt's inputs and brief supply the rest, partly repeating each other.

## C9

- **The session's path fails:** `real-resolved` is `NOT ENDED`, waiting on `EngineerConfirm`. It passes no alert, so Diagnose honestly wrote "SEV2 (provisional)", while the path only answers the incident commander.
- **With a real SEV1 alert added in a copy, it passes:** `PASS real-alert (resolved)`, both agents run. diagnosis.md has its three sections, and postmortem.md stays within the alert, diagnosis and notes and marks unknowns.

## Path checks

- Each path pins its full `route`, which makes it distinct; check.sh printed no `AMBIGUOUS` line.
- The `files` check (three diagnosis headings) is the same in every path and tells nothing between them.
- No path checks postmortem.md or escalation.md. `escalated` gets there by the engineer declining to decide, not by missed pages.

## What the model could not express

- A form for the very person who acknowledged: it addresses the role `engineer`, and the message names who acknowledged (departure).
- A sample value for a required start parameter: the writer used a product default instead (departure).
- One agent sample per severity, consistent between the file and the variable (not recorded as a departure).
- A deadline test with a shortened timer (not recorded as a departure).
- The paging itself is only the form (assumption).

Missing from the library against the source: a working escalation when nobody acknowledges.

## Findings

`skill` here means the D compiler, its schema or its writer guide. The run has no `FRICTION:` lines.

1. **skill, high.** Compiler: the source's own escalation (nobody acknowledges) ends `failed`, not `escalated`. The generated Escalate write reads files["diagnosis.md"], absent on that route; in a `write` the engine throws `No such key`. Reproduced with both timers at 2s, and with both pages declined at the original route. The guide tells the writer an absent file reads as "".
   - Fix: packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/chart.ts: when compiling write contents and paths (line 351), rewrite each files["p"] whose read is optional to ("p" in files ? files["p"] : ""). Tested on the generated chart: both paths then end `escalated`. Until then correct packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/writer/GUIDE.md:22.
2. **skill, high.** Compiler: both engineer-confirm paths never end. A decision's example changes the stand-in's outputs.severity (SEV2/SEV3) but not its diagnosis.md sample (SEV1), so the outcome's own check rejects the row; the unkeyed default row then answers SEV1. No passing path reaches SEV2 or SEV3. With consistent samples both pass.
   - Fix: packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/artifacts.ts, witness(): apply the changed value to the row's file samples too, or let an outcome carry one example per enum value (packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/model.schema.json, writer/GUIDE.md); evaluate each generated row against its outcome's check at compile time and report a mismatch as a model problem.
3. **skill, high.** Compiler: coveringRoutes ends with routes.slice(0, 14), silently dropping `postmortem-needed-postmortem-due` (the only SEV2 postmortem) and `page-backup-unavailable` (which would have exposed the Escalate failure). Deadlines over 5s are never routed, and RESULT.md does not say the 15-minute timers are untested or why; it only lists them as unproved pairs.
   - Fix: packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/routes.ts:204: remove the cap or order source ends and branches before decline variants, and report anything dropped; in usable(), route `after` deadlines, run in a test copy of the chart with short timers.
4. **skill, medium.** The generated paths pass no value for a parameter without a default, so the run is refused. The writer spent a hung check run on it, then put a placeholder default in the product: an incident with no alert text now starts instead of being refused. The generated real-agent path uses that placeholder, so the agent answered SEV2 while the path is scripted for SEV1, and C9 fails.
   - Fix: packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/artifacts.ts generatePaths and the real-* path in compiler/compile.ts: fill params from a parameter `example` (add it to packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/model.schema.json and require it in writer/GUIDE.md when there is no default); have a real path answer for either confirmer.
5. **skill, low.** Weak checks: diagnosis.md `contains(outputs.severity)` accepts a file naming all three levels (the real agent's did); postmortem.md is checked only as non-empty; no path checks escalation.md or postmortem.md.
   - Fix: packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/writer/GUIDE.md: ask for headings on every agent-written file and a check on the section's line; packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/compiler/artifacts.ts: add every file the route writes to the path's `files`.
6. **engine, medium.** files["p"] for an absent declared file reads as "" in an event rule but throws `No such key` in a `write`; validate --strict and the layers accept it. packages/fsm.process/docs/authoring.md does not state the difference.
   - Fix: packages/fsm.process/src/definitions/event-tables.ts and the entry in src/core/instance.ts: give entry expressions the same "" for a declared absent file, or make validate report an unguarded read of an optional file in a write; have the cases layer evaluate writes.

The writer's transcript supports findings 2 and 4: "The severity check rejects that mismatch, and the run continues as SEV1 and waits on the incident commander", and "I gave `alert` a default … because the generated paths are refused without one."

## Top three compiler changes

1. `compiler/chart.ts`: guard optional file reads in writes (C6).
2. `compiler/artifacts.ts` with `model.schema.json`: consistent stand-in samples and parameter examples (C2, C3, C8, C9).
3. `compiler/routes.ts`: no silent cap at 14 paths, and deadline routes with shortened timers (C2; it would also have caught change 1).
