# RESULT

The source "Writing a technical report" is a library of two processes: `TechnicalReport` (the root: `Brief`, `Outline`, `ApproveOutline`, `WriteSections`, `Assemble` with `JoinSections`, `Introduce` and `Compose`, `FinalApproval`) and `Section`, its child, one per section (`Write`, `Review`, `Publish`). It ends `approved` or `abandoned`, as the source says, and on `checkFailed`, `failed` or `childFailed` when an agent's work cannot be used. Every leaf is an events table; there is no trigger or handler code.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: Section, TechnicalReport`, no warnings |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --routes` | `routes: ok` (Section 11 pairs, 6 covering routes; TechnicalReport 24 pairs, 11 covering routes) |
| `check.sh --cases` | `cases: ok` (11 table leaves, 2004 cases, 50 of them from `processes/cases.json`) |
| `check.sh --paths-needed` | 17 crossings, all `NEEDED`: the work folder holds no paths, by design |

Validate was run 5 times by hand (the first had errors), the layers 5 times (the first two had findings).

Two trial runs with the stand-ins were played in a scratch copy, since removed: they are not part of the work folder and no kept file proves them. Both ended `approved`. The longer one had blank answers asked again, the outline sent back, a section accepted after one round of fixes, one accepted as it is after two (its note in the appendix), and section 2 changed at the final approval, which spawned one new child. The `failed`, `childFailed`, `checkFailed` and `abandoned` routes are proved by the layers alone; no real agent has run.

### Known failure: the shell's smoke path

The path `smoke.mjs` generates for this library fails its route check, tried in the scratch copy. The run itself ends `approved`, as expected. The generated route is at fault, in two ways:

- it writes a state inside a composite as `Assemble/JoinSections`, and `trace.mjs` knows states by their name alone (`no state of that name in the library`);
- with those names corrected by hand it still fails, because it requires `Introduce:revise`, a send-back an ordinary run does not take (`not found after JoinSections`).

`Assemble` stays a composite, since its states share three cells nothing else uses; the generator is outside this folder and was not changed.

## Questions

None was asked: the points below change no route the source gives.

## Decisions

| point the source leaves open | decision |
| --- | --- |
| "After two rounds of fixes the section is accepted as it is" | The reviewer reads the section a third time, after the second round; what it still lists is the "remaining notes". So a section is reviewed three times at most. |
| Whether a section sent through step 3 again starts its rounds afresh | Yes: a new writer and reviewer, two rounds again, starting from the accepted text and the requester's changes. Its new remaining notes replace the old ones. |
| The requester's change contradicts a bullet point | The change wins, for the writer and the reviewer. |
| The requester declines the brief | `abandoned`: the source names cancelling only at the outline and the final approval, and has no other end that fits. |
| How the requester cancels | The choice `cancel`, or declining the form: both end `abandoned`. |
| How sections are named at the final approval | By number, as the report's headings show them; one text says what to change in all of them. |
| Changes to the title, the introduction or the conclusion | Cannot be asked for: the source lets the requester name sections only. The introduction and conclusion are written again at each assembly. |
| The order of the sections | The assistant's choice, which the requester approves with the outline; not necessarily the order of the questions. |
| No remaining note | The report has no appendix. |
| An agent's output that cannot be used | Sent back twice with what is wrong; the third failure ends the report on `checkFailed`. A section whose agent fails ends it on `childFailed`. The source says nothing of either, so no partial report is made. |
| Eight questions, two rounds | Start parameters `maxQuestions` and `maxFixRounds`, with the source's values as defaults. |

Assumed for the agents: they get no source documents, so the writer is told to say where it is unsure and to invent no figure, quotation or reference.

## Departures of the tables

None changes a route. Three facts of the source are asked by a prompt and judged by no rule:

- whether a section says its points and suits its audience: the reviewer's verdict;
- whether the revised outline follows the comments: the requester sees it;
- whether each fix was made: the rule only checks that the text changed, then the reviewer reads it again.

## Outside resources

None, so no fakes. `fixtures/smoke-params.json` holds the start parameters of an ordinary run ending `approved`.

## Next step

Step 5b, one path with the real agent, is not done. It would be `real-changes`: a brief with two questions, the outline sent back once with a comment the brief does not suggest, then approved, a change asked to section 2 at the final approval, then approval. It passes through all four agent states and spawns three children. Check that the comment shows in the second outline, that section 1's text is the same in both reports, and that the change is in section 2.

## Sequence

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  TechnicalReport->>TechnicalReport_agent: Outline (audience, comments, questions, sections, subject, title)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, sections, title
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.sections
    TechnicalReport->>+Section: WriteSections spawns Section (id, heading, question, points, subject, audience, changes, previous, maxFixRounds)
      Section->>Section_agent: Write (section.md, audience, changes, heading, notes, points, previous, question, reviewed, subject)
      Section_agent-->>Section: section.md, Write_rounds, reviewed
      Section->>Section_agent: Review (section.md, audience, changes, fixRounds, heading, notes, points, question, subject)
      Section_agent-->>Section: Review_rounds, findings, fixRounds, notes
      Section->>Shared: Publish writes sections/*.md
      Section->>Shared: Publish writes notes/*.md
      Note over Section: again: Review —fixesAsked→ Write
      Note over Section: again: Review —acceptedAsIs→ Publish
    Section-->>-TechnicalReport: checkFailed | failed | published (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: Introduce (body.md, audience, subject, title)
  TechnicalReport_agent-->>TechnicalReport: Introduce_rounds, conclusion, introduction
  Shared-->>TechnicalReport: Compose reads notes/*.md
  TechnicalReport->>Person: FinalApproval: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveOutline —outlineSentBack→ Outline
  Note over TechnicalReport: again: FinalApproval —changesAsked→ WriteSections
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: Section, TechnicalReport

## layers (check.sh --routes --cases --paths-needed)
routes: ok (Section 11 pairs, 6 covering routes; TechnicalReport 24 pairs, 11 covering routes; 4 ms)
cases: ok (11 table leaves, 2004 cases, 50 from cases.json; 131 ms)
  paths-needed: 17 crossings, 0 covered, 17 no path checks; keep 0 of 0 paths: 
  NEEDED      Section: var notes (Review → Write, Publish): no path checks it where it is used
  NEEDED      Section: file section.md (Write → Review, Publish): no path checks it where it is used
  NEEDED      TechnicalReport: var subject (Brief → Outline, WriteSections, Introduce): no path checks it where it is used
  NEEDED      TechnicalReport: var audience (Brief → Outline, WriteSections, Introduce): no path checks it where it is used
  NEEDED      TechnicalReport: var questions (Brief → Outline): no path checks it where it is used
  NEEDED      TechnicalReport: var comments (Brief, ApproveOutline → Outline): no path checks it where it is used
  NEEDED      TechnicalReport: var title (Outline → ApproveOutline, WriteSections, Introduce, Compose): no path checks it where it is used
  NEEDED      TechnicalReport: var sections (Outline → ApproveOutline, WriteSections, JoinSections, Compose, FinalApproval): no path checks it where it is used
  NEEDED      TechnicalReport: var redo (ApproveOutline, FinalApproval → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: var changes (ApproveOutline, FinalApproval → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: var introduction (Introduce → Compose): no path checks it where it is used
  NEEDED      TechnicalReport: var conclusion (Introduce → Compose): no path checks it where it is used
  NEEDED      TechnicalReport: file body.md (JoinSections → Introduce, Compose): no path checks it where it is used
  NEEDED      TechnicalReport: file report.md (Compose → FinalApproval): no path checks it where it is used
  NEEDED      TechnicalReport: parameter id of Section (WriteSections → Section/Publish): no path checks it where it is used
  NEEDED      TechnicalReport: parameter previous of Section (WriteSections → Section/Write): no path checks it where it is used
  NEEDED      TechnicalReport: parameter maxFixRounds of Section (WriteSections → Section/Review): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (48 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: TechnicalReport, 9 steps to approved, 3 answers (fixtures/smoke-params.json)
  TechnicalReport/WriteSections spawns Section per item of vars.sections: answered for 2 items
  TechnicalReport/WriteSections spawns Section per item of vars.sections: answered for 2 items
FAIL       smoke (Assemble/JoinSections: no state of that name in the library;Assemble/Introduce: no state of that name in the library;Assemble/Introduce: no state of that name in the library)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
