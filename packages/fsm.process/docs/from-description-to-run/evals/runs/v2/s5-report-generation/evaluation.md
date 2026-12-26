# Evaluation: s5-report-generation, Formalize v2

**Total 21 / 24.** C9 was not run.

| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3 | 2 | 3 | 2 | 2 | 3 | 3 | 3 | not run |

## Basis

- I ran no command. The two reruns were made for me; I read their outputs (`check-a.txt`, `check-b.txt`) and the runs under `a/.home` and `b/.home`.
- Layout: `library/` stands for `processes/`, `mapping.md` for `MAPPING.md`, `report.md` for `RESULT.md`. `check.sh` looks for `MAPPING.md` and so prints "missing or empty".
- Not found: `logs/shared/` in the work folder, and `formalize/V2.md` in the places I searched (the repository's `packages/fsm.process/docs` and `scratchpad/v2`). Neither was used.
- Short names below: TR = `library/TechnicalReport/process.fsm.json`, WS = `library/WriteSection/process.fsm.json`.

## Scores

### C1 Valid and built: 3

`check-a.txt:1` and `check-b.txt:1`: `validate: ok; build: ok`. `a/logs/check/validate.txt` and b's hold only `valid: TechnicalReport, WriteSection`, with no warning. `build.txt` lists both hashes.

### C2 Every path runs: 2

All 13 paths pass on both copies.

| Expected | Path | Result |
| --- | --- | --- |
| Happy path | `happy` | approved |
| Outline sent back | `outline-sent-back-four-times` | approved |
| Section needing two fix rounds | `section-with-notes`; in the parent, `report-changed-four-times` | acceptedWithNotes; approved |
| Final changes to one section | `report-changed-four-times` | approved |
| Cancel at the outline | `outline-cancelled` | abandoned |
| Cancel at the final approval | none | **not run** |

The source and the expectations both name the last one. `report.md:134` admits it: "No path cancels at the final approval". `check-a.txt:21` lists `FinalApproval/ReviewReport:cancelled` as `unproved`: a covering route exists, but no run takes it.

`WriteSections:cancelled` is also unrun. `section-cancelled` stops at the child, so nothing shows a child's cancel abandoning the report. `CheckOutline:malformed` has hand cases but no run.

### C3 Fidelity: 3

- Every step of the source has a row in `mapping.md` and its states in the chart: the 1 to 8 question limit (TR:339), one section per question with two or three points (TR:667), parallel sections (TR:939), two fix rounds (WS:667), notes kept (WS:714), the appendix (TR:1389), and only named sections redone (TR:939).
- The ends are the source's `approved` and `abandoned`.
- The three-attempt retry and the try-again-or-cancel form come from the expert's answers q8 and q10. The two extra states (`KeepSection`, `Abandoned`) are disclosed in `report.md:122`.
- `mapping.md` is thin: it gives no kind per state and has no Goals section. I count that under C5.

### C4 Right primitives: 2

**Good**

- People are `asks`; decisions are rule tables; each section is a spawned child with a key per visit (`section-1-v1`, `section-1-v2`, `section-2-v3`).
- Results return through `shared/sections/*.md` and `shared/notes/*.md`, declared as exports and imports.
- Every agent state has a prompt and a stand-in. All return variables, so none needs `Write`.

**Fault: writers and reviewers are not told what the report is about.** The spawn passes `place`, `heading`, `points`, `audience`, `requestedChange` and `sectionText` (TR:942-949). It passes no subject, title or question text, and a search of `WriteSection` finds none of them. For the subject "Home batteries", the first writer's prompt (`a/.home/report-changed-four-times/…/root.1/jobs/agent.WriteText.1.json`) has this section, shortened only where marked:

> ## Where this state sits
>
> - Part of the process TechnicalReport — Write a technical report on a subject for a requester, from the brief to the final approval. Expected outcome: report.md holds the report the requester approved; or the requester cancelled, which abandons it.
> - Started by its state TechnicalReport › WriteSections — Have every section to write written at the same time […]
>   - variable `sections` = [{"place":1,"question":1,"heading":"What does it cost?", […]}, {"place":2,"question":2,"heading":"Is it safe?", […]}] […]
>   - variable `requestedChanges` = null […]
> - Process WriteSection — One section is drafted, or revised from the requested change, by its own writer, then checked by a reviewer, with at most two rounds of fixes. […]

"Home batteries" appears nowhere in that prompt. A real writer would have to guess what "What does it cost?" refers to unless the bullet points say so. The stand-ins only echo their inputs, so no path shows this.

**Smaller gap.** `WriteIntroductionAndConclusion` does not get `audience`, either directly or from `Assemble` (TR:1016-1037, 1125-1147).

**Hierarchy**

- `Brief`, `Outline`, `Assemble` and `FinalApproval` are real phases, each with a description, an outcome and outputs its leaves write.
- The source's step 3 has no composite: `WriteSections` and `CollectNotes` stand in the root (disclosed, `report.md:123`).
- `WriteSection` is flat, with 8 states. Writing with its retry and reviewing with its retry would make two natural groups.

**Tier and effort**

| Agent state | Tier / effort | Fit |
| --- | --- | --- |
| ProposeOutline | normal / medium | fits |
| WriteIntroductionAndConclusion | normal / medium | fits |
| WriteText | normal / medium | fits |
| ReviewText | normal / medium | fits |

Each is set on the state itself. None names a vendor's model.

### C5 Goals and events: 2

- Outcomes are checkable and composites' outcomes follow from their children.
- Many descriptions are not imperatives: "The requester gives the subject…" (TR:128, 182), "The assistant proposes…" (TR:358), "The requester reads the outline…" (TR:820), "One section is drafted…" (WS:3). The skill asks for an imperative `description` (`SKILL.md:52`).
- `given` is described as "The requester gave the brief", but its second rule fires when the form is **declined** (TR:294-301). The history would then record something false.
- `notesLeft` and `noNotesLeft` both lead to `Assemble` (TR:84-93), so that decision changes nothing.
- `mapping.md` has no Goals section naming the fact true at each end (`check-a.txt:4`).

### C6 Code: 3

- The logic is rule tables. The only TypeScript is the engine's stand-in player and its index.
- Spawn keys are fixed by place and visit. Counters change only with a transition.
- Agent retries stop at 3 and then ask a person; fix rounds stop at 2. Loops without a limit each pass through a person.
- Readability: the `CheckOutline` conditions are repeated in full in `when` and `reason` (TR:667, 680).

### C7 Reproducible: 3

- `check-a.txt` and `check-b.txt` differ only in one timing (147 ms against 146 ms).
- `report.md` is the same in both copies for all 7 paths that write one, as are the non-empty section and note files of the `section-*` paths.
- Child counts match: 6 for `report-changed-four-times`, 2 for every other approved path, 0 for `outline-cancelled`.

### C8 Effort: 3

- One visit each to `ValidateLibrary`, `ProveRoutes`, `ProveRules` and `ProveDataPaths`; no send-back and no dead end.
- The 2 rework calls are the second visits to `WriteQuestions` and `CheckAnswers`, caused by a real follow-up to answer q8.
- Machine time 1633 s (wall 1674 s less 41 s waiting), 24 agent calls, $9.50.
- Validate attempts made inside the `WriteLibrary` call cannot be seen: the history is cut.
- `WriteLibrary` took 522 s. `CopyToTarget` took 236 s and 82,726 output tokens for a copy, the most output of any stage.

### C9 Real agent: not run

By reading, the prompts are short, name their events and match the rules. The missing subject is the main risk.

## Path checks

There are no `AMBIGUOUS` lines, and most paths pin what makes them distinct. The strongest is `report-changed-four-times`, which pins visits, 6 children, the refusal text, the kept notes and the absence of old ones.

Weak or empty checks:

- `happy`: `introduction: ""` and `conclusion: ""` hold for every approved path, since `JoinReport` empties them.
- `sections-retried`: its `route` (`WriteSections`, `CollectNotes`) holds for every approved path. Its two form checks do the work.
- "Written for office managers." comes from the stand-in for every first draft.

## Expert answers

All 11 answers are honoured; none was overridden.

| Answer | Where |
| --- | --- |
| q1, q2 no limit | No counter on `ReviewOutline` or `ReviewReport`; four rounds run for each |
| q3 brief refused with the reason | TR:335-352; `brief-refused-twice` |
| q4 one more check after round two | WS:663-684; `section-with-notes` has 3 reviews and keeps only check 3's note |
| q5 revise the text, review against the change | Both prompts; `requestedChange` and `sectionText` passed |
| q6 two new rounds | New child per redo; `root.3` has 3 writes and 3 reviews |
| q7 only named sections | TR:1630-1648; "Title: shorter" refused twice |
| q8, q10 three attempts, then ask, no limit | The three `Count…Failure` / `Decide…` pairs and their paths |
| q9, q11 wait without limit | No deadline on any form (seen by reading, no path can show it) |

## Findings

1. **skill, high.** Section writers and reviewers do not get the subject. Cause: `design/top-level.json:26` lists the Sections phase's needs without `subject` or `title`, and no later step questions it. Fix: see change 1.
2. **skill, medium.** No path cancels at the final approval, nor carries a child's cancel to the report's end. `WritePaths.md` says "Write only these paths" and leaves out declines and cancels; `CheckCoverage.md` says of every other end "list no entry for it". Fix: see change 2.
3. **skill, medium.** Declarative descriptions, one event text that is false on a decline, and a mapping without Goals under a name the check does not read. Fix: see change 3.
4. **skill, low.** `CopyToTarget` returns every copied file by name, and the export includes `.home` (1,240 files in the folder). Fix: in `CopyToTarget.md`, skip `.home` and `.fsm-process`, and return a count.
5. **engine, low.** The two rules of `given` share an event but only one has a description, and nothing warns that it fires on `declined`. Fix: a lint when one event is raised by both `answered` and `declined`.
6. **scenario, low.** The Paths line of `expectations.md` says only "cancel", while its Ends line names two places. Fix: name both cancels as paths.

There is no `LOG.md`, so there are no `FRICTION:` lines to quote.

## Top three changes to Formalize v2

Files are under `scratchpad/v2/processes/`.

1. **`DesignPhaseInside/prompts/DrawPhaseInside.md`** (and the `needs` rule in `Formalize/prompts/DrawTopLevel.md`): for every agent step, and every process started per item, list what a person given only those inputs would need: the subject, the title, the question answered, the audience. Add what is missing to `needs` and to the parameters. Raises C4.
2. **`Formalize/prompts/WritePaths.md` and `CheckCoverage.md`**: require a run for each place where the source names an end, and one where a child's non-success end reaches the parent. Return `pathMissing` otherwise. Raises C2.
3. **`Formalize/prompts/WriteLibrary.md` and `WriteReport.md`**: write every description as an imperative; give a decline its own event, or a text true of both; write `MAPPING.md` with each state's kind and a Goals section naming each end and its fact. Raises C5.
