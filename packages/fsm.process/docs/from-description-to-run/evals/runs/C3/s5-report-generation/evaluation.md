# Evaluation: s5-report-generation, run C3 (alternative C, roles HFSM)

Evaluator reran everything on two fresh copies (`…/scratchpad/eval/C3/s5-report-generation/a` and `b`) with a frozen copy of the skill's scripts, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Report, Section`, no warning; `build.txt`: both hashes built. Session's own `validate --strict: 0 error(s), 0 warning(s)` (RESULT.md, Check). |
| C2 | 3 | 8 of 8 generated paths `PASS` on both copies. Expected paths: happy (`smoke-Report-approved`, after one re-ask; `-approved-3`), outline sent back once (`-approved-3`, `-abandoned-2`), section needing two fix rounds (run in every writing path: trace of `-approved-2` `root.3: … ReviewSection -fixesAsked-> … -fixesAsked-> … -roundsSpent-> KeepSection`), final changes to named sections (`-approved-2`, `-abandoned-5`: `children: {"Section":5}` = 3 + the 2 named), cancel at brief / outline / final (`-abandoned`, `-abandoned-2/3`, `-abandoned-4/5`). Weakness: no path *pins* the Section loop or the re-spawn count (no `children` check, no child route), so the "two fix rounds" and "only named sections" behaviours are exercised but not asserted; `failed`/`childFailed`/`revise` only by layers (`static.txt` lines 9, 13, 27, 36–41; `unproved` lines). No `AMBIGUOUS` line. |
| C3 | 3 | Every stage of `MAPPING.md` maps to a sentence of source.md and to a chart state; brief, outline loop, parallel sections, Draft↔Review bounded at 2 fixes with notes kept, assemble with intro/conclusion and appendix, final approval with named-section re-run, ends `approved`/`abandoned`. Additions are owner answers (q1 brief decline → abandoned; q3 failure end) or engine (`revise`, `failed`). Nothing invented. |
| C4 | 3 | Persons are `asks` (Brief, ApproveOutline, ApproveReport); all decisions are CEL tables; sections are spawned children (`Report/process.fsm.json:247` key `section-<id>-pass<visit>`, `:259` `skipIf` for unnamed sections); results reach the parent through exported shared data `sections/*.md`, `notes/*.md`; agent states have prompts + scripted stand-ins, `Write` where they write files (`Section:48`, `Report:341`). Hierarchy: `Outline` (outputs `outline`, written by ProposeOutline) and `Assemble` (outputs `report.md`, written by ComposeReport) are real phases with description, outcome and declared outputs; agent prompts get context from ancestors (quoted below). Tiers, all inherited from the roots (`Report:6`, `Section:6`): ProposeOutline normal/medium, Introduce normal/medium, WriteSection normal/medium, ReviewSection normal/medium — all writing/judging against rules: fit. No vendor `agent.model`. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable. Minor gaps: (1) Section uses event `accepted` for two facts ("The reviewer accepted the section", `Section:93`; "The handler wrote the accepted section", `Section:127`); (2) q4's "introduction and conclusion written anew" is in the prompt only — `framed` passes on the previous assembly's files (Reviewer finding 1, left open). |
| C6 | 3 | No trigger/handler code at all (CEL tables and `write` entries only); spawn keys fixed per visit; person-free loops bounded (`fixRounds` < 2, `rounds.max 3`). Note: `fixRounds` is an increment inside an event `set` (`Section:60`); it is applied once per transition, so replay-safe. |
| C7 | 3 | Copies a and b: identical route/visits/children tails for all 8 paths (`diff` of `tail -n3 smoke-*.txt` empty) and byte-identical `report.md` in the 5 paths that write it. |
| C8 | 3 | `logs/metrics.json`: 7 calls, `reworkCalls: 0`, no Check→Design or Review→Design send-back, 2 Designer `check-c.sh` runs (RESULT.md: first gave one advisory, second clean), machine time 558 s (wall 573 − expert 15), $2.74. |
| **Total** | **23 / 24** | |
| C9 | **fail** | `check.sh a claude smoke-Report-abandoned-4` (CHECK_LIMIT=900): `FAIL smoke-Report-abandoned-4 (expected abandoned, got childFailed)`. |

## C9 detail

ProposeOutline (claude-sonnet-5-6) wrote a valid outline (3 sections, 3 bullets each) and passed `outlineProposed`. Then `root.3` WriteSection (job `instances/root.3/jobs/agent.WriteSection.1.json`) returned within 1.9 s, 51 output tokens, its only event `StructuredOutput {event: "written"}` without calling `Write`: `outcome.failure = "the agent left outputs missing: section.md"`. History (`inspect --history`):

```
root.3 step {"event":"failed","facts":{"check":"agent","message":"the agent left outputs missing: section.md"},"source":"check"}
root step  {"event":"childFailed","facts":{"check":"child","child":"root.3","process":"Section","event":"failed"}}
root.1 cancel … root.2 cancel
```

A missing *required* output is a hard agent failure in the engine (`src/agents/agents.ts:494`), so it never reaches the chart's `written` rule and its `revise`/`rounds: {max: 3}` loop. MAPPING.md:55 claims "an agent's output breaks its form → `revise` back to the same state; `failed` after the third try" — not true for a missing file. With q3 (a failed section fails the report), one lazy writer turn ended the whole report. Declaring `section.md` (and `introduction.md`/`conclusion.md`) `required: false` in the agent state's outputs would let the existing rule (`trim(files["section.md"]) != ""`) send it back. Introduce and ReviewSection were never reached by a real agent.

Prompt context ("Where this state sits") given to ReviewSection in `smoke-Report-approved-2` (`instances/root.3/jobs/agent.ReviewSection.1.json`):

> - Part of the process Report — Write a technical report on the subject a requester gives, answering their questions, one section per question. Expected outcome: report.md is approved by the requester: …
> - Started by its state Report › WriteSections — Have every section written at the same time, each by its own writer and checked by a reviewer; … variable `brief` = {…} … variable `outline` = {…} … variable `changes` = null
> - Process Section — Write one section of the report, reviewed for at most two rounds of fixes. …

## Expectations

| expectation | met |
| --- | --- |
| Brief form, ≤ 8 questions | yes; re-asked on 0 or > 8 (rule cases, `smoke-Report-abandoned` plays 9 questions) |
| Outline agent + approval loop with reason back | yes; `comments` input to ProposeOutline; `sentBack` requires comments |
| Fan-out, Draft↔Review bounded to 2 fixes, notes kept, results to parent | yes (trace root.3 above; shared `sections/`, `notes/`) |
| Assemble: join in order + agent intro/conclusion + appendix | yes (JoinSections / Introduce / ComposeReport) |
| Final approval: approve / named sections re-spawned with new keys / cancel | yes (`-pass2` keys, `skipIf`; 5 children) |
| Ends approved, abandoned (outline, final) | yes |
| Paths: happy, outline once, two fix rounds, final change, cancel | all run; the two-fix-round and re-spawn count are not asserted by any path |

## Owner answers honoured

q1 (brief decline → abandoned): `Brief` rule `abandoned`, path `smoke-Report-abandoned`. q2 (revise current text, two new rounds, notes replaced): `currentText`/`request` parameters, new Section run, KeepSection overwrites notes. q3 (failure end, no partial report): `childFailed` before Assemble — and C9 shows it acting. q4 (only sections nameable; intro/conclusion new; title kept): `changesAsked` rule rejects other ids; intro "anew" only by prompt. None overridden.

## Findings

1. **engine / alternative C (high)** — A required output file the agent did not write fails the state at once (`agents.ts:494`), bypassing the chart's `revise` rule and `rounds`; the real-agent run died on one lazy WriteSection turn. Fix (C): in `alternatives/C-roles/processes/Roles/prompts/Design.md` tell the Designer to mark agent-written files `required: false` and check them in the state's rule, so `rounds` retries; or (engine) turn a missing output into a `revise` round when the state declares `rounds`.
2. **alternative C (medium)** — Generated smoke paths pin only the top process's route and visits; they never check `children` or a child's route, so the Section loop (two fix rounds → `roundsSpent`) and "only named sections re-spawned" are untested by assertions, and the 7 `NEEDED` crossings stay open. Fix: `alternatives/C-roles/tools/static.mjs` — add the run's `children` count and, for a spawned process, a child-route check (or a per-child-process smoke path) to each generated path.
3. **alternative C (medium)** — No real-agent run happens in the pipeline, and the Reviewer accepted with "Real agents: untested". Fix: `alternatives/C-roles/tools/check-c.sh` (or a stage in `processes/Roles/process.fsm.json`) — run one short path with `--agent claude` through an agent loop and send a failure back to Design.
4. **skill / check (low)** — `MAPPING.md:55` states a behaviour the engine does not have for missing outputs; `check.sh --mapping` could flag `revise` claims on states whose outputs are required files.
5. **design (low)** — `accepted` names two different facts in `Section`; the Reviewer's open finding on stale intro/conclusion was left.
