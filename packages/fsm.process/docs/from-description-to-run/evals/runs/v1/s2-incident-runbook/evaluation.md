# Evaluation: s2-incident-runbook, Formalize v1 (tables only)

The work folder is the export of a **Formalize v1** run (`c0b1ba9e-65ce-4c73-a6d4-46bd2c2327f2`), not a skill session. The run ended `unverified` after 30 min of machine time (1836 s wall, 37 s waiting on the expert), $7.49, 27 agent calls (7 counted as reworks), one question round of 11 questions.

Reruns used the frozen snapshot (`frozen-v1`): its `cli.mjs` as `FSM_CLI` and a copy of its `check.sh` in `scratchpad/fzi/v1/s2-incident-runbook/eval/s2-incident-runbook/scripts`, on two fresh copies `a` and `b` of the work folder (run side by side, two at a time).

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate b/processes --strict` → `valid: IncidentResponse`, exit 0; check.sh on `a` and `b`: `validate: ok; build: ok`. |
| C2 | 1 | 9 of 13 scripted paths pass in both copies. `FAIL engineers-unreached (expected escalated, got failed)`, `FAIL manager-unreached (root/PageBackup failed on a code error (outputs): declared outputs did not change: event …)`, `FAIL pages-declined (expected escalated, got failed)`, `FAIL windows-expire (expected escalated, got failed)`. Against `expectations.md`: resolved by SEV1 (`happy`) and SEV2 (`rediagnose-repeat`) pass, `falseAlarm` passes, the rediagnose loop passes (Decide 3 visits, `decide#3` "Rediagnoses used: 2 of 2"); the source's own escalation (no acknowledgement, on-call then backup) fails on every path that reaches `PageBackup`; **no path takes SEV3** (`RouteBySeverity:resolved` untaken, RESULT.md "gap to fill"); no path tries a third rediagnose to prove it refused. Timeouts were tested honestly (the stand-in reports an old `pagedAt` so the `at` timer on `ackDeadline` fires at once), but the path fails. About ⅔ of the expected ends and loops pass. |
| C3 | 2 | MAPPING.md lists every stage, decision, person and wait of the source, and the chart has them all (`PageOnCall`…`Postmortem`, transitions in process.fsm.json). The inventions (page retries, `declined` routes to `Escalate`, commander send-back loop) are each an expert answer. One fidelity gap: the plan merged two people into one role `on-call engineer / backup engineer`, so the on-call acknowledgement form is addressed to the backup too, and "the engineer who acknowledged" is not enforced for `Decide`/`Mitigate` (only named in the message; `notes.md` of Detail: "the role does not restrict who answers"). |
| C4 | 2 | People are `asks` (`AcknowledgeOnCall`, `AcknowledgeBackup`, `Decide`, `Mitigate`, `ConfirmService`), waits are `at` timers on `ackDeadline` (`"at": {"ackDeadline": "expired"}`), severity is a decision table (`RouteBySeverity`), agents have prompts and scripted stand-ins. Gaps: `Diagnose` and `Postmortem` have no `Write` (tools `["read_data","Read"]`); the run composes `diagnosis.md` (on entry of `Decide`) and `postmortem.md` (`IncidentResponsePostmortemFile`), which works but departs from "the assistant writes `diagnosis.md`". The paging service is modelled as an LLM agent running a Bash command (three agent states for one command call). Hierarchy: flat, one composite (the root) with description, outcome and declared `outputs`; acceptable for 12 leaves, but no phase groups (Detail notes: "Grouping … drew D5 warnings"). Tiers: `PageOnCall`, `PageBackup`, `Escalate` small/low (inherited from the root), `Diagnose`, `Postmortem` normal/medium (own): all fit; none uses `agent.model`. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable, event descriptions one fact each ("The check found the page to the backup engineer not sent on the last try."). MAPPING `Goals` maps each end to the state reaching it, engine ends included. Gaps: `Decide`/`Mitigate` events name the on-call engineer as their sender although the backup may act (Detail notes.md: "each event names one engineer … though the backup engineer acts"); the root outcome is silent on its engine ends. |
| C6 | 2 | Tables only, no trigger or handler code; loops without a person are bounded (`rounds.max` 3, `…PageFailures >= 2` → `unreached`; `maxRediagnoses` 2). One table defect breaks four paths: `PageBackup` and `Escalate` declare `event` as a **required** output while `PageOnCall`/`PageBackup` before them leave `vars.event` at the value they return, so the first visit fails `declared outputs did not change: event`. Detail's own prompt states this rule ("An output another state … may already have set … is `"required": false`") and it was still broken. |
| C7 | 3 | `a` and `b`: identical PASS/FAIL lines; every `*.trace.json` identical on `end`, `children`, `files`, `visits`. |
| C8 | 0 | The run gave up: it ended `unverified` with the fix named but not applied (Verify: `roundsOut`, "the same send-back to chart again, with nothing changed in the library since the last one"). 4 Validate rounds, 2 Check runs, 3 Verify rounds, 7 counted reworks (plus 4 Detail child re-spawns the metric does not count), 30 min machine time against i17's ~10 min. |

**Total: 15 / 24. C9: pass.**

C9: `check.sh a claude real-happy` → `PASS real-happy (resolved)`, real agents for `Diagnose`, `PageOnCall`, `Postmortem` (`not run by a real agent here: Escalate PageBackup`). The `diagnosis.md` it laid out names the cause (expired TLS certificate), the evidence, the uncertainty, `checkout` and `payment-gateway`, SEV1; `postmortem.md` has `## Alert`, `## Diagnosis`, `## Mitigation` from the alert, diagnosis and notes, with open points listed. Both match the source's outcomes.

"Where this state sits" of `agent.Diagnose.1.json` (path `happy`, copy `b`):

> - Process IncidentResponse — Handle one incident from its monitoring alert to its end. Expected outcome: The incident is resolved, closed as a false alarm, or escalated to the engineering manager.

The context is the root's alone (flat chart); the prompt's instructions carry the rest (rediagnose reason, alert as data).

## Why the run ended `unverified`, round by round

| # | stage refusing | what it refused | stage that caused it |
| --- | --- | --- | --- |
| 1 | Gaps (step 17, `redoStates`) | "role pager is named by item I6 … but no state has it" → States re-listed (child `root.5`, $0.39; not in the rework count) | States |
| 2 | Detail's own check (root.9 WritePhase visit 2, **rework 1**) | "sender `on-call engineer / backup engineer` is neither a Cast role …" on 10 events | **Plan**: plan.json merged the two engineers into one role the Cast does not have |
| 3 | Validate (step 45, `sendBack`, → **rework 2**: Validate v2 after Detail round 2, `root.10`, $1.34) | departures in residue.json for things tables do (ack window as a parameter, "form addressed to a role"), and `RULE NO CASE` for `PageOnCall:notSent`, `unreached`, `PageBackup:notSent`, `AcknowledgeOnCall:expired` | **Detail** (WritePhase) |
| 4 | Paths (step 57, `chartFault`, → **rework 3**: Validate v3 after Detail round 3, `root.12`, $0.51) | "PageBackup ends the run `failed` with … `declared outputs did not change: event` … Fix it proved: add `"required": false` to the `event` entry … The four failing paths passed with this change on a scratch copy." | **Detail** (required `event`) |
| 5 | Check v1 → Verify v1 (step 68, `toChart`, → **reworks 4–5**: Validate v4, Check v2 after Detail round 4, `root.13`, $0.40) | the same four FAIL lines, same diagnosis | **Detail**, kept alive by **Slice** (see below) |
| 6 | Verify's check (step 79, `revise`, **rework 6**: Verify v2) | "model/verify.json's reason (\"Still unfixed … \") finds nothing wrong while paths fail" | **Formalize's Verify check**: a false positive (below) |
| 7 | Verify v3 (step 80, `roundsOut`, **rework 7**) | "the same send-back to chart again, with nothing changed in the library since the last one: unverified" | **Slice** |

**The cause of rounds 4–7 is one Formalize bug.** `Slice` (`formalize/processes/Formalize/handlers/main/formalize.ts:517,536,539`) builds each phase's reason as `reasons[p.id] ?? later`, where `reasons` is `detailReasons` from the *first* Validate send-back; it clears `detailRedo` but never `detailReasons`. So rounds 3 and 4 of Detail got the stale round-2 residue reason, not the Paths or Verify diagnosis. Evidence: the `reason` variable of `root.12` and `root.13`'s WritePhase prompts begins "Check: out/logs/residue.json: IncidentResponse/AcknowledgeOnCall is a departure …", and neither prompt contains "did not change: event" or "PageBackup ends". Detail rewrote the phase without the one-line fix twice (≈ $0.9, 4 min), the library came out unchanged, and Verify's repeat guard ended the run.

**The Verify refusal (round 6) is a false positive** of `NO_DEFECT` (`formalize/processes/Formalize/triggers/formalize.ts:656`): the verdict named the defect and the fix, but ended "the `when` rules stay as they are", which matches `as (it is|they are)`.

Metric note: `metrics.mjs` counts only repeated calls within one instance, so the four re-spawned Detail children (`root.10`, `root.12`, `root.13`) and the re-run States/Cast/Outside children are not reworks there; the real redo cost is higher (Detail alone: 5 calls, $3.81, 1113 s = 62 % of machine time).

## Expectations

| Expectation | Met? |
| --- | --- |
| 15-min ack on-call → backup → escalated | Chart yes (`ackWindowMs` default 900000, `at` timers); runs **no**: every path through `PageBackup` fails. |
| Diagnose (diagnosis.md + severity), Postmortem (postmortem.md), prompt, stand-in, `Write` | Prompts and stand-ins yes; files written by the run, not the agents; no `Write`. |
| Three choices; rediagnose loop with reason, bounded to 2, exit recorded | Yes: `rediagnoseReason`, `maxRediagnoses` 2, afterwards only mitigate/falseAlarm (RESULT.md "A third rediagnosis: not offered"). Third attempt not tested. |
| SEV1 → commander; SEV2/3 → engineer; postmortem SEV1/2 only | Chart yes (`RouteBySeverity`, `serviceBack` in Mitigate). SEV3 untested. |
| Ends resolved (several), false alarm, escalated | resolved and falseAlarm pass; escalated passes only via the expert-added `declined` routes. |
| Timeouts tested or explained | Tested by the stand-in's clock; failing. |

## Expert answers

All 11 are honoured: paging by a command through an agent (`cast:who-pages`, `outside:paging-access`), the alert as an input (`alert` parameter), the manager paged without waiting (`Escalate` → end), 3 page tries then the next person (`unreached`), a decline moves on at once (`AcknowledgeOnCall:declined` → `PageBackup`), 3 diagnosis and postmortem attempts (`rounds.max` 3), only mitigate/falseAlarm after two rediagnoses, an engineer stepping back → escalated, the commander not confirming → back to `Mitigate`. None overridden.

## Path checks

Each failing path pins its route. Vacuous or weak: `happy` is AMBIGUOUS ("its checks also pass on commander-declines, commander-repeat"); its `vars.status: resolved` holds on every resolved path. `false-alarm`'s `vars.status: falseAlarm` tells nothing beyond `expect`. `rediagnose-repeat` checks the form text "2 of 2" but not that a third rediagnose is refused. The `paths-needed` layer reports "12 crossings, 12 covered" while the SEV3 branch is untaken: the data-flow layer does not ask for every decision branch.

## Comparison with the skill

| | Formalize v1 | skill i16 | skill i17 |
| --- | --- | --- | --- |
| Total | 15/24 | 24/24 | 23/24 |
| C9 | pass | pass | pass |
| Paths passing | 9/13, SEV3 missing | all | 10/10 |
| Time | 30 min machine | — | ~10 min wall |
| Cost | $7.49 | — | — |

## Findings

1. **engine (Formalize), high**: `Slice` hands a stale send-back reason to Detail. Fix in `formalize/processes/Formalize/handlers/main/formalize.ts`: clear `ctx.variables.detailReasons = {}` next to `detailRedo = []` (line 539), and use `reasons[p.id]` only when `redo` is non-empty (`redo.length ? reasons[p.id] ?? later : later`). Add a Formalize path where a Validate send-back is followed by a chart fault and the second Detail prompt must carry the chart fault's text. This alone would likely have turned the run `verified` in round 4 (the Paths stage had already proved the fix).
2. **engine (Formalize), high**: Verify's `NO_DEFECT` refuses a verdict that names the defect. Fix in `formalize/processes/Formalize/triggers/formalize.ts:656`: drop `as (it is|they are)` and `unchanged`, or test only verdicts with no file, state or change named (e.g. refuse only when the reason names no `process.fsm.json`/`paths/` file and no state key).
3. **skill/Formalize, medium**: the required-output rule is in the Detail prompt but nothing checks it before a run. Add to Detail's check (`formalize/processes/Detail/triggers/detail.ts`) or to the Validate stage a static lint: an agent leaf whose required output variable is also written by a state on some route into it (here `event` of `PageOnCall` → `PageBackup` → `Escalate`) is refused with the fix "`required: false`". It would have saved Paths' and Verify's rounds.
4. **Formalize, medium**: `Plan` merged two Cast roles into `on-call engineer / backup engineer`, which cost rework 1 and blurred "the engineer who acknowledged". Fix in `formalize/processes/Formalize/prompts/Plan.md` (and a Plan check): roles are the Cast's roles, never joined; a step done by "whoever acknowledged" addresses both roles and records who in a variable.
5. **Formalize, medium**: the Paths stage left the SEV3 branch untaken while the paths-needed layer reported full coverage. Fix in `formalize/processes/Paths/prompts/` (WritePaths) and its check: every decision row of `MAPPING.md` (here "SEV3 needs no postmortem") needs a path whose route takes it; refuse a path set leaving a decision's event untaken.
6. **engine (metrics), low**: `scratchpad/fzi/metrics.mjs` does not count re-spawned children as rework; count a child of a process already run in the same stage (Detail `root.10`, `root.12`, `root.13`; States `root.5`) too.
