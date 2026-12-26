# Evaluation: s5-report-generation, alternative C (C2 run)

Evaluator reran everything on copies under `/tmp/claude-0/s/123476035823/scratchpad/eval/C2/s5-report-generation/` (`a`, `b`, `c`) with a frozen copy of the skill's `scripts/` and `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` and `validate-strict.txt` in both copies: `valid: ReportSection, TechnicalReport`, no warnings; check.sh: `validate: ok; build: ok`; build hashes for both processes. |
| C2 | 2 | 8/8 generated paths PASS on `a` and `b` (`PASS smoke-TechnicalReport-approved-2 (approved)` …). Expectations: happy (`smoke-…-approved`), outline sent back once (`approved-3`, `abandoned-2`), final changes to one section (`approved-2`, children `{"ReportSection":2}`, key `-v2`), cancel at brief/outline/final (`abandoned`, `abandoned-3`, `abandoned-4`), ends `approved` and `abandoned` all run and pass. The two-fix-rounds section runs only incidentally: `approved-2` trace `root.2` events `drafted, fixesListed, roundsLeft, revised, fixesListed, roundsLeft, revised, fixesListed, roundsUsed, acceptedWithNotes`, and no path pins it (paths hold only `process, expect, route, visits, answers`). `static.txt` lists the rule case `CheckRounds:roundsUsed ← {"fixes":2}` but not ReportSection's covering routes. No path runs more than one section, so the parallel fan-out and "only the named sections re-spawned" are never shown. Docked one point. |
| C3 | 3 | MAPPING.md covers each sentence of the source (brief, outline + revise loop, per-section writer/reviewer, two rounds then accepted with notes, join in outline order, intro/conclusion by assistant, appendix, final approval with named sections, ends approved/abandoned). Additions are owner-approved (q1–q4) or engine-level (malformed output `revise`, `failed`); the heading-level rule is a formatting check stated in RESULT.md. Nothing invented that changes a route. |
| C4 | 3 | Asks: `GiveBrief`, `ApproveOutline`, `ApproveReport`. Decision table: `CheckRounds` (`vars.fixes >= constants.maxFixRounds`). Spawn: `WriteSections` `forEach vars.sections`, key `"section-" + item.id + "-v" + string(state.visit)`, `skipIf` sections already kept and not named in `changes`. Results flow up through shared `sections/<id>.md`, `notes/<id>.md` (`KeepSection` write). Agents with stand-ins and tools: DraftSection/ReviseSection/WriteFrame `read_data, Read, Write`; ReviewSection `read_data, Read` (no file output); ProposeOutline `read_data` (outputs vars). Hierarchy: `Assemble` composite has a description, an outcome and `outputs: report.md` which `ComposeReport` writes; `ReportSection` child has description and outcome. Tiers: no state sets its own; all inherit root `agent: {tier: normal, effort: medium}` — ProposeOutline normal/medium, DraftSection normal/medium, ReviewSection normal/medium, ReviseSection normal/medium, WriteFrame normal/medium: all writing/judging against rules, fits; no `agent.model`. Prompt context comes from ancestors, see quote below. |
| C5 | 3 | Descriptions imperative ("Draft the section…", "Check the section against its bullet points…"); outcomes checkable ("body.md holds every section's text, unaltered, in outline order"); each composite outcome traced to children in MAPPING.md "Goals". Minor: `WriteSections` `failed` description "The work failed." is vague; WriteFrame's `framed` rule cannot prove the texts were rewritten (Reviewer finding). |
| C6 | 3 | No trigger/handler code: every leaf is a table; the only code is the copied stand-in player (`scripted/index.ts` imports `../lib/standins.ts`). Agentless loop bounded (`fixes` ≤ 2; malformed-output `revise` fails on the third). Spawn keys fixed per visit. `fixes` is set on the event commit (`int(vars.fixes) + 1`), not in a re-runnable handler. |
| C7 | 3 | Traces of all 8 paths in `a` and `b` identical (end, children, files, child instances): `same smoke-TechnicalReport-*.trace.json` ×8. |
| C8 | 3 | `logs/metrics.json`: wall 570 s, expert wait 20 s, machine 550 s; 7 calls, `reworkCalls: 0` (no Check→Design or Review→Design/Analyse send-back); Designer ran check-c.sh twice (RESULT.md; only the last, clean `logs/self-check/check.txt` is kept); cost $2.84. |
| C9 | pass | `CHECK_LIMIT=900 check.sh c claude smoke-TechnicalReport-approved-3`: `PASS smoke-TechnicalReport-approved-3 (approved)`; real agents: ProposeOutline ×2, DraftSection, ReviewSection, WriteFrame; `not run by a real agent here: ReviseSection` (the real reviewer accepted at once). The report it wrote is coherent: title, Introduction, one section, Conclusion, no appendix; because the brief is `x`/`x`/`x` the agents wrote that the brief is a placeholder, so this checks the plumbing more than the quality. |

Total: 23 / 24.

## Agent prompt: "Where this state sits" (`a/.home/smoke-TechnicalReport-approved/runs/…/instances/root.1/jobs/agent.ReviewSection.1.json`)

> - Part of the process TechnicalReport — Write a technical report on a subject: brief, approved outline, sections written at the same time, assembly, final approval. Expected outcome: The requester approved report.md; …
> - Started by its state TechnicalReport › WriteSections — Have every section written at the same time, each by its own writer and checked by a reviewer; after a request for changes, only the sections it names. …
>   - variable `sections` = [{"id":"s1","question":"x","heading":"Answer 1: x","bullets":[…]}]
>   - variable `changes` = []
> - Process ReportSection — Draft one section, have it checked, and revise it for at most two rounds of fixes. …

The reviewer gets audience, bullets, question, heading and change as inputs; context from ancestors comes from their descriptions, not hand-written text.

## Path checks

No `AMBIGUOUS` lines. The checks are weak rather than ambiguous: paths pin only the top route and visits; check.sh: `paths-needed: 18 crossings, 0 covered, 18 no path checks`; unproved pairs: ReportSection 6 (`*:revise`, `*:failed`), TechnicalReport 5 (`ProposeOutline:revise/failed`, `WriteSections:failed`, `WriteFrame:revise/failed`).

## Expert answers honoured

- q1 (review after the second fix, then accept with or without notes, no third fix): honoured, seen in `approved-2` root.2 (3 reviews, 2 revisions, `acceptedWithNotes`, note in the appendix).
- q2 (a failed section ends the report failed): honoured in the chart (`WriteSections` `failed` → end); the layers only, no path runs it.
- q3 (cancel at the brief → abandoned): honoured, `smoke-TechnicalReport-abandoned`.
- q4 (changes only to outline sections; intro/conclusion rewritten each assembly): honoured; `report.md` of `approved-2` says "(assembly 2)"; the `changesAsked` rule accepts only section ids.

## Findings

See `evaluation.json`. There is no LOG.md, so no `FRICTION:` lines to quote.

1. (skill/alt C, high) Smoke form answers come from the first rule case, so the brief holds one question: no multi-section fan-out, no partial re-spawn, and the real-agent run gets a placeholder brief. Fix in `alternatives/C-roles/tools/static.mjs` (~line 188) and `alternatives/C-roles/processes/Roles/prompts/Design.md`.
2. (skill/alt C, high) Path checks pin only the top route; child loops (two fix rounds), children counts and files go unasserted, and child covering routes are missing from static.txt. Fix in `static.mjs`; make 0-covered paths-needed a hard finding in the skill's `scripts/check.sh`.
3. (skill/alt C, medium) 11 revise/failed pairs never run, including q2's failed-section end; WriteFrame cannot detect stale texts. Fix: failure/malformed stand-in rows keyed on `attempt` (Design.md) and clearing re-written files on entry.

## Top three changes to alternative C

1. `alternatives/C-roles/tools/static.mjs`: generate per-item form answers with ≥ 2 items (or take a hand case from `processes/cases.json`) so a fan-out path spawns several children and a change path re-spawns one of several.
2. `alternatives/C-roles/tools/static.mjs` (+ `tools/check-c.sh`): pin `children` and the child processes' routes/visits in each smoke path, list child covering routes in static.txt, and treat "paths-needed: 0 covered" as hard.
3. `alternatives/C-roles/processes/Roles/prompts/Design.md` (+ Review.md): require stand-in rows for malformed output and failure of each agent state so the generator can run `revise`/`failed` routes, and have the Reviewer send back an unproved end the owner answered (q2) instead of accepting it as minor.
