# RESULT: writing a technical report

A library of two processes, tables only: `Report` (brief, outline, approval, sections, assembly, final approval) and `Section` (write, review, publish), spawned once per section. It ends `approved` or `abandoned`, as the source says, or on an engine end when an agent fails.

## State of the work

| check | result |
| --- | --- |
| `check.sh --static` | `static: ok`, 0 warnings (`logs/check/static.txt`): 14 of 14 states reached, 8 ends witnessed, 1816 cases, 19 of them by hand in `processes/cases.json` |
| `check.sh --mapping` | `MAPPING.md: ok` |
| generated paths, tried once in a scratch copy | 9 generated, 9 pass, none "not generated" (`logs/check/generated-paths-trial.txt`); the shell generates the kept ones |
| two trial paths in `.scratch/paths/` | both PASS: `redo-one-with-notes`, `outline-comments-twice` (`logs/check/trial-*.txt`, whose `MAPPING.md` lines only say the copy had none) |
| the real agent (step 5b) | not run |

Runs: `validate` by hand 1; `check.sh` 8 (3 static in the work folder, 1 static in a copy, 2 trial paths, 2 mapping).

## Decisions on the source's open points

| point | decision |
| --- | --- |
| "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes" | A section has up to three reviews: the first two may send it back, and the third, after the second round of fixes, says what remains. Without the third review nobody would know which notes the last fix settled. |
| does a redone section get fresh rounds? | Yes: "go through step 3 again" is a new `Section` child, with its own two rounds. Its new notes replace the old ones. |
| the brief is a form, not start parameters | The source makes it step 1, an act of the requester. The root has no parameters. |
| declining the brief | Ends `abandoned`, the source's only non-success end (the source names the cancel at the outline and the final approval only). |
| how the requester cancels | By declining the form; each form says so. All three declines have one cause, the requester, so there is no `status` variable. |
| fewer than one question, or more than eight | The brief is asked again. |
| sent back without comments; changes without a named section or without saying what | The form is asked again: the source says "with comments" and "to named sections". |
| naming sections | By id or by heading, separated by commas; a heading that itself holds a comma has to be named by its id, which the form lists. A name not in the outline is asked again. |
| one text of changes for several sections | Each named section's writer gets the whole text, and is told to make the changes that concern that section. |
| introduction and conclusion after a change | Written again, since "the report is assembled again" from other text. |
| a change the requester asked for that departs from a bullet point | The reviewer is told it is not a fault; else the reviewer would undo the requester's decision. |
| the text of a section sent back | The writer starts from it (`previous`). |
| cancelling while the agents work | Not offered: the source places the cancel at two points only. |

## Assumed participants

`Publish` is the writer's; `Join` and `Assemble` are the assistant's. All three are done by the engine, no agent is called.

## Departures from the source or the skill

None that changes a route. Two rules stay in the prompts, because no table can judge them: whether a section covers its bullet points and suits its audience (the reviewer's judgement), and the absence of level 1 or 2 headings inside a section (a check on `#` lines would also refuse shell comments in code samples).

## Outside resources

None: no fakes. `fixtures/smoke-params.json` holds the start parameters of an ordinary run (none) and its end, `approved`.

## Not tested by a run

- The engine's failure routes: `failed` (`Outline`, `Frame`, `Write`, `Review`), `childFailed` and `checkFailed` (`Sections`). Nothing an honest agent reads makes them happen; the static check shows every route exists.
- The checks that send an agent back (`revise`) and their bound (three failed checks): proved by the cases only.
- The judgement of real agents: the stand-ins accept or refuse by the section's heading.

## Questions

None asked: no open point changes a route in a way ordinary practice does not settle.

## Next step

Run a real agent on a path `real-redo-one`: the brief of `redo-one-with-notes` (three questions on a page cache), approve the outline, ask for changes to one named section, approve. It takes every agent state, and the redone section spawns a second child. The section ids are the agent's own, so the path must name the section by an id read from the outline form.

## Sequence

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor role_requester as requester
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>role_requester: Brief: asks brief
  role_requester-->>Report: answers brief
  Report->>Report_agent: Outline (audience, comments, questions, sections, subject, title)
  Report_agent-->>Report: Outline_rounds, sections, title
  Report->>role_requester: ApproveOutline: asks outline
  role_requester-->>Report: answers outline
  Shared-->>Report: Sections reads sections/*.md
  loop each item of vars.sections
    Report->>+Section: Sections spawns Section (subject, audience, title, id, heading, question, points, changes, previous)
      Section->>Section_agent: Write (section.md, audience, changes, draft, heading, notes, points, previous, question, subject, title)
      Section_agent-->>Section: section.md, Write_rounds, draft
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, heading, points, question)
      Section_agent-->>Section: Review_rounds, fixRounds, notes
      Section->>Shared: Publish writes notes/*.md
      Section->>Shared: Publish writes sections/*.md
      Note over Section: again: Review —acceptedAsIs→ Publish
      Note over Section: again: Review —fixRequested→ Write
    Section-->>-Report: checkFailed | failed | published (Sections joins)
  end
  Note over Report: Assembly
  Shared-->>Report: Join reads sections/*.md
  Report->>Report_agent: Frame (body.md, audience, subject, title)
  Report_agent-->>Report: Frame_rounds, conclusion, introduction
  Shared-->>Report: Assemble reads notes/*.md
  Report->>role_requester: ApproveReport: asks approval
  role_requester-->>Report: answers approval
  Note over Report: again: ApproveOutline —outlineSentBack→ Outline
  Note over Report: again: ApproveReport —changesRequested→ Sections
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (2 processes, 14/14 states reached, 8 ends witnessed; 11 table leaves, 1816 cases; 32 reads checked)
  time: validate 43 ms, reach 5 ms, triggers 126 ms, dataflow 9 ms; total 218 ms (engine load 35 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 2 of 2
PASS       outline-comments-twice (approved)
PASS       redo-one-with-notes (approved)

## generated paths (check.sh --static --paths)
time: validate 52 ms, reach 4 ms, triggers 271 ms, dataflow 7 ms, paths 11819 ms; total 12189 ms (engine load 36 ms)
paths: 9 generated for Report (9 pass, 0 fail), 0 not generated; ends 2/2, decision branches 9/9; rows merged into 2 standins.json
  PASS paths/gen-abandoned-1.json  end abandoned (abandoned, 8 steps, 3 answers)
  PASS paths/gen-approved-1.json  end approved (approved, 8 steps, 3 answers)
  PASS paths/gen-approved-2.json  loop ApproveReport:changesRequested Sections:sectionsAccepted Join:joined Frame:framed Assemble:assembled (approved, 13 steps, 4 answers)
  PASS paths/gen-approved-3.json  loop ApproveOutline:outlineSentBack Outline:proposed (approved, 10 steps, 4 answers)
  PASS paths/gen-approved-4.json  loop Brief:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-5.json  loop ApproveOutline:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-approved-6.json  loop ApproveReport:reask (approved, 9 steps, 4 answers)
  PASS paths/gen-abandoned-2.json  branch Brief:abandoned (abandoned, 1 steps, 1 answers)
  PASS paths/gen-abandoned-3.json  branch ApproveOutline:abandoned (abandoned, 3 steps, 2 answers)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
