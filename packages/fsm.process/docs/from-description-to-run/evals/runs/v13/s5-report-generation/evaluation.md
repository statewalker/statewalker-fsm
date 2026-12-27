# Evaluation: s5-report-generation, v13 (Formalize export)

Evaluator reruns on copies, with a frozen copy of the skill's scripts
(`/tmp/claude-0/s/095379950585/scratchpad/fzi/v13/s5-report-generation/eval/s5-report-generation/{scripts,a,b,c}`,
`FSM_CLI=packages/fsm.process/scripts/cli.mjs`). There is no `LOG.md` and no `FRICTION:` line: this folder is the
export of a Formalize run, and its engine record (`logs/metrics.json`, `logs/formalize-history.txt`) stands in for one.

**Total 20 / 24, C9 pass.**

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` → `valid: TechnicalReport, WriteSection`, 0 warning lines; `check.sh` on copies a and b: `validate: ok; build: ok`. (The static check has 3 warnings, scored under C5/C6.) |
| C2 | 1 | 10 paths, all `PASS` on a and b (exit 0). Expected paths: happy (`gen-approved-1`) ✓, outline sent back once (`gen-approved-2`, route `ApproveOutline:sendBack`) ✓, cancel (`gen-abandoned-2..5`, at brief, outline and final approval) ✓; **a section needing two fix rounds: none** (the summary's `unproved WriteSection: … ReviewSection:acceptedAsIs, ReviewSection:fixAsked`); **final changes to one section: none** (`not generated branch ApproveReport:changesAsked (… no answer its form schema allows takes changesAsked)`). 3 of 5 = ≥ ½. Both ends covered. |
| C3 | 3 | MAPPING.md rows cover brief, outline + approval loop, parallel sections with draft/review loop and accept-as-is with notes, the join, intro/conclusion, ordered joining, appendix, final approval with re-run of named sections only (`WriteSections.spawn.skipIf`), both ends. Additions are justified: `ComposeOutline`/`PublishSection` (engine), cancel at brief (expert's `states:decline:Brief`), engine failure ends. |
| C4 | 3 | Persons are `asks` (Brief, ApproveOutline, ApproveReport); per-section work is a `spawn` with `forEach`, keys `"section-" + item.id + "-v" + string(state.visit)` (new keys on re-spawn: `section-s2-v2`); results reach the parent through shared `sections/<id>.md` and `.notes.md`, read by `ComposeReport`; agents have `Write` where they write files (Draft, Assemble), `Read` only for the reviewer. Composites `Outlining` (outputs `outline`) and `Assembly` (outputs `report.md`) are real phases with description and outcome. Agent states (tier/effort, own): Outline normal/medium, Assemble normal/medium, DraftSection normal/medium, ReviewSection normal/medium (root default normal/medium); all fit (writing and judging against rules; the outline is light design). No vendor `agent.model`. |
| C5 | 2 | Descriptions are imperatives, outcomes checkable. Minor gaps: ReviewSection's agent is offered `acceptedAsIs`, a data decision (`warn RULE AGENT EVENT … the chart's own event enum (accepted, fixAsked) is replaced by the table's events (accepted, acceptedAsIs, fixAsked)`), left as contested; `Brief` declares outputs `namedSections`/`changeRequests`, which are ApproveReport's facts, not in its outcome. |
| C6 | 2 | Tables only, no code; spawn keys fixed per visit; the person-free loops are bounded (`rounds.max 3`, `maxFixRounds`). Gap: DraftSection's `set.fixRounds: has(vars.fixes) ? int(vars.fixRounds) + 1 : 0` reads `fixRounds` unguarded (`warn DATA READ BEFORE WRITE WriteSection/DraftSection fixRounds`); with a reviewer stand-in returning `fixes: []` (as its prompt asks on `accepted`), the cases layer fails: `RULE SET FAILS WriteSection/DraftSection: drafted: … fixes=[]; fixRounds=absent; section.md: No such key: fixRounds` → `LAYERS FAILED`. |
| C7 | 3 | Copies a and b: the same 10 `PASS` lines, identical `route:`/`visits:` lines in every `logs/check/*.txt`, children `{"WriteSection":1}` ×7, `{}` ×3, identical md5 of every instance data file. Evaluator paths `e-changes` and `e-fixrounds` also identical on both. |
| C8 | 3 | `logs/metrics.json`: machine 927 s (wall 943 − expert 16), 18 agent calls, 3 rework calls, 1 question round (3 questions). History: Validate 2 visits (one send-back to Slice, step 37), WritePhase one `revise`, Verify 2 rounds (the second after the designed `toPaths` → Build). No dead end. |
| C9 | pass | `check.sh c claude e-changes` (a realistic brief, then `s2: Add the tax credit.`, then approve) → `PASS e-changes (approved)`, route `… ApproveReport -changesAsked-> WriteSections … -approved->`, `children: {"WriteSection":3}` (only s2 re-spawned). `shared/sections/s2.md` gained `### Tax credits` (4 mentions); notes empty, no appendix (the reviewer accepted every section first time, so the real fix loop was not exercised). |

## Expectations

- Brief form (subject, audience, questions ≤ 8): ✓ (`briefed` rule: 1 ≤ questions ≤ `params.maxQuestions`, default 8).
- Outline agent + approval loop with reason: ✓ (`sendBack` → Outline; prompt reads `outlineComments`).
- Sections fan-out, Draft ↔ Review bounded to two fix rounds, accepted with notes, results to parent: ✓ in the chart; verified by the evaluator's `e-fixrounds` path (reviewer always `fixAsked`): 3 drafts and 3 reviews per child, `report.md` ends `## Appendix: remaining reviewer notes … - tighten round 3`. No session path proves it.
- Assemble code join in outline order + agent intro/conclusion + appendix: ✓ (`ComposeReport.write`).
- Final approval: approve / changes to named sections (only those re-spawned, new keys) / cancel: ✓ in the chart; verified by `e-changes` (scripted and real): 3 children, s1 kept, s2 redrafted with `comments` = `s2: Add the tax credit.` (the id prefix is passed on to the writer, cosmetic). No session path proves it.
- Ends approved/abandoned: ✓.
- Paths: happy ✓, outline sent back ✓, two fix rounds ✗, final changes ✗, cancel ✓.

## Expert answers honoured

- `data:change-requests` (comments per named section): honoured (`changeRequests` → `comments` parameter; the writer and reviewer prompts read it).
- `states:decline:Brief` (cancel at brief ends abandoned): honoured (`Brief` `abandoned` → end).
- `states:condition:Brief` (one to eight questions): honoured (`>= 1 && <= params.maxQuestions`).

## Path checks

The generated paths pin `route` and `visits`, which tell them apart; `check.sh` printed no `AMBIGUOUS` line. But they check no file and no child count (13 `NEEDED` crossings: `report.md`, `section.md`, `fixRounds`, `remainingNotes`, `fixes`…), and every child row is the same `accepted` stand-in with `section.md` `# Draft\n\nText.\n`, so nothing pins the child's loop or the appendix.

## Agent prompt context (ReviewSection, `e-fixrounds`, `root.1/jobs/agent.ReviewSection.3.json`)

```text
## Where this state sits

- Part of the process TechnicalReport — Write a technical report on a subject for a requester, from the brief to the requester's approval. Expected outcome: …
- Started by its state TechnicalReport › WriteSections — Write the sections at the same time, one WriteSection child per section: … 
  - variable `outline` = {"title":"Heat pumps","sections":[…]}
  - variable `namedSections` = []
  - variable `changeRequests` = []
- Process WriteSection — Write one section of the report and have it reviewed: … 
  - variable `subject` = "Heat pumps"
  - variable `audience` = "home owners"
  - variable `id` = "s1" … variable `maxFixRounds` = 2
## How the previous visit ended

tighten round 2
```

The ancestors give the context; but the reviewer's "previous visit" reason is its own earlier fix list, with "change only what its reason names": misleading for a judge.

## Findings

1. **skill, high** — the path generator (`.claude/skills/fsm-process-from-description/scripts/smoke.mjs`) covers only the root's branches and never plays a child's agent loop (all ReviewSection rows `accepted`), and cannot answer a form whose rule needs a runtime id although `processes/cases.json` holds the answer. Fix: cover each spawned child's branches with gated stand-in rows (`fixAsked` on attempts 1..maxFixRounds+1); try `cases.json` form values (ids mapped onto the simulated data) and build `<id> + ":" + text` for `startsWith(<expr> + ":")` terms.
2. **skill, medium** — an unguarded counter (`int(vars.fixRounds)` keyed on `has(vars.fixes)`) passed with a warning and makes the cases layer refuse realistic stand-ins. Fix: `reference/tables.md` counter idiom keyed on the counter itself; Formalize's Verify sends `DATA READ BEFORE WRITE` back to Draw.
3. **engine, medium** — the agent's event enum is the table's events (offers `acceptedAsIs` to the reviewer), and a loop re-entry hands the state its own last exit reason. Fix: enum from claimed events only; the entering transition's reason.
4. **skill (Formalize), medium** — `verified` true with a source decision branch (`changesAsked`) and the child's fix loop unproved. Fix: Verify (`formalize/processes/Formalize/triggers/formalize.ts`, DESIGN.md §8) sends `not generated branch|loop` lines and unproved source-decision pairs to Paths like unproved ends.

## Top three changes to Formalize

1. **Verify** (`formalize/processes/Formalize/triggers/formalize.ts`; DESIGN.md §8): require a passing path for every source decision branch and loop, not only every end; route `not generated branch/loop` and unproved decision pairs (`fixAsked`, `acceptedAsIs`, `changesAsked`) to Paths (`toPaths`). This alone would have produced the two missing paths (C2 1 → 3).
2. **Paths/WriteCases prompt** (`formalize/processes/Paths/prompts/WriteCases.md`): when Verify names a branch, write the hand path and its gated stand-in rows (a realistic two-section outline, a reviewer returning `fixAsked` until `acceptedAsIs`, an ApproveReport answer using an outline id), and add `checks` (`children`, `files: report.md` contains the appendix) so they are not vacuous.
3. **Validate** (`formalize/processes/Formalize/prompts/Validate.md` and its lint): treat `RULE AGENT EVENT` and `DATA READ BEFORE WRITE` as send-backs to Detail instead of accepting a "contested" reason, with the fix spelled out (a guarded counter; a data decision on a claim moved out of the agent's enum).
