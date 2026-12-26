# RESULT

**Every path passed** (`verified` = true): 10 of 10 scripted paths. The two `real-*` paths have not been run.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       bound-propose-outline (checkFailed)
PASS       cancel-outline (abandoned)
PASS       cancel-report (abandoned)
PASS       decline-give-brief (abandoned)
PASS       outline-repeat (approved)
PASS       reask (approved)
PASS       report-repeat (approved)
PASS       section-bound (approved)
PASS       section-fix-once (approved)
PASS       sendback-propose-outline (approved)
```

## Paths

| path | end reached |
| --- | --- |
| `paths/bound-propose-outline.json` | `checkFailed` |
| `paths/cancel-outline.json` | `abandoned` |
| `paths/cancel-report.json` | `abandoned` |
| `paths/decline-give-brief.json` | `abandoned` |
| `paths/outline-repeat.json` | `approved` |
| `paths/reask.json` | `approved` |
| `paths/report-repeat.json` | `approved` |
| `paths/section-bound.json` | `approved` |
| `paths/section-fix-once.json` | `approved` |
| `paths/sendback-propose-outline.json` | `approved` |
| `paths/real-straight.json` | not run |
| `paths/real-outline-sendback.json` | not run |

## Files

- `MAPPING.md`, `RESULT.md`
- `processes/ReportWriting/`: `process.json`, `process.fsm.json`, `lib/standins.ts`, `prompts/ProposeOutline.md`, `prompts/WriteFrame.md`, `scripted/index.ts`, `scripted/standins.json`
- `processes/SectionWriting/`: `process.json`, `process.fsm.json`, `lib/standins.ts`, `prompts/ReviewSection.md`, `prompts/WriteSection.md`, `scripted/index.ts`, `scripted/standins.json`
- `paths/`: the twelve path files above
- `logs/chart-texts.json`, `logs/code-size.json`, `logs/coverage.json`, `logs/residue.json`, `logs/validate.txt`, `logs/mapping.txt`
- `logs/check/`: `summary.txt`, `exit.txt`, and one `<path>.trace.json` for each of the ten scripted paths

There is no `fixtures/` folder: the process uses no outside system.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |

No questions were answered (there is no answers file), and none is left open. So no answer is marked `assume`. The decisions below were still taken while modelling, and **neither an expert nor the owner has confirmed them**.

## Outside resources

None, so no fakes. The agent work is played by scripted stand-ins in the paths.

## Ambiguities and decisions

| the source leaves open | decision taken |
| --- | --- |
| what declining a form means, including the brief form (the source names cancelling only at the outline and the final approval) | it cancels: the run ends `abandoned` |
| cancelling while sections are being written | not offered |
| how "two rounds of fixes" counts | up to two revisions and three reviews; fixes listed by the third review are kept as notes and the section is accepted |
| how often the outline or report may be sent back | no limit; the requester can cancel |
| the fewest questions | at least one |
| how changes name a section | one line per change, `<heading>: <what to change>`, with the exact heading; outline headings must therefore be distinct |
| the sections not named in a change request | they keep their text; the introduction, conclusion and report are made again |
| the fix count for a section reopened by a change request | it is written by a new `SectionWriting` child, so its count starts again |
| an agent's output that fails its check | it is retried; the third failure ends `checkFailed` |
| a section that cannot be written or reviewed | the whole report ends `childFailed` |

## Coverage

`logs/coverage.json` lists one untaken pair:

- `ReportWriting/WriteSections:childFailed`: a gap to fill. It needs a section child to end in `checkFailed`, `failed` or `timedOut`. A scripted stand-in that fails a section's check three times should reach the first of these.

No path was left untraced.

## Untested

- Real agents: how good the outlines, sections, reviews, introduction and conclusion are, and whether the prompts lead agents to pass the checks. The checks test form, not whether a report answers the questions.
- The `childFailed` end.
- By the pairs the paths took: the `checkFailed` routes of `WriteFrame`, `WriteSection` and `ReviewSection` (only `ProposeOutline`'s is taken), and the `failed` and `timedOut` ends.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | stand-in rows | trigger / handler / coded stand-in lines |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ReportWriting` | 8 | 14 | 6 | 1 | 2 | 5 | 0 / 0 / 0 |
| `SectionWriting` | 3 | 5 | 0 | 0 | 2 | 6 | 0 / 0 / 0 |

Lines of code left: 0. There is no residue. `code-size.json` also counts 93 `player` lines for each process, which are not part of that total.

## Next step

Run a path with the real agent: `check.sh <work> claude real-straight`, where `<work>` is this folder. `real-outline-sendback` can be run the same way.
