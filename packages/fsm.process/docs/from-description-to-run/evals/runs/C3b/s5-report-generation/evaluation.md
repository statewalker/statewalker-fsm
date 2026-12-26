# Evaluation: s5-report-generation, run C3b (alternative C, roles)

Evaluator with a fresh context. Every result below was rerun on copies with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/123476035823/scratchpad/eval/C3b/s5-report-generation/scripts`, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`):
copies `a` and `b` (scripted, one after the other), copy `c` (real agent, `CHECK_LIMIT=900`, once).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: ReportSection, TechnicalReport`, no `error`/`warning` line; `validate: ok; build: ok`. The Designer's own check shows `validate --strict: 0 error(s), 0 warning(s)` (logs/self-check/check.txt:1). |
| C2 | 3 | 8 of 8 smoke paths `PASS` on `a` and on `b`. Every expected path is run (table below). Layers: `routes: ok (ReportSection 14 pairs, 6 covering routes; TechnicalReport 22 pairs, 9 covering routes)`, `cases: ok (14 table leaves, 1374 cases, 19 from cases.json)`. |
| C3 | 3 | Every sentence of the source has a row in MAPPING.md (Stages table), the chart matches it. Additions are owner answers, not inventions: decline of the brief → `abandoned` (q1), `failed` end via `SectionLost` (q4). "No sentence is out of scope." |
| C4 | 3 | Forms for people, CEL tables for decisions, one spawned `ReportSection` per section, joined by `children.all(...)`, results back through shared `sections/<id>.md`, `notes/<id>.md` with `exports` declared; stand-ins with `Write` where a file is an output. Tiers fit (list below). Minor: no stand-in `fail` row, so no path runs a `failed` end. |
| C5 | 2 | Descriptions are imperatives, outcomes mostly checkable, MAPPING.md `## Goals` traces every composite outcome to its children. Gaps: `WriteIntroAndConclusion`'s outcome "of the sections as they now stand" (TechnicalReport/process.fsm.json) is not checked by its rule (the Reviewer's own finding, still open); `childFailed` and `SectionLost:failed` are described only as "The work failed." (TechnicalReport/process.fsm.json:246, 257), which names no fact. |
| C6 | 3 | Tables only, no `triggers/`/`handlers/`. Spawn key `"section-" + item.id + "-v" + string(state.visit)` (TechnicalReport/process.fsm.json:227); rerun run shows `section-s2-v2.json`, `section-s3-v2.json` beside the v1 keys in `instances/root/jobs/`. Agent loops bounded (`rounds.max 3`, `fixRounds` 2); person loops unbounded but each has a way out. |
| C7 | 3 | `a` and `b`: the same end and child count on all 8 paths (e.g. approved-2 `children: {"ReportSection":5}` both), and md5 of every `instances/*/data` and `shared` file identical per path. |
| C8 | 3 | logs/metrics.json: wall 596 s, expert wait 21 s → machine 575 s; 7 agent calls, `reworkCalls: 0`, no Check→Design or Review→Design send-back (review.json `verdict: accepted`). RESULT.md: "The Designer ran the check three times" (3 `check-c.sh` runs = 3 validate attempts, within the prompt's limit of four). Cost $3.05. |
| C9 | fail | `check.sh c claude smoke-TechnicalReport-approved`: `FAIL smoke-TechnicalReport-approved (expected approved, got failed)`. Details below. |

Total C1–C8: **23 / 24**.

## C2: expected paths

| expectation | path | rerun |
| --- | --- | --- |
| happy path | `smoke-TechnicalReport-approved` | PASS, `ended (approved)`, report.md with appendix `### Storage cost\n- Name the source of the storage price.` |
| outline sent back once (reason passed back) | `smoke-TechnicalReport-approved-3` (then approved), `-abandoned-2` (then cancelled) | PASS; the stand-in row for `Outline` keys on `comments contains "recovery first"`, so the comment reaches the agent |
| a section needs two fix rounds | every path that writes sections: `s3` rejected on reviews 1, 2, 3 | PASS; trace `root.3: … fixesListed → CheckRounds -roundsLeft-> ReviseSection … fixesListed → CheckRounds -roundsSpent-> KeepSection -acceptedWithNotes->` |
| final changes to named sections (only those re-spawned, new keys) | `smoke-TechnicalReport-approved-2`, `-abandoned-5` | PASS; `children: {"ReportSection":5}` = 3 + 2 (s2, s3 only), keys `section-s2-v2`, `section-s3-v2`. The path changes two sections, not one; same mechanism. |
| cancel at outline / at final approval | `-abandoned-3`, `-abandoned-2` / `-abandoned-4`, `-abandoned-5` | PASS |
| brief declined (q1) | `smoke-TechnicalReport-abandoned` (nine questions re-asked, then declined) | PASS |

Every end and loop of `expectations.md` is run by a path. The `failed` end (SectionLost, Outline/WriteIntroAndConclusion rounds out) is proved only by the layers: logs/check/static.txt lists its covering routes (`… ApproveReport:changesAsked → WriteSections:childFailed → SectionLost:failed`, `… Outline:revise → Outline:revise → Outline:failed`) and rule cases (`TechnicalReport/WriteSections:childFailed ← …`, `SectionLost:failed ← …`). The source names no such end, so it does not count against C2.

**The path checks themselves.** No `AMBIGUOUS` line in the rerun: each path differs from the others with the same end by its `route` and `visits` (e.g. approved-2 pins `WriteSections: 2`, approved-3 `Outline: 2`). But what makes some paths distinct is not pinned:
- no path has a `children` check, so "only the named sections are re-spawned" (5 children, not 6) passes unproved; check.sh says so: `paths-needed: … keep 1 of 8 paths` and `NEEDED TechnicalReport: var changes … no path checks it where it is used`;
- the `files` checks are `"body.md": "", "report.md": ""…` (exists only) on every path that assembles, identical on approved, approved-2, approved-3, abandoned-4, abandoned-5: vacuous between them. No path checks the appendix, the outline order after "recovery first", or the `Changed as the requester asked:` text;
- the two-fix-round section is exercised on every assembling path but pinned by none (`NEEDED ReportSection: var rounds … var remaining …`).

## C4: hierarchy, tiers, context

Composites: `AgreeOutline` (phase "agree on the outline", outcome, `outputs: outline, changes`), `Assemble` (outputs `report.md`), `ReportSection/ReviewAndFix` (outputs `section.md`, `remaining`). Each is one purpose, with description, outcome and declared outputs its leaves write. `WriteSections` spawns, its child exports `sections/*.md` and `notes/*.md`.

| agent state | tier / effort | from | fits |
| --- | --- | --- | --- |
| TechnicalReport/AgreeOutline/Outline | normal / medium | root (TechnicalReport/process.fsm.json:6) | yes: writing an outline against rules |
| TechnicalReport/Assemble/WriteIntroAndConclusion | normal / medium | root | yes: writing |
| ReportSection/DraftSection | normal / medium | root (ReportSection/process.fsm.json:6) | yes: writing |
| ReportSection/ReviewAndFix/ReviewSection | normal / medium | root | yes: judging against bullets and audience |
| ReportSection/ReviewAndFix/ReviseSection | normal / medium | root | yes: writing |

No `agent.model`. The agents get their context from ancestors, not hand-written text. "Where this state sits" of `agent.ReviewSection.1.json` (copy a, approved-2, root.3):

> - Started by its state TechnicalReport › WriteSections — Have every section written at the same time, each by its own writer and checked by a reviewer; after the requester's changes, only the sections they name. Expected outcome: Every section of this pass is accepted: its text is in the shared data as sections/<id>.md, with the reviewer's remaining notes in notes/<id>.md; the other sections are as they were.
>   - variable `brief` = {"subject":"Choosing a backup strategy …"} — The requester's brief: { subject, audience, questions }.
>   - variable `outline` = {"title":"Backing up PostgreSQL: options, recovery and cost", …}
>   - variable `changes` = [] — …
> - Process ReportSection — Write one section of the report: the writer drafts it, the reviewer checks it against its bullet points and the audience, …
> - Inside ReportSection › ReviewAndFix — Review the section and fix it on the reviewer's list, until the reviewer accepts it or the rounds of fixes are spent. …

## C9 detail

Path `smoke-TechnicalReport-approved` (no `paths/real-*.json` exists; RESULT.md: "The skill's step 5b was not done"). This path runs every agent state and the review loop. `Outline` (claude-sonnet-5-6) wrote a good outline (3 sections, 3 bullets each, ids s1-s3) that passed `outlined`. Then `root.1` DraftSection (job `c/.home/smoke-TechnicalReport-approved/runs/04007ed2…/instances/root.1/jobs/agent.DraftSection.1.json`) took 2 s and 53 output tokens. Its only event was `StructuredOutput {event: "drafted"}`, with no `Write`: `outcome.failure: "the agent left outputs missing: section.md"`. The instance log has `{"event":"failed","facts":{"check":"agent","message":"the agent left outputs missing: section.md"},"source":"check"}`. Then `childFailed` cancelled root.2 and root.3 (their DraftSection jobs are `cancelled`), `SectionLost → failed`. Not reached by a real agent: ReviewSection, ReviseSection, WriteIntroAndConclusion.

The cause: `section.md` is a required output (ReportSection/process.fsm.json:43, no `required: false`). A missing required output is a hard agent failure in the engine (`src/agents/agents.ts:494`), so it never reaches the chart's `drafted` rule (`trim(files["section.md"]) != ""`) or its `rounds: {max: 3}`. MAPPING.md:55 ("an agent's output is malformed → `revise` back to the same agent; `failed` after the third call") does not hold for a missing file. With q4 (one failed section fails the report), one lazy writer turn ended the run. This is the same failure as run C3 on this scenario (runs/C3/s5-report-generation/evaluation.md, "C9 detail"), so the change between C3 and C3b did not address it.

## Expert answers honoured

| q | answer | honoured |
| --- | --- | --- |
| q1 | a declined brief ends abandoned | yes: `Brief` rule `abandoned` on `declined`/`expired`; path `smoke-TechnicalReport-abandoned` |
| q2 | reviewed once more after the second fix, at most 3 reviews / 2 revisions, last notes kept | yes: `CheckRounds` `< constants.fixRounds` (2), `roundsSpent` sets `remaining = vars.fixes`; trace root.3 shows 3 reviews, 2 revisions |
| q3 | changes only to named sections; intro and conclusion rewritten at each assembly | yes for routes (`changesAsked` validates ids against the outline; `Assemble` always reruns `WriteIntroAndConclusion`, two jobs `.1`, `.2` on approved-2). The rewrite itself is asked only by the prompt (Reviewer's open finding) |
| q4 | a technical failure of a section fails the whole run | yes: `childFailed → SectionLost → failed`. This is also what turned the C9 lazy draft into a failed report |

No answer was overridden.

## Findings

1. **skill, high.** One lazy real-agent turn (event submitted, file not written) is a hard failure because the file output is required. In a fan-out where one child failing fails the parent, this kills the whole run before the state's own `revise`/`rounds` can catch it. It happened in C3 and again here. Fix: in `.claude/skills/fsm-process-from-description/reference/agents.md` (the "It fails" bullet, line 11), add a rule: an agent whose job is to write a file that its rule already checks (`trim(files["x.md"]) != ""`) declares that file `required: false`, so a missing file reaches the rule and costs a round rather than the run. Also add it to `children.md` for agents inside spawned children whose failure fails the parent. Add a line to the prompt template: "Write `<file>` with the Write tool before you submit your outputs." (No `FRICTION:` lines exist: alternative C writes no LOG.md.)
2. **skill / alternative C, medium.** The generated paths pin route and visits only. `files` is exists-only and identical on 5 paths, and there is no `children` check. So the distinctive facts of this scenario (only the named sections re-spawned, the appendix, a section accepted with notes after two fix rounds) are run but never asserted; check.sh reports `keep 1 of 8 paths` and 8 `NEEDED` lines. Fix: in `alternatives/C-roles/tools/static.mjs` (the smoke generator), emit `children` counts from the route's spawns and `files` texts from the stand-ins' templates (e.g. `report.md: "## Appendix"` on routes through `acceptedWithNotes`). In the skill's `reference/testing.md`, make a `children` check mandatory for any path through a re-spawn.
3. **alternative C, medium.** No stage runs a real agent, so the C9 failure above went unseen by the Check and the Reviewer, who accepted. Fix: in `alternatives/C-roles/processes/Roles/process.fsm.json` add a short real-agent smoke after Check (one covering route through every agent state, `check.sh <work> claude <path>`), with its failure sent back to Design. Or let `tools/check-c.sh` flag, as advisory, any agent state with a required file output under `rounds` (the rounds cannot catch the missing file).
4. **skill, low.** Event descriptions "The work failed." (`childFailed`, `SectionLost:failed`) name no fact. Fix: in `reference/chart.md`, add a failure-event example to the event-description rule ("A section's child ended failed").
5. **engine, low.** `the agent left outputs missing` bypasses a state's `rounds` even when the state declares a rule that would send the agent back. Fix: in `src/agents/agents.ts:494`, when the state has `rounds`, treat a missing required output as a `revise` with the message "write <file>", up to `rounds.max`.
6. **scenario, low.** "final changes to one section" is met here by a path changing two (s2, s3). That is acceptable, but expectations.md could say "one or more".
