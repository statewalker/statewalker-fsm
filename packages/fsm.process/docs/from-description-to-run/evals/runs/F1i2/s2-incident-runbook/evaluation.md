# Evaluation: s2-incident-runbook, F1i2 (F1 fractal HFSM export)

Evaluator reruns used a frozen copy of the skill scripts (`/tmp/claude-0/s/064936123472/scratchpad/f1/F1i2/s2-incident-runbook/eval/s2-incident-runbook/scripts`) with `FSM_CLI=packages/fsm.process/scripts/cli.mjs` and `CHECK_JOBS=2`. The copies used:
- `s`: `check.sh --static --paths` (fresh path generation).
- `a`, `b`: `check.sh` on the export's own paths, for C7.
- `x`: four evaluator paths for the routes the generator skipped.
- `t`: deadlines cut to 2s, to test the timers.
- `c`: the real-agent run.

## Scores

| Id | Score | Evidence |
|---|---|---|
| C1 | 3 | `cli validate a/processes` → `valid: IncidentRunbook`, and `validate --strict` gives the same, with no warnings. `cli build a/processes --home …/bh` → `IncidentRunbook 474d9fb2…`. The static layer adds 2 `RULE AGENT EVENT` warnings (see the findings), but they come from check.sh, not from validate. |
| C2 | 1 | Rerun: `static: ok … paths: 7 generated for IncidentRunbook (7 pass, 0 fail), 20 not generated; ends 3/3, decision branches 11/23`, and `check.sh a` → 7 × PASS. What the expectations need, against what the export's paths cover: (1) escalated ✓, but only by **reject**, never by expiry; (2) false alarm ✓; (3) resolved SEV1 via commander ✓ (`gen-resolved`); (4) resolved SEV2 via engineer + postmortem ✗; (5) resolved SEV3 with no postmortem ✗; (6) rediagnose loop ✓ (`gen-falseAlarm-2`, one rediagnosis); (7) the loop exit after two rediagnoses (`DecideLast`) ✗; (8) 15-minute timeouts (on-call → backup → escalated) ✗. That makes 4 of 8, which is ½. The timer omission is silent: RESULT.md's "never run" list is the generator's list and does not name expiry. I ran (4), (5), (7) and SEV1 not-back in copy `x` and they PASS. I ran (8) in copy `t` (deadline 2s, no answers → `PASS ev-timeout-escalated (escalated)`; answering only pageBackup → `PASS ev-timeout-backup`). So the chart is correct, but the export didn't show it. |
| C3 | 3 | Every source sentence maps to a state in MAPPING.md (lint: `MAPPING.md: ok`). Page on-call/backup with `deadline: "15m"`, Diagnose (agent), Decide with 3 options, a rediagnose bound of 2 then `DecideLast`, Mitigate, SEV1 → CommanderConfirm, SEV2/3 → EngineerConfirm, Postmortem only for SEV1/2 (`EngineerConfirm` `resolved` when SEV3). Additions are all marked as not in the source or as answers: `checkFailed`/`failed` ends, declines re-asked, reject treated as "not acknowledged". The two departures are documented in residue.json: no message to the manager, and asks addressed to both engineer roles rather than to `acknowledgedBy`. |
| C4 | 3 | People are `asks`. Timers are ask deadlines with `onExpiry: expire`. Severity routing is a rule on Mitigate (`vars.diagnosis.severity == "SEV1"`). The bound is the `rediagnoses` counter (cell schema max 2) and the Diagnose rule `int(vars.rediagnoses) >= 2`. The agents have prompts, scripted stand-ins and `tools: ["read_data","Read","Write"]`. There is no per-item work, so no spawns are needed. Tier/effort: **Diagnose normal/medium**, **Postmortem normal/medium**, root normal/medium. Both fit, since they write and judge against rules; no agent state is mis-tiered and none names a vendor model. Hierarchy: `Assessment` (Diagnose, Decide, DecideLast) and `Recovery` (Mitigate, CommanderConfirm, EngineerConfirm, Postmortem) are real phases that share cells (`diagnosis`, `objections`, `rediagnoses`; `notBackReason`). Each has a description and an outcome, and its declared `outputs` (diagnosis.md and diagnosis; mitigationNotes and postmortem.md) are written by its leaves and flow up to the root's outputs. `Paging` was rightly flattened (merge.json). The agents get their context from their ancestors. Quoted from `c/.home/gen-falseAlarm-2/runs/*/instances/root/jobs/agent.Diagnose.2.json`: "## Where this state sits\n- Process IncidentRunbook — Handle a monitoring alert: get an engineer to acknowledge it, diagnose it, bring the service back and write the postmortem. …\n- Inside IncidentRunbook › Assessment — Establish what is wrong with the alerted service and whether to act on it. Expected outcome: diagnosis.md exists, diagnosis holds the cause, the affected services and a severity from SEV1 to SEV3 … after at most two rediagnoses.\n  - variable `acknowledgedBy` = \"on-call engineer\" — The role of the engineer who acknowledged the page and owns the incident." One minor point: Diagnose's single claim `diagnosed` is split by a var guard into two events, which draws two static warnings that are noise (see the findings). |
| C5 | 3 | Every description is an imperative ("Page the on-call engineer…", "Diagnose the alert and write diagnosis.md."). Every outcome is a checkable fact ("postmortem.md exists with the sections Alert, Diagnosis and Mitigation."). Each event description names one fact. The composites' outcomes are made of their children's outcomes (MAPPING Goals, and the lint passes). |
| C6 | 3 | There is no hand-written trigger code: every decision is a CEL table rule. The only code is the stand-in player (`lib/standins.ts`, which imports only `../scripted/standins.json`) and `scripted/index.ts`. The agent loops without a person are bounded (`rounds: {max: 3, onExhausted: checkFailed}`). The person loops are bounded or are unbounded on purpose (q2). The counter and the notes are applied by `set` on the transition, not by handlers. `cases: ok (9 table leaves, 4583 cases, 14 from cases.json)`. |
| C7 | 3 | `check.sh a` and `check.sh b` gave identical PASS/end lines (`diff` → same). Each path has one instance. The data files are the same per path: diagnosis.md on every path but gen-escalated, plus postmortem.md on gen-resolved. |
| C8 | 3 | `logs/metrics.json`: machine time 585 s (wall 604 s, expert 19 s), 9 agent calls, `reworkCalls: 1` (Part1/Draft 4 calls for 3 parts), 2 Check runs, 1 question round, 0 restarts (`restarts.json`), and no dead end. Cost $2.99. One Verify `fault` led to a second Slice/Refine round, which is a single rework. |
| C9 | pass | `PATH=…/F1-fractal-hfsm/harness/bin:$PATH check.sh c claude gen-falseAlarm-2` → `PASS gen-falseAlarm-2 (falseAlarm)`, `agent.Diagnose.1.json: claude`, `agent.Diagnose.2.json: claude` (521 s). This is the rediagnose agent loop: the second visit received `objections: "x"`, `rediagnoses: 1` and the earlier diagnosis. diagnosis.md has the three required sections. The path has no `params`, though, so `alert` was null, and the agent honestly wrote "Not determined: no alert data is available … SEV2 … a provisional inference". The run shows the wiring works, not the quality of a diagnosis. The report says "not run by a real agent here: Postmortem". |

**Total: 22 / 24.**

## Path checks

- No `AMBIGUOUS` lines. Each falseAlarm path pins its own route (`Decide:reask`, `Decide:declined`, `PageBackup:acknowledged`, `Decide:rediagnose`).
- `gen-resolved` checks `vars diagnosis.severity = SEV1`. That check isn't vacuous, since it is the only resolved path, but no path checks files.
- check.sh reports `NEEDED var mitigationNotes … no path checks it where it is used` and `NEEDED var notBackReason …`. The evaluator's `ev-sev2-notback` covers both (`vars.mitigationNotes = ["restart","scale up"]`).
- The generator's stand-in diagnosis.md repeats its three sections twice. This is harmless, but it shows the rows are synthetic.

## Expectations

| Expectation | Met? |
|---|---|
| Timers 15m on-call → backup → escalated | Chart yes (`deadline: "15m", onExpiry: "expire"` on both pages). Tested by the export: no, and silently. Tested by the evaluator with 2s: PASS. |
| Agent states Diagnose (diagnosis.md + severity var), Postmortem (postmortem.md), with prompts, stand-ins, Write | Yes. |
| Three-option choice; rediagnose loop bounded to 2; the exit decided and recorded | Yes. The exit is `DecideLast` (mitigate or false alarm, with an optional correction), recorded in RESULT.md (Ambiguities q1). Never run by the export; the evaluator's `ev-decidelast-sev3` and `ev-decidelast-falsealarm` PASS. |
| SEV1 → commander; SEV2/3 → engineer; postmortem only SEV1/2 | Chart yes. The export ran SEV1 only. The evaluator's SEV2 (postmortem written) and SEV3 (no postmortem.md) runs PASS. |
| Ends resolved (several routes), false alarm, escalated | All three are reached. Only one resolved route was run by the export. |
| Timeout testing credited or explained | Not explained. Penalised in C2. |

## Expert answers honoured

- q1 (after two rediagnoses: only mitigate or false alarm, the engineer records the correct cause and severity, and there is no escalation) is honoured. `DecideLast` has `enum: ["mitigate","falseAlarm"]` and `correctCause`/`correctSeverity`, and its `set` replaces the diagnosis. In `ev-decidelast-sev3` the final vars show `diagnosis.severity: "SEV3"`, and the route goes to EngineerConfirm with no postmortem.
- q2 (not back → Mitigate again, no limit, notes appended) is honoured. The `notBack` transitions go to Mitigate, and `mitigationNotes` appends. `ev-sev2-notback` ends with `["restart","scale up"]` and `ev-sev1-notback-declines` passes.
- q3 (wait indefinitely after acknowledgement) is honoured. Only the two pages have a deadline.

## Hierarchy

The parts match real phases that share data:
- Paging (flattened, correctly: it hides no data).
- Assessment: the diagnosis, the objections and the counter are shared by Diagnose, Decide and DecideLast.
- Recovery: the notes and notBackReason are shared by Mitigate and the confirmations, and the notes flow to Postmortem.

The levels are depth 1 with no sub-parts (`levels.json`), which is right for this size.

## Findings

See `evaluation.json`. In short:
1. **skill/high**, `scripts/smoke.mjs`: the path generator missed the SEV2/SEV3 route and the loop exit, and gave misleading reasons for the gaps.
2. **skill/medium**, `scripts/smoke.mjs` and `SKILL.md`: no expiry path was generated, and RESULT.md is not required to say how timers were tested.
3. **skill/medium**, `scripts/smoke.mjs`: generated paths carry no `params`, so the agents run with alert = null.
4. **skill/low**, `scripts/static.mjs`: noisy `RULE AGENT EVENT` warnings for a single claim split by a var guard.
5. **engine/low**: addressee roles can't come from a variable.
6. **scenario/low**: the expectations should list the minimum routes that must run.

There are no `FRICTION:` lines in this export: it has no LOG.md, and `grep -rn FRICTION logs/` finds nothing.

## Top three changes to F1 (`alternatives/F1-fractal-hfsm/src/`)

1. **Add a coverage stage after Check.** Add a stage in `fractal/triggers.ts` and `fractal/handlers.ts` with a prompt `prompts/fractal/Cover.md`. It would turn check.sh's `not generated` lines into `paths/cover-*.json` with stand-in rows. The rows would vary an agent's enum outputs (severity SEV2/SEV3) and take counter loops to their bound (two rediagnoses → DecideLast), then rerun `check.sh out`. Today `tools/final-check.sh` stops at what the generator manages. That would have raised C2 from 1 to 3.
2. **Test timers in `tools/final-check.sh`.** Copy `out` to a timer copy with every ask `deadline` cut to `2s`, then run expiry paths: no answers → `escalated`, and only the backup answering → acknowledged. Record the result in summary.txt. `prompts/fractal/Report.md` should then require a line on how each timer was tested.
3. **Give paths realistic `params`, and act on NEEDED lines.** `prompts/part/Draft.md` already says "an object parameter gets `examples`", but the merged `process.json` (`lib/merge.ts`) has none for `alert`. Make the merge keep or require the root parameters' `examples`, and have `tools/final-check.sh` inject them as `params` into every `gen-*.json`. That way agent runs, C9 included, diagnose a real alert. `prompts/fractal/Check.md` should also treat `NEEDED … no path checks it` lines as work, by adding a `vars` check.
