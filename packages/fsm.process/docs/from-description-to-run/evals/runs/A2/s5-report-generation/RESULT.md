# RESULT: Writing a technical report

Two processes: `Report` (root, 8 states, 2 of them agents) and `ReportSection` (one child per section, 3 states, 2 agents). Both validate strictly and build. Ten scripted paths pass; the real-agent path ended `approved`, as expected.

## Ends and loops

| end or loop | how it is shown |
| --- | --- |
| `approved` | `smoke` (generated, one section), `loops` (three sections), `real-changes` (real agents) |
| `abandoned`, at the outline | `abandoned-outline`, `gen-abandoned-2` |
| `abandoned`, at the final approval | `abandoned-final` |
| `abandoned`, at the brief (assumed) | `gen-abandoned-1` |
| `incomplete` (assumed): a section ended without its text | `incomplete`, `gen-incomplete-1`, `gen-incomplete-2` |
| `childFailed` | `child-failed` |
| `checkFailed` | generated and passed in check 1 (`logs/04-check.txt`); the later checks generated other paths instead. In `proof.md` |
| `failed` | `proof.md` only: the engine sends it when an agent call fails, and the chart routes it out from both agent states |
| outline sent back | `loops`, `gen-incomplete-1`, `real-changes` |
| fix rounds: fixed after one | `loops` (section 2), `real-changes` (section 3) |
| fix rounds: accepted as it is after two, notes in the appendix | `loops` (section 3: three drafts, its note in report.md) and the case "after two rounds of fixes"; not seen with real agents |
| changes to named sections | `loops`, `real-changes`: four children in all, so only the named section was written again |
| form asked again (nine questions; an unknown section) | `loops`, and cases |

Not run by any path in the last full check: the malformed-output send-backs of `Outline`, `Introduce` and `Review` (`Outline`'s ran in check 1). Cases cover those of `Outline` and `Review`.

## The last full check (`logs/check/summary.txt`)

```
routes: ok (Report 24 pairs, 11 covering routes; ReportSection 11 pairs, 6 covering routes)
RULE  GAP         Report/Sections (contested below)
RULE  SET FAILS   Report/Sections: incomplete (contested below)
dataflow: ok
proof: Report 3/6 ends; ReportSection 3/3 ends (contested below)
PASS  abandoned-final, abandoned-outline, child-failed, gen-abandoned-1, gen-abandoned-2, gen-incomplete-1, gen-incomplete-2, incomplete, loops, smoke
AMBIGUOUS  smoke: its checks also pass on loops
```

`validate` runs: 2 (the first is step 2's). `check.sh` runs: 6 (two `--mapping`, two full, one dry run, one real). Sequence diagram: `logs/check/sequence.md`.

## The real run (`logs/check/summary-claude-real-changes.txt`)

`PASS real-changes (approved)`, about 85 seconds, 14 agent calls. The path has three questions, the outline sent back once, and changes asked on section 2.

- The revised outline carries the retention the requester asked for, and the section written from it has a retention table.
- Section 3 went through one fix round. The reviewer's reason: the draft's data-loss measurement "overstates the loss whenever no new order or upload arrived for a while". That is an accuracy point, wider than the two things the prompt asks it to check. The other sections were accepted at once.
- After "Say that Mara, the on-call developer, checks the backup log every morning", only section 2 was written again; the introduction and conclusion were brought in line.
- report.md holds the title, introduction, sections 1 to 3 in order and conclusion. It has no appendix, since no note remained.
- Seen in this run: the outline comment also asked for sections of about 200 words, and they came out much longer. `comment` reaches only `Outline`; a writer sees the outline, not the comment. The source gives the comments to the outline only, so the chart is unchanged.

## Assumptions

| the source says | chosen | why |
| --- | --- | --- |
| "gives the subject, the audience, and up to eight questions" | a form, asked again on no question or more than eight | it is a numbered step of the requester; "up to eight" is a limit to enforce |
| cancels "at the outline or at the final approval" | declining the brief also ends `abandoned` | every form can be declined, and this is the only non-success end |
| "one section per question" | the assistant may order the sections; each question is copied word for word into its section | only the pairing is required, and the table can check it |
| "sends it back with comments" | a send-back without a comment is accepted, and the assistant is told there was none | nothing says to refuse it |
| "asks for changes to named sections" | sections named by number or heading, one per line; saying what to change is required, one text for all named sections | the writer cannot act without it |
| "After two rounds of fixes" | two fixes, so at most three drafts and three reviews; the third refusal is `acceptedAsIs` | the plain reading |
| "go through step 3 again" | the fix rounds start from zero; the writer starts from the text the requester read | it is step 3 again |
| "assembled again" | the introduction and conclusion are revised too | they describe the sections that changed |
| "the reviewer's remaining notes kept beside it" | the last review's notes, in `notes/<id>.json` beside `sections/<id>.md` | notes already fixed do not remain |
| nothing on a section that cannot be written | an end `incomplete`, `missing` naming the sections | `abandoned` is the requester's act |
| nothing on malformed agent output | three tries, then `checkFailed` | an agent loop must be bounded |

Limits taken from the source are parameters: `maxQuestions` (8), `maxFixRounds` (2).

Owner questions: none asked. No open point led to different routes without a hint in the source.
Outside resources and fakes: none. Departures: none.

## Contested

- **`GAP` and `SET FAILS` on `Report/Sections`**: the failing cases give `sections` as a list of strings (`["x"]`). `Outline`'s schema and rule allow only objects with a number, a heading and points. With real sections, the case "a section without its text" and the path `incomplete` send the event and set `missing`.
- **"no route to it walks with the data" for `approved`, `incomplete`, `childFailed`**: a limit of the walker at `Outline:outlined`, whose rule compares the agent's list with the questions of the brief. Paths reach all three ends.
- **`UNCHANGED OUTPUT` on `verdict`** (only in `logs/check/shared-static.txt`): `Draft` sets it to null, so any verdict is a change; every path through `Review` passes.
- **`AMBIGUOUS smoke`**: the smoke path is generated and has no visit counts. `loops` has them.

## Paths written by hand

`loops`, `abandoned-outline`, `abandoned-final`, `incomplete`, `child-failed` and `real-changes`: the generator could not build the final-approval loop or a second `approved` path (LOG.md, Friction). In `ReportSection`'s stand-ins, one row each serves only `incomplete` and `child-failed`, gated by `path`.
