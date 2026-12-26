# Evaluation: s2-incident-runbook, run D4 (alternative D, the compiler)

**Total 22 / 24. C9: pass.** The chart takes the right route everywhere I tried, including both 15-minute timeouts. Two weaknesses remain. The generated paths skip three routes the source is about: both timeouts, and SEV1 through the commander to resolved. And on a rediagnosis, the `Diagnose` check accepts an answer that changes nothing.

I reran everything on fresh copies with a frozen copy of the skill's scripts. This was not a skill session, so there are no `FRICTION:` lines to quote. The evidence is the driver's logs, the compiler's source and my reruns.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh` on copies `a` and `b`: `validate: ok; build: ok`. `cli validate` and `cli validate --strict`: `valid: Incident`, no warnings. |
| C2 | 2 | All 16 scripted paths pass on both copies, and every end and loop has one. Three expected routes have no scripted path (below). |
| C3 | 3 | Every stage, person, choice, wait, bound and end of the source is in the chart. The two open points were asked, and the answers are recorded in `RESULT.md`. |
| C4 | 3 | People are `asks`, waits are `after: 15m`, severity routing is two decision leaves, agents have prompts, stand-ins and `Write`. Tiers fit. The chart is flat (below). |
| C5 | 2 | Imperatives and one-fact events throughout. `Diagnose`'s outcome is not really checked on a rediagnosis (below). |
| C6 | 3 | `cases: ok (11 table leaves, 3373 cases …)`. Pure CEL rules, no custom triggers or handlers. Rediagnoses are bounded at 2 and agent rounds at 3. The not-back loops have a person in them. |
| C7 | 3 | Copies `a` and `b`: the same end on all 16 paths, the same `.md` files by hash, one instance each (no children). |
| C8 | 3 | `logs/d/ops.log`: 1 `compile --check`, 2 `check.sh` runs, no dead end. Machine time is 136 s (146 s wall less 10 s for the expert), cost $1.26. |
| C9 | pass | `check.sh real claude real-resolved` → `PASS real-resolved (resolved)`, both agent states run by claude. |

## C2: expected routes

| Expected | Shipped scripted path | My check |
| --- | --- | --- |
| resolved, SEV1: commander, postmortem | **none** | probe PASS; also the route the C9 run took |
| resolved, SEV2: engineer, postmortem | `resolved` | |
| resolved, SEV3: no postmortem | `engineer-confirm-not-back-2` | |
| false alarm | `false-alarm` | |
| rediagnose twice, then the exit | `rediagnoses-bound`, `decide-final-mitigate` | |
| on-call silent, backup acknowledges | **none** (`page-backup-acknowledged` declines instead) | probe PASS, `15m` cut to `5s` |
| both silent, escalated by the clock | **none** (`page-backup-escalated` declines twice) | probe PASS, `15m` cut to `5s` |

`RESULT.md` does name both untested deadlines: "proved by the routes layer only: no generated path waits that long". It does not say why no shortened copy was run, and shortening took one text replacement. So this is not a silent omission, but it is a gap. The missing SEV1 route shows only as `CommanderConfirm:serviceBack` in the `unproved` line.

**Why SEV1 is missing.** `Confirmer` pins `severity` to SEV1. `PostmortemNeeded`'s branch is `severity != "SEV3"` with the example SEV2. `compiler/routes.ts` `stepNext` compares the pinned value with the example instead of evaluating the condition, so it rejects SEV1 → postmortem. The second, softer search tries SEV1 → `resolved` instead, and the replay drops that: "PostmortemNeeded sends postmortemNeeded, not resolved".

### Path checks

- There are no `AMBIGUOUS` lines on the shipped set. Each scripted path pins its route, and most pin visits.
- The not-back reason is checked: `mitigate#2` must contain the comment.
- `rediagnoses-bound` plays the same diagnosis three times. It proves the count, not that the reason changes the diagnosis.
- The `files` checks look only for headings that every stand-in writes, and most `forms` checks look for the alert, which is the same on every path. These tell paths apart very little; severity and the engineer's name do more.
- `real-resolved` checks only its end.

## C3: fidelity

- The engineer declining a page, or giving up the decision or mitigation, goes to `escalated`. This is a recorded assumption and uses an end the source names, so it is not an invention.
- `MAPPING.md` loses the source's main escalation. `PageBackup` sends `escalated` both when the 15 minutes pass and on a decline, and the table lists only "The backup engineer declined the page." The Cast table's `(clock)` row lists only `PageOnCall`. The chart itself is right. The cause is `docs.ts`/`edgesOf` working by event name after the compiler merged the two events.
- `MAPPING.md:80` says of monitoring "reached by the agents' commands; fake in fixtures/". No agent reaches it and there is no `fixtures/` folder. `RESULT.md` correctly says "No fake".

## C4: hierarchy, context, tiers

**Hierarchy.** 11 leaves sit directly under the root. The writer first made two phases, `Diagnosis` and `Mitigation`, and removed them after the validator's D5 warning ("shares 1 cells inside and 4 cross it"). That follows the checks, so I took no point. `Diagnose` and `Decide` around the rediagnose loop are still a natural phase.

| Agent state | Tier | Effort | Fits |
| --- | --- | --- | --- |
| `Diagnose` | normal | medium | yes: judging and writing |
| `Postmortem` | normal | medium | yes: writing from given facts |

No vendor `agent.model` is used. From the C9 run, `agent.Postmortem.1.json`:

> ## Where this state sits
>
> - Process Incident — Take a monitoring alert from the page through diagnosis and mitigation to a postmortem. Expected outcome: The incident is resolved, with postmortem.md for SEV1 and SEV2; or closed as a false alarm; or escalated to the engineering manager.

The context is enough. The prompt then lists every input and output twice: once in the engine's `## Inputs` and `## Outputs`, once in the compiler's `## What to read` and `## What to produce`.

## C5: the diagnosis check on a second visit

Probe: on the first visit after a `rediagnose`, the stand-in returned only `event: diagnosed`, with no `diagnosis.md` and no `severity`. The run accepted it (`Diagnose -diagnosed-> Decide`). The same answer on the very first visit was sent back. The old file is still there, and agent outputs are assigned to the run's variables (`src/core/instance.ts:2550`), so the rule appears to see the old `severity` as well. The engineer can get the rejected diagnosis back unchanged and lose one of two rediagnoses.

The severity check is also loose: `files["diagnosis.md"].contains(outputs.severity)` passes when the severity appears anywhere, not under `## Severity`.

Other probes passed: a rediagnosis without a reason is asked again, and one failed check in each of the three diagnosis rounds does not exhaust the bound of 3.

## C9: real agent

- `real-resolved`: claude rated the incident SEV1, so the run went through the commander and ended `resolved`. `diagnosis.md` has the cause, services and severity. `postmortem.md` covers the alert, diagnosis and mitigation, adds no facts, and says the notes do not record whether the service recovered.
- I added a rediagnose loop (`falseAlarm`, passed). The second diagnosis took the engineer's reason into account: it moved the cause from the deploy to the reporting job.

## What the model could not express

- **One particular person.** A form addresses a role, so "the engineer who acknowledged" is the role "responding engineer". The messages name who acknowledged, except in `EngineerConfirm`. This is the only recorded departure.
- **A deadline tested by a path.** The model has the deadline, but nothing in it or the compiler can ask for a shortened run.
- **"This visit must produce something new."** An outcome's `requires` tests presence only.

The library lacks nothing the source asks for.

## Findings

1. **compiler, high.** No path takes a deadline over 5 s. Fix: `compiler/routes.ts` `usable()` and D's `check.sh`.
2. **compiler, high.** SEV1 through the commander to resolved has no scripted path. Fix: `compiler/routes.ts` `stepNext`.
3. **compiler, high.** A rediagnosis that changes nothing passes. Fix: `compiler/chart.ts`, with the engine finding below.
4. **engine, medium.** `outputs.<name>` in a rule can hold an earlier visit's value.
5. **skill, medium.** `reference/tables.md` does not warn about finding 4.
6. **compiler, medium.** `MAPPING.md` loses the clock's escalation. Fix: `compiler/docs.ts`.
7. **compiler, low.** Severity is searched in the whole file. Fix: `writer/GUIDE.md`.
8. **compiler, low.** Prompts repeat inputs and outputs. Fix: `compiler/artifacts.ts`.
9. **compiler, low.** `MAPPING.md` names a fake that does not exist. Fix: `compiler/docs.ts`.

`evaluation.json` has the full text of each fix. I tested none of the fixes.

## Top three changes to the compiler, schema or guide

1. **`compiler/routes.ts` and `check.sh`: run deadlines on a shortened copy.** Allow expiry for any `after`, and run those paths with the timers cut to a few seconds. Would raise C2.
2. **`compiler/routes.ts` `stepNext`: evaluate `when` against the pinned value**, and use the example only when nothing is pinned. Would raise C2.
3. **`compiler/chart.ts`: make a revisited agent step prove new work**, and generate a path where the second visit returns nothing new. Would raise C5.
