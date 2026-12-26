# RESULT: Writing a technical report

Library: `processes/TechReport` (the root) and `processes/ReportSection` (one child per section). Mapping: `MAPPING.md`.

- Smoke run: `approved`. Real run (`real-redo`, claude): `approved`, its scripted dry run too.
- Last full check (`logs/check/summary.txt`, `logs/09-check.txt`): validate, build, routes and dataflow ok; every end proved (3/3 and 6/6); 12 of 13 scripted paths PASS. **`gen-incomplete-1` does not end**: a limit of the generator, contested below.
- Validate runs: 2 (`logs/01`, `03`). check.sh runs: 9 (`logs/02`, `04` to `10`, and one `--mapping` repeated to save its output: three `--mapping`, one `--static`, one dry run, three full, one real).
- Sequence diagram: `logs/check/sequence.md`. Real run's summary: `logs/check/summary-claude-real-redo.txt`.

## Ends and loops

| end or loop | how it is shown |
| --- | --- |
| `approved` | `smoke`, `as-is`, `redo`, `gen-approved-*`, `real-redo` |
| `abandoned` at the outline, at the final approval | `gen-abandoned-3`, `gen-abandoned-1` |
| `abandoned` at the brief (assumed) | `gen-abandoned-2` |
| `incomplete` (assumed) | `gen-incomplete-2` to `4`; on a redo, `redo-lost` (`missing` names only `s2`) |
| `checkFailed`, `failed`, `childFailed` of the root | `proof.md` only: the engine sends them, and the chart routes each one out |
| outline sent back until approved | `redo`, `real-redo` |
| two rounds of fixes, then accepted as it is, notes in the appendix | `as-is`; the bound is pinned by three cases in `cases.json` |
| one round of fixes, then accepted | `smoke`, `redo` (section `s1`) |
| changes to named sections only, then assembled again | `redo`, `real-redo` (three children in all: `s1` is not written again) |
| a form asked again until usable | `gen-incomplete-3`, `gen-incomplete-4`, `gen-approved-2`; nine questions and an unknown section id by `cases.json` |

## The real run

`paths/real-redo.json`: two questions, the outline sent back once, `s2` sent back at the final approval. It ended `approved` after 10 agent calls in about a minute.

- The revised outline names the costs of a cache, as the comment asked. That comment's length limit (120 words a section) reached the writers through `outlineComments`.
- The redone `s2` has the expiry example asked for (`max-age=60`); the introduction was brought in line with it.
- The reviewer accepted all three texts at the first review, so **no real agent took the fix loop or the as-is bound**: only the stand-ins show them. This is where the run differs from the stand-ins. No appendix was written, since no notes remained.

## Assumptions

No question was put to the owner: no open point leads to different routes without a hint in the source.

| the source says | chosen | why |
| --- | --- | --- |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes" | the reviewer checks once more after the second fix: three reviews at most | notes that remain after two fixes need a review after them |
| "only those sections go through step 3 again" | a section sent back gets two new rounds of fixes | step 3 includes them |
| nothing on cancelling at the brief | a declined brief ends `abandoned` | the source's one non-success end |
| "cancels" | declining the form | the form's own way out |
| nothing on a section without a text | the end `incomplete`, `missing` naming the sections | no source end fits; nobody cancelled |
| "sends it back with comments", "asks for changes to named sections" | empty comments, unknown sections or empty changes are asked again | the next step needs them |
| "asks for changes to named sections" | sections named by id; one text of changes for all of them | the ids are shown beside the headings |
| comments on the outline | they reach the writers, the reviewers and the introduction's writer | a comment on length or tone binds the text too |
| "Remaining reviewer notes are listed in an appendix" | no appendix when none remain | nothing to list |
| the outline and introduction checks | three calls, then `checkFailed` | a loop without a person is bounded |

## Outside resources, departures

Outside resources: none, so no fakes. Departures: none. `maxQuestions` (8) and `maxFixRounds` (2) are parameters.

A limit of a check: the prompt asks a section to have no heading at all, the table refuses only the section's own heading, since a `#` line may be a comment in a code sample.

## Contested

- **`gen-incomplete-1` NOT ENDED.** The path wants `s2` accepted on the first visit and lost when it is redone. The generator's stand-in rows are chosen by path name and attempt, so they play the same accepted text both times, and the process rightly goes on to the final approval. `redo-lost` runs that route with a row chosen by input, and passes. testing.md says to delete such a path; this session may not delete files, and each full check writes it again.
- **`Sections`: GAP and SET FAILS.** The cases fill `sections` with strings (`["x"]`); its items are objects, checked by the schema and the rule of `Outline`. The case "one section lost" and the `incomplete` paths show the rule on real data.
- **`Review`: UNCHANGED OUTPUT `verdict`.** `Write` sets it to `null`, as agents.md asks, so a verdict always changes it. Every path through `Review` shows it.
- **AMBIGUOUS smoke.** The smoke path is generated; `as-is` and `redo` carry the visits, children and files that tell the routes apart.
