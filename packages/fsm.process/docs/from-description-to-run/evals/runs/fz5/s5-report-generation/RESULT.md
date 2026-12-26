# RESULT

Processes: `processes/TechnicalReport/` (root) and `processes/ReportSection/` (one per section). Each has `process.fsm.json` and `process.json`; prompts are in their `prompts/` folders. The mapping from the source is in `MAPPING.md`.

## Check

Every path passed (`verified`: true), 34 of them. `logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       approved (approved)
PASS       bound-assemble (checkFailed)
PASS       bound-draft-section (checkFailed)
PASS       bound-introduce-and-conclude (checkFailed)
PASS       bound-outline (checkFailed)
PASS       bound-review-section (checkFailed)
PASS       brief-blank (declined)
PASS       brief-too-many-questions (approved)
PASS       cancel-outline (cancelled)
PASS       cancel-report (cancelled)
PASS       changes-repeat (approved)
PASS       changes-twice (approved)
PASS       changes-unclear (approved)
PASS       decline-brief (declined)
PASS       decline-outline (declined)
PASS       decline-report (declined)
PASS       notes-cleared (approved)
PASS       notes-in-appendix (approved)
PASS       one-round-each (approved)
PASS       outline-comments-missing (approved)
PASS       outline-failed (failed)
PASS       outline-repeat (approved)
PASS       outline-twice (approved)
PASS       section-accepted (sectionAccepted)
PASS       section-failed (childFailed)
PASS       section-fixed-once (sectionAccepted)
PASS       section-fixed-twice (sectionAccepted)
PASS       section-kept-with-notes (sectionAccepted)
PASS       section-no-fix-rounds (sectionAccepted)
PASS       sendback-assemble (approved)
PASS       sendback-draft-section (sectionAccepted)
PASS       sendback-introduce-and-conclude (approved)
PASS       sendback-outline (approved)
PASS       sendback-review-section (sectionAccepted)
```

The traces are in `logs/check/`. The mapping lint is in `logs/mapping.txt`.

## Paths

| path | end |
| --- | --- |
| `paths/approved.json` | `approved` |
| `paths/bound-assemble.json` | `checkFailed` |
| `paths/bound-draft-section.json` | `checkFailed` |
| `paths/bound-introduce-and-conclude.json` | `checkFailed` |
| `paths/bound-outline.json` | `checkFailed` |
| `paths/bound-review-section.json` | `checkFailed` |
| `paths/brief-blank.json` | `declined` |
| `paths/brief-too-many-questions.json` | `approved` |
| `paths/cancel-outline.json` | `cancelled` |
| `paths/cancel-report.json` | `cancelled` |
| `paths/changes-repeat.json` | `approved` |
| `paths/changes-twice.json` | `approved` |
| `paths/changes-unclear.json` | `approved` |
| `paths/decline-brief.json` | `declined` |
| `paths/decline-outline.json` | `declined` |
| `paths/decline-report.json` | `declined` |
| `paths/notes-cleared.json` | `approved` |
| `paths/notes-in-appendix.json` | `approved` |
| `paths/one-round-each.json` | `approved` |
| `paths/outline-comments-missing.json` | `approved` |
| `paths/outline-failed.json` | `failed` |
| `paths/outline-repeat.json` | `approved` |
| `paths/outline-twice.json` | `approved` |
| `paths/section-accepted.json` | `sectionAccepted` |
| `paths/section-failed.json` | `childFailed` |
| `paths/section-fixed-once.json` | `sectionAccepted` |
| `paths/section-fixed-twice.json` | `sectionAccepted` |
| `paths/section-kept-with-notes.json` | `sectionAccepted` |
| `paths/section-no-fix-rounds.json` | `sectionAccepted` |
| `paths/sendback-assemble.json` | `approved` |
| `paths/sendback-draft-section.json` | `sectionAccepted` |
| `paths/sendback-introduce-and-conclude.json` | `approved` |
| `paths/sendback-outline.json` | `approved` |
| `paths/sendback-review-section.json` | `sectionAccepted` |

`paths/real-report.json` and `paths/real-rounds.json` are for a real agent and are not in the summary above: they have not been run.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-assembles | Who joins the sections under the title and lists the remaining reviewer notes in the appendix: the assistant, which writes the introduction and conclusion, or an automatic assembly service? | assistant. The text does not say who does the joining, but it gives the assistant the only named work in this step ("with an introduction and a conclusion written by the assistant") and mentions no separate assembly service, so the same assistant finishes the report. It joins the accepted sections as they are, in outline order, and lists the remaining reviewer notes in the appendix without rewriting either. | assume | expert |

No question is left open.

Assumption `cast:who-assembles`: the source does not say who does the joining. It names only the assistant as doing work in that step and mentions no assembly service. In the chart, `JoinSections` joins the texts and collects the notes in code, so they stay unchanged; the assistant puts them into `report.md` (`Assemble`) and then writes the introduction and conclusion (`IntroduceAndConclude`).

## Outside resources

The source names no outside system, so none is faked. The assistant, writer and reviewer are stood in for by `processes/TechnicalReport/scripted/` (`index.ts`, `standins.json`) and `processes/ReportSection/scripted/` (same files), with `lib/standins.ts` in each process.

## Ambiguities and decisions

| the source leaves open | decision |
| --- | --- |
| who assembles the report | the assistant (assumption above), with the joining itself in code |
| a blank brief, or more than eight questions | ask again (`incomplete`) |
| a declined form | the report is abandoned (`declined`), kept apart from `cancelled` |
| an outline sent back without comments | ask again (`commentsMissing`) |
| a change request naming no section of the outline | ask again (`changesUnclear`); each line is `<section id>: <change>` |
| how many times the outline or the report may be sent back | no limit |
| how many times an agent may redo work that fails its check | 3 rounds, then `checkFailed` |
| a section that fails | the whole report ends `childFailed` |
| "go through step 3 again" | each named section runs as a new child, with its previous text and the change; unnamed sections are not rewritten |

## Coverage

`logs/coverage.json` lists no `untaken` pair. No path in the summary ends `timedOut`, so that end is untested.

Also untested: the behaviour of real agents, including whether their output passes the checks and how good the text is. The scripted runs only exercise the routes.

## Code

From `logs/code-size.json`:

| process | table leaves | rules | `${}` | `spawn` | `write` | triggers, handlers, coded stand-ins (lines) |
| --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 19 | 11 | 1 | 2 | 0, 0, 0 |
| `ReportSection` | 3 | 5 | 0 | 0 | 2 | 0, 0, 0 |

No code is left (`codeLines`: 0), so there is no residue to explain. The stand-in player (94 and 93 lines) and the stand-in rows (17 and 19) serve only the scripted runs.

## Next step

Run the two real-agent paths, with the export folder as `<work>`:

```sh
check.sh <work> claude real-report
check.sh <work> claude real-rounds
```
