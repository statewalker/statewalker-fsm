# Evaluation: s5-report-generation, r3 (Formalize3 compiler)

Rerun on fresh copies (`a`, `b`, and three copies for the real agent) with a frozen copy of the skill's scripts. `R` is `processes/Report/process.fsm.json`, `S` is `processes/Section/process.fsm.json`. Work files live in the evaluator's scratchpad, not here.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate: ok; build: ok` on every copy; `cli validate --strict`: `valid: Report, Section`, no warning. |
| C2 | 3 | 19 of 19 scripted paths PASS on both copies; every expected path is covered (table below). |
| C3 | 2 | Every numbered step, person, loop and end is in the chart. One invented rule contradicts the source: a writer sent back must change `section.md`, or the section, and with it the whole report, stops (`S:257`). The source says that after two rounds the section "is accepted as it is". The rule is in neither `MAPPING.md` nor the assumptions. |
| C4 | 2 | Primitives, hierarchy, tools and tiers are right (below). The gap: a child's failure does not reach the parent. `stopped` is a fixed text (`R:937`) that names no section and is untrue when the agent could not work. |
| C5 | 3 | Descriptions are imperative, outcomes name cells, event descriptions state one fact. `Outline`, `Assemble` and `Writing` each have outcomes their leaves write. (The "which part … and why" gap in `Report`'s outcome is charged to C4.) |
| C6 | 3 | CEL tables only; the only imports are the generated stand-in player's own. Spawn keys are fixed per visit (`section-<id>-v<visit>`) with `skipIf`; fix rounds are bounded at 2, checks at 3 calls. |
| C7 | 3 | Both copies: the same 19 verdicts, identical normalised traces, equal child counts, equal checksums of all final Markdown files. |
| C8 | 3 | 2 `Compile`, 1 `Check`, 0 fix rounds; 174 s machine time, 2 agent calls, $0.869, one question round. No dead end. |
| C9 | fail | The first real run ended `stopped`, not `approved`. Two more runs ended `approved`: 2 of 3 in all. |

**Total: 22 / 24**

## Expected paths

| expectation | path | result |
| --- | --- | --- |
| happy path | `approved` | PASS |
| outline sent back once | `approve-outline-sent-back` (twice) | PASS |
| a section needing two fix rounds | `section-review-fixes-needed-twice`; `section-review-accepted-as-is` (notes in the appendix) | PASS |
| final changes to one section | `final-approval-changes-asked` (s2 twice, 4 children) | PASS |
| cancel | `approve-outline-abandoned`, `final-approval-abandoned`, `abandoned` (at the brief, an assumption) | PASS |

My own probes also pass: five outline rejections in a row, five rounds of final changes over different sections, and a brief with nine questions (asked again).

## C9: why the first run stopped

`check.sh <copy> claude real-approved`: `FAIL real-approved (expected approved, got stopped)`. In section s1 (`root.1`):

1. The subject is "Caching in our web API", a system the agents have no access to. The writer said so in the section and invented nothing.
2. `Review` 2 sent `fixesNeeded`, with: "These need sources the writer did not have. Without them, **keep the text as it is** and invent nothing".
3. `Draft` 3 did that. The guard `files["section.md"] != vars.sentDraft` refused it, and refused calls 4 and 5 too: `checkFailed`, then `stopped`.
4. The third review, which would have accepted the section as it is with its notes, never ran. s2 was accepted and its work was lost.

The refusal text opens with "section.md needs the section's heading as a `## ` line", which was already true.

| run | end | s1 | agent calls | cost |
| --- | --- | --- | --- | --- |
| 1 | `stopped` | 5 drafts, 2 reviews | 12 | $0.514 |
| 2 | `approved` | the guard refused one draft; then `acceptedAsIs` | 11 | $0.374 |
| 3 | `approved` | one fix round, accepted | 8 | $0.294 |

In runs 2 and 3 the files meet the outcomes: title, introduction, sections in outline order, conclusion, and in run 2 the appendix with the reviewer's notes. `WriteFrame` ran only in these two. Neither report answers "What do we cache today?", because the example brief cannot be answered.

## Hierarchy (C4)

- `Outline`, `Assemble` and `Writing` are real phases with one purpose, each with a description, an outcome and declared `outputs` its leaves write. `WriteSections` is a spawn state.
- `Writing` declares no `inputs`, so the start parameters are listed on each leaf instead.
- Prompts get their context from the ancestors. From `root.4/jobs/agent.Draft.1.json` of `final-approval-changes-asked`:

> - Part of the process Report — Write a technical report on the requester's subject, from the brief through an approved outline and reviewed sections to the requester's approval. […]
> - Started by its state Report › WriteSections — Have every section written and reviewed at the same time; after a request for changes, only the named ones. […]
>   - variable `redoIds` = ["s2"] — The ids of the sections the requester wants changed; empty while every section is to be written.
> - Process Section — Write one section of the report and have it reviewed until it is accepted. […]
> - Inside Section › Writing — Draft the section and have it reviewed, revising until it is accepted or two rounds of fixes are spent. […]

| agent state | tier | effort | fits |
| --- | --- | --- | --- |
| `Report/ProposeOutline` | normal | medium | yes |
| `Report/WriteFrame` | normal | medium | yes |
| `Section/Draft` | normal | medium | yes |
| `Section/Review` | normal | medium | yes (judging against rules) |

None names a vendor's model.

## The path checks

- They are strict where I tried them. Five mutations of the charts each failed exactly the two paths that should notice: `changes` not passed, `currentBody` not passed, no `skipIf`, outline comments dropped, one fix round instead of two.
- No `AMBIGUOUS` line.
- Weak spot: in `final-approval-changes-asked` the redone s2 has the same text as before ("Round 1 of s2"), because `{{visit}}` restarts in each child. The path proves that only s2 is spawned again, not that its new text reaches `report.md`.
- The `forms` checks pin only the title and the audience, never the section list or the new outline.
- No stand-in returns an unchanged draft, so no path shows what the guard does to an honest one.
- Not taken by any path: `WriteSections:childFailed`, `Review:failed`, `Review:checkFailed`.

## What the model could not express

`RESULT.md` says "Departures: None". For this source the model covers everything asked. What the library lacks:

- **Which section stopped, and why.** `RESULT.md` carries the expert's answer, "saying which part stopped and why", as met. For a section it is not.
- **The `childFailed` route.** The model sends it to `stopped` with a reason (`model.json:556,564`). `settleChildren` deletes the route (`compiler/model.ts:904`), so the chart ends `childFailed` (`R:157`) and the reason is never set. `RESULT.md` still says it reaches `stopped`. It is now reachable only when a child fails in the engine itself.
- **Changes per section.** One text serves all named sections. This is declared as an assumption and is reasonable.

## Findings

There is no session log, so there are no `FRICTION:` lines to quote.

1. **high, skill (compiler)**: the "must change" guard turns an honest unchanged draft into a stopped report. Fix in `formalize3/compiler/chart.ts` (`keptOf` and its use in the agent rules): where the step is sent back by a reviewer in a bounded loop, let an unchanged file through, so the bound decides. Failing that, refuse it once, with a message of its own.
2. **medium, skill (compiler)**: a stopped child's reason does not reach the parent. Fix in `formalize3/compiler/chart.ts` (the `spawn.missing` rule) and `model.schema.json`: name the items whose child ended outside `join.ends`, and hand their reason back.
3. **medium, skill (guide)**: the example brief asks about a private system. Fix in `formalize3/writer/GUIDE.md`: example values that lead a real agent must be answerable from the inputs or from general knowledge.
4. **medium, skill (compiler)**: `settleChildren` drops the model's `childFailed` route and its `failures` text without a note. Fix in `formalize3/compiler/model.ts:904`: keep a route the model gives.
5. **low, skill (compiler)**: stand-in texts are the same in a redone child. Fix in `formalize3/compiler/artifacts.ts`: put the instance in the sampled text and pin the new one.

## Top three changes that would have raised the score

1. `formalize3/compiler/chart.ts`: finding 1 (C3, C9).
2. `formalize3/compiler/chart.ts` with `model.schema.json`: finding 2 (C4).
3. `formalize3/writer/GUIDE.md`: finding 3 (C9; it caused the situation that finding 1 made fatal).
