# RESULT: writing a technical report

The library validates strictly, builds and runs. The smoke run (stand-ins) ends `approved`. The real-agent run first ended `incomplete`, which exposed a weakness in the chart; after the fix it ends `approved`.

- `TechnicalReport`: brief, outline and its approval, sections, assembly, final approval.
- `ReportSection`: one section, written and reviewed; one child per section, all at the same time.

## Checks

Last full check (`logs/10-check.txt`, `logs/check/summary.txt`): validate and build ok, routes ok, proof 2/2 ends for `ReportSection` and 6/6 for `TechnicalReport`. The smoke path and 10 generated paths pass. One generated path, `gen-incomplete-1`, did not end; I took it over and it then passed (`logs/11-check-two-paths.txt`). The two rule findings and four data-flow findings left are contested below. `MAPPING.md: ok`.

After that check I changed only MAPPING.md, a README and the taken-over path.

Counts: `validate` 3 times on its own, and once inside each of 9 `check.sh` runs. `check.sh` 11 times: 1 static, 3 full, 3 scripted on named paths, 2 with the real agent, 2 mapping only.

## Ends and loops

| end or loop | shown by |
| --- | --- |
| `approved` | smoke, `gen-approved-1`, `gen-approved-2`, the real run |
| `abandoned` at the brief | `gen-abandoned-2` |
| `abandoned` at the outline | `gen-abandoned-3` (form declined), `gen-abandoned-4` (cancel chosen) |
| `abandoned` at the final approval | `gen-abandoned-1`, `gen-abandoned-5` (cancel chosen) |
| `incomplete` (new, from the owner's answer) | `gen-incomplete-2`, `-3`, `-4`; the first real run |
| `checkFailed`, `failed`, `childFailed` (engine ends) | `proof.md` only: the engine sends them and each has one direct route out |
| outline sent back (`sentBack`) | `gen-incomplete-2`, the real run |
| changes to named sections (`changesAsked`) | `gen-incomplete-1` as taken over, the real run |
| fixes asked by the reviewer (`fixesAsked`) | smoke (one round), `real-main` with stand-ins (two rounds) |
| accepted as it is after two rounds (`acceptedAsIs`), with the appendix | `real-main` with stand-ins, and three rule cases. No real reviewer asked for a fix, so this was never seen with real agents |
| an agent sent back by its check (`revise`) | `Write`: `gen-incomplete-2` to `-4`, and a rule case for a missing file. `Outline`: two rule cases. `Frame` and `Review`: route proof only |
| a form asked again (`reask`) | `gen-incomplete-3` (brief), `gen-incomplete-4` (outline), `gen-approved-2` (final approval) |

## Real agent

Path `paths/real-main.json`: three questions, the outline sent back once, one change to section 1 at the final approval.

1. **First run: `incomplete`** (`logs/09-check-claude-real-main.txt`, `logs/real-main-run1.txt`). The writer of section 3 returned `drafted` at once without calling its Write tool. The file was a required output, so the engine failed the state, the section was given up and no report was made. The other two sections finished and `missing` named the third, as the owner's answer asks. One slip should not lose a report, so the writer's file, and the two files of `Frame`, are now optional outputs that the success rule requires: the agent is sent back, three calls at most. Both prompts now also say to write the file first.
2. **Second run: `approved`** (`logs/12-check-claude-real-main.txt`, `logs/check/summary-claude-real-main.txt`). Every agent passed at its first call, so the new send-back itself was not needed.

What the files of the second run show:

- The report has the title, an introduction, three sections in outline order and a conclusion. It has no appendix, since no note remained.
- The outline's revision added what a retry storm is to section 1, as the comment asked.
- The requester's limit of 200 words reached the writers: the four drafts have 152 to 198 words.
- After the change request only section 1 was written again, and it has the numeric example (64 calls for one request).
- The outline agent copied "(Keep the whole section under 200 words.)" into its bullet points. The requester sees that in the outline; it does no harm in the report.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "up to eight questions" | at least one; a ninth is asked again | no question means no section |
| "sends it back with comments" | comments are needed to send it back | the assistant revises from them |
| "After two rounds of fixes" | up to three reviews: the third accepts the section whatever it finds | two rounds count requests for fixes |
| "asks for changes to named sections" | by number, with one text for all of them; each writer takes what concerns its section | the outline and the form show the numbers |
| "go through step 3 again" | with two fresh rounds of fixes, starting from the section as it stood | it is the whole step again |
| "the report is assembled again" | the introduction and conclusion are brought up to date too | they must fit the changed sections |
| nothing on comments that concern the whole report | the outline's comments also reach the writers, reviewers and `Frame` | a length or tone binds the text |
| "cancels" | choosing cancel and declining the form mean the same | |
| nothing on an agent that keeps failing its check | three calls | loops without a person need a bound |
| the assistant breaks down in `Outline` or `Frame` | the process ends on the engine's `failed` or `checkFailed` | the source names no end for it |

## Owner's answers

Questions in `logs/owner-1.md`, answers in `logs/owner-1.json`; the owner marked both as assumptions.

- A section that cannot be written: finish the others, end on `incomplete`, name the missing one. Done with `GiveUp`, `incomplete` and `missing`. The finished sections stay in the run's shared data.
- A declined brief: `abandoned`. Done; `status` says at which step.

## Contested findings

- `GAP` and `SET FAILS` on `Sections`: the checker tried `outline=["x"]`. `Outline`'s rule lets only objects with a number, a heading and points through. The cases with a real outline pass.
- `FLOW UNSET` and `READ BEFORE WRITE` on section.md, introduction.md and conclusion.md: `drafted` and `framed` fire only when the files exist and are not empty. The checker sees only `"required": false`.
- `UNCHANGED OUTPUT` on `Review`'s `notes`: `Write` sets it to null so that a silent reviewer fails instead of repeating its last answer. Any list is a change from null.
- `AGENT EVENT` on `acceptedAsIs`: the prompt tells the reviewer never to return it, and a reviewer that does is sent back.
- `AMBIGUOUS smoke`: the other two paths take the same route to `approved`.

## Path taken over

`gen-incomplete-1` was meant to have a section fail when it is redone. Its stand-in rows cannot tell the first child from the second, so the section succeeded. I kept its route through `changesAsked` and let it end `approved`. A full `check.sh` run writes the failing version again. `incomplete` is reached by three other paths.

## Outside resources, departures

None.

## Sequence diagram

In `logs/check/sequence.md`.
