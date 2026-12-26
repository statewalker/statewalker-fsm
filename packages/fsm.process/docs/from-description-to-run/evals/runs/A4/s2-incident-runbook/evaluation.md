# Evaluation: A4, s2-incident-runbook

The session followed alternative A's skill at v23. The process is tables only: `processes/Incident`, with no trigger or handler code. I reran everything on copies, using the frozen scripts at `/tmp/claude-0/s/950942491383/scratchpad/eval/A4/eval/s2-incident-runbook/scripts` (copied from skill-v23) and `FSM_CLI=/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs`.

- Copy `a`: `CHECK_LIMIT=60 check.sh a`. It took 51 s; output in `a-check.txt`.
- Copy `b`: the same command, run after `a`; output in `b-check.txt`.
- Copy `a`: `check.sh a claude real-sev1`, run detached with its log polled; output in `a-claude.txt`.
- Copy `c`: a test copy with both `after` timers set to `3s` and two new timer paths. This is my own check of what the session left untested.

The full check took under a minute. No `gen-escalated-*` path waits on the 15-minute timer: the generator writes `not generated branch PageOnCall:unacknowledged (a timer's event: no scripted path waits on the clock)`. So I did not need to rerun any path by name. `logs/check/gen-escalated-10.txt` is a stale log left from the session's stalled check 2, and no path file goes with it.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate` and `validate --strict` on `processes` both print `valid: Incident` with no warnings. `cli build … --home` prints `Incident 20bc9521…`. `check.sh` prints `validate: ok; build: ok`. |
| C2 | 2 | 19 of 19 scripted paths pass on both copies (see below). One expected end route is not run: `escalated` because nobody acknowledged in 15 minutes. RESULT.md:7 says "Not run: the 15-minute timers. No path waits for them". That is stated, not silent, but it does not say why the session *could not* run it. waits.md tells it no test is needed. My copy `c` with `"after": {"3s": …}` passes `own-timeout (escalated)` and `own-backup-acks (falseAlarm)` in seconds, so a shortened timer was feasible. |
| C3 | 3 | Every stage of the source is in the chart and in MAPPING.md: page on-call, backup, escalate and stop; diagnose; the three-way decision; rediagnose at most twice; mitigate; SEV1 commander and SEV2/3 engineer confirmation; postmortem for SEV1/2 only; the three ends. The additions are either documented assumptions or owner answers (`logs/owner-1.json`): reject → next person, stepped out → escalated, failed diagnosis → escalated, postmortem missing → still resolved. None adds a new end. One minor point: "the engineer who acknowledged" is not enforced. `Decide`/`Mitigate` are addressed to both roles, which RESULT.md says openly. |
| C4 | 3 | People are `asks` (`approval` for the pages and the commander, `questions` for decide and record). Waits are `after: {"15m": "unacknowledged"}` on `PageOnCall` and `PageBackup` (process.fsm.json:77, 116). Severity routing is a decision table (`RouteBySeverity`). Both agent states have a prompt, a stand-in row set and `tools: ["read_data","Read","Write"]`. No per-item work, so no children are needed. Details on the hierarchy and agent settings follow the table. |
| C5 | 3 | All descriptions are imperatives ("Page the on-call engineer and wait…", "Choose who confirms…", "Hand the incident to…"). Outcomes are checkable (headings, variable values, `postmortemStatus` values). Each event description names one fact. The root outcome and each composite's outcome are produced by named children (MAPPING.md Goals). `check.sh --mapping` reports ok (logs/14). |
| C6 | 3 | There is no process code. `scripted/index.ts` holds only `play(...)` exports, and `lib/standins.ts` is the skill's player word for word (`diff` against skill-v23 is empty). Loops with no person in them are bounded: `Diagnose` and `Postmortem` have `rounds max 3`. The one counter, `rediagnoses`, is a rule `set` on a person-driven loop with a bound (`maxRediagnoses`). |
| C7 | 3 | All 20 `logs/check/*.trace.json` files are byte-identical between copies `a` and `b`. The traces hold the end, steps, visits, children (none), final files' contents, vars and forms. The `check.sh` summaries match apart from timings. |
| C8 | 2 | There were 2 direct `validate` runs (LOG.md, Totals) and 12 `check.sh` runs, but there were dead ends. Check 2 stalled about 10 minutes: generated paths had no `alert`, each waited 300 s, and it was stopped by hand. Check 4 then ran about 24 minutes because unmarked leftover `gen-*` files stalled again. LOG.md: "about 34 min in the two stalled checks". The first real run ended `failed`. Wall time was 45 min 55 s and cost $4.30 (`logs/metrics.json`). |
| C9 | pass | `check.sh a claude real-sev1` printed `PASS real-sev1 (resolved)`, with agent calls `agent.Diagnose.1`, `agent.Diagnose.2` and `agent.Postmortem.1` on `claude-sonnet-5-6`, tier `normal`, effort `medium`. Details follow the table. |

**Total: 22 / 24.**

## C2 detail: what is run and what is only proved

**Run by a path:**

- `resolved`, by SEV1 (`smoke`, `gen-resolved-1`, `own-sev1-loops`), SEV2 (`gen-resolved-4`, `own-postmortem-missing`) and SEV3 (`own-sev3`, `gen-resolved-3`).
- `falseAlarm` (`gen-falseAlarm-1…5`).
- `escalated` by a page turned down (`gen-escalated-2`, `-3`), by someone stepping out (`gen-escalated-1`, `-4`, `-5`) and by a failed diagnosis (`own-diagnosis-fails`).
- The rediagnose loop, bounded to 2 with the third request asked again (`own-sev1-loops`, `visits.Diagnose: 3`, route `Decide:reask`).
- The commander's "still down" loop (`own-sev1-loops`, `gen-resolved-2`).
- The SEV2/3 record asked again (`gen-resolved-3`, `own-postmortem-missing`).
- The diagnosis check sending it back (`own-postmortem-missing`).
- A postmortem agent failure that still ends `resolved` with `postmortemStatus` "missing".

**Proved by the layers only:**

- `PageOnCall:unacknowledged` → `PageBackup:unacknowledged` → `Escalate` (proof.md: "PageOnCall:unacknowledged engine → PageBackup:unacknowledged engine → Escalate:escalated ✓").
- `Diagnose:checkFailed`, `Postmortem:revise` and `Postmortem:checkFailed` (the `unproved` line of the check).

## C4 detail

**Hierarchy.** The composites are real phases: `Acknowledge` (who owns the incident), `Assess` (a diagnosis that was decided on) and `Restore` (mitigated and confirmed). Each has a description, an outcome and declared `outputs` that its leaves write:

- `Acknowledge`: `acknowledgedBy`.
- `Assess`: `diagnosis.md` and `severity`.
- `Restore`: `mitigationNotes`.

The root's outputs are `diagnosis.md`, `postmortem.md`, `escalation.md`, `severity`, `mitigationNotes` and `postmortemStatus`. The agent gets its context from the ancestors' descriptions. This is the "Where this state sits" section of `.home/own-sev1-loops/runs/…/instances/root/jobs/agent.Diagnose.3.json` from copy `b`:

> ## Where this state sits
> - Process Incident — Take one monitoring alert from the page to its end: resolved, false alarm, or escalated to the engineering manager. Expected outcome: The incident is resolved, with severity, mitigationNotes and postmortemStatus (postmortem.md when the severity asks for one), or closed as a false alarm on diagnosis.md, or handed to the engineering manager in escalation.md.
> - Inside Incident › Assess — Diagnose the alert and have the engineer who acknowledged decide what to do about it. Expected outcome: diagnosis.md and severity hold a diagnosis the engineer decided on: mitigate, or false alarm.

That job also shows "How the previous visit ended: The engineer finds the diagnosis wrong: orders-db has free connections." So the rediagnose reason reaches the agent. Only the latest reason is kept (`feedback` is overwritten), which is acceptable.

**Agent tier and effort.** Both agent states inherit them from the root (`"agent": {"tier": "normal", "effort": "medium"}`, process.fsm.json:6). There is no vendor `agent.model`.

| Agent state | Tier | Effort | Fit |
| --- | --- | --- | --- |
| `Diagnose` | `normal` (inherited) | `medium` (inherited) | Fits: it judges a cause from evidence. |
| `Postmortem` | `normal` (inherited) | `medium` (inherited) | Fits: writing from three sources. |

**Path checks.** There are no `AMBIGUOUS` lines. The generated paths pin the route and visits, and the own paths add `vars` (`postmortemStatus`, `acknowledgedBy`, `severity`), `files` (escalation.md text) and `!State` steps. Two pairs are weak:

- `gen-escalated-2`/`-3` and `gen-falseAlarm-4`/`-5` differ only in decline versus reject, and their checks are identical. Nothing pins which answer was played.
- No passedOn or timeout path checks the "## Why" text of `escalation.md`.

## C9 detail

The trace (`a/logs/check/real-sev1.trace.json`) records the events `acknowledged, diagnosed, rediagnose, diagnosed, mitigate, recorded, sev1, confirmed, drafted, resolved`.

- **First diagnosis.** It blamed the v412 deploy (pool 20→200), which is the obvious cause the path is built to reject.
- **Revised diagnosis.** After the engineer's feedback, it names `ledger-export`, lists it among the affected services (`affectedServices: [checkout-api, orders-db, ledger-export]`), and marks the engineer's report and the connection-limit reasoning as assumptions.
- **Postmortem.** It has `## Alert`, `## Diagnosis` and `## Mitigation`. It takes 14:25 and 14:27 from the notes and lists what is not known (date, customers affected, export rerun).
- **Against the outcomes.** Both files meet their outcomes. The diagnosis adds an unasked "Suggested next step", which is harmless.

The run ended as expected.

## Expectations

- **Timers.** 15-minute `after` on both asks ✓. Backup, then escalation ✓. The timeout route was not run (see C2). The session explained this, but it did not shorten the timer, although that works.
- **Agent states.** `Diagnose` writes `diagnosis.md` and the `severity` enum ✓. `Postmortem` writes `postmortem.md` ✓. Both have prompts, scripted stand-ins and `Write` ✓.
- **Three-way choice.** ✓. Rediagnose loops back with `why` as `feedback`/`reason` ✓. It is bounded by `rediagnoses < maxRediagnoses` (2) ✓. The exit after the bound is to ask again with only mitigate or false alarm allowed, an owner answer recorded in RESULT.md ✓.
- **Severity routing.** SEV1 → `ConfirmService`, SEV2/3 → `serviceBack` on the engineer's form ✓. Postmortem only for SEV1/2 (`sev3` → `Close`, `own-sev3` pins `!Postmortem`) ✓.
- **Ends.** `resolved` (several routes), `falseAlarm` and `escalated` ✓.

## Findings

1. **skill, high.** waits.md:6 says: "No test needs a short window: the layers prove the timer's route, and the smoke route avoids timers." That leads sessions to leave timeout routes unrun. This session's RESULT.md says "Not run: the 15-minute timers", and the scenario penalises that. A shortened timer works: in my copy with `"after": {"3s": "unacknowledged"}`, `own-timeout` (no answers, route `PageOnCall:unacknowledged`, `PageBackup:unacknowledged`, `Escalate:escalated`) passes, and so does `own-backup-acks`.
   - **Fix:** In `reference/waits.md` and `reference/testing.md`, replace that sentence with a recipe. Each timer event gets one `paths/own-timeout-*.json` with no answers for the timed ask, run against a test copy whose `after` durations are scaled down. Better, add a `CHECK_TIMER_SCALE` or `--short-timers` option to `scripts/check.sh` that rewrites `after` durations in the build copy to seconds, and let the generator emit those timer paths instead of `not generated branch …: no scripted path waits on the clock`.
2. **skill (scripts), high.** About 34 of the session's 46 minutes went into two stalled checks. The generator wrote `gen-*` paths without a value for the required `alert` parameter, even though `process.json` gives `examples[0]`. `check.sh` does not recognise the CLI's `parameters.alert is required` error and waits the full `CHECK_LIMIT` on each path. Paths left by a generator stopped at `CHECK_GEN_LIMIT` carry no `"generated": true`, so they survive and stall again. FRICTION: "a required start parameter without a default stalls the check … `check.sh` does not recognise that line and waits the whole CHECK_LIMIT (300 s) per path". FRICTION: "when the shared generator is stopped at CHECK_GEN_LIMIT, the `gen-*.json` files it leaves have no `"generated": true`".
   - **Fix, in `scripts/check.sh`:**
     - Treat `^error: .*is required` (or any CLI `error:` before `run …: started`) as an immediate `FAIL … (start parameters)`.
     - Mark each generated file before writing it, or remove every `gen-*.json` without `"hash"` on start.
   - **Fix, in `scripts/static.mjs` and the shared generator:** take parameters from the schema's `default`, then `examples[0]`, then `cases.json` `_params`.
   - **Fix, in `reference/testing.md:13`:** state that order.
3. **skill, medium.** An agent that returns its outputs without writing its required file is `failed`, not sent back by `rounds`. The first real run ended `failed` this way (`logs/09-check-claude.txt`). FRICTION: "an agent that returns its outputs without its required file is `failed`, not sent back by `rounds`: one slip ends the state. agents.md states the rule but does not warn about its effect on `rounds`, nor advise prompts to order the file before the answer."
   - **Fix:** In `reference/agents.md` (the "It fails" bullet, line 11), say plainly that a missing required file skips `rounds`. Require every prompt with a file output to say "write `<file>` with the Write tool first; return only once it exists", and add a stand-in row style (`files` omitted) so the scripted layer exercises the `failed` route. Better (engine): count a missing required output as a check failure inside `rounds`, so the agent gets the message and another try.
4. **skill (scripts), low.** The shared static checker prints `ERROR RULE NO CASE … unacknowledged … (when false)` for the exact timer shape waits.md:3 prescribes, while `proof.md` correctly marks it `engine`. The session had to contest it in RESULT.md.
   - **Fix:** In `scripts/shared` static, recognise an event that is the target of the state's `after`/`at` with `when: "false"` as clock-sent, and suppress `NO CASE`/`UNREACHED` for it.
5. **skill (scripts), low.** Generated branch pairs that differ only in decline versus reject (`gen-escalated-2`/`-3`, `gen-falseAlarm-4`/`-5`) have identical checks, so neither pins what makes it distinct.
   - **Fix:** In the generator, add a `forms` check (`{"pageOnCall": {"status": "declined"}}` versus `answered`) to each branch path.
6. **engine, low.** A form for "the engineer who acknowledged" can only be addressed by role list. `Decide` and `Mitigate` go to both engineers, and "The form does not stop the other from answering" (RESULT.md).
   - **Fix:** Allow `addressee.roles` to take an expression (`[vars.acknowledgedBy]`), or document how to address a form to a role named by a variable.
7. **skill, low.** There is a version label mismatch and a contradiction about own paths. FRICTION: "SKILL step 5 says 'write no path files from scratch', testing.md says 'your own paths are `paths/own-<name>.json`'."
   - **Fix:** In SKILL.md step 5, allow own paths for checks the generator cannot make, such as a variable value or a bound being refused.
