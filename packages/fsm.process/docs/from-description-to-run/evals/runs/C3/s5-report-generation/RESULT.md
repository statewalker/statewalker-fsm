# RESULT: Writing a technical report

The source became two processes, `Report` and `Section`, whose events are all CEL tables in the charts. The Reviewer accepted the library with four minor findings, all left open below. The Designer ran the check script twice: the first run gave one advisory finding (`WriteSections` had no rule for a failed child), fixed by adding the `childFailed` rule; the second was clean (0 hard, 0 advisory, 8 of 8 smoke paths passed). `validate` was run only inside those checks.

## Processes

- **`Report`**: the requester's run, from the brief to the final approval. It takes no start parameter. States, one per step of the source:
  - `Brief`: a form for the subject, the audience and one to eight questions;
  - `Outline` (composite): `ProposeOutline` (agent) and `ApproveOutline` (form), a loop until the requester approves or cancels;
  - `WriteSections`: spawns one `Section` per section, all at the same time, and waits for all; after a request for changes, only the named sections;
  - `Assemble` (composite): `JoinSections` (write), `Introduce` (agent: introduction and conclusion), `ComposeReport` (write: `report.md`);
  - `ApproveReport`: a form to approve, ask for changes to named sections, or cancel.
  - Ends: `approved`, `abandoned`, and the engine's `failed` and `childFailed`.
- **`Section`**: writes one section and has it reviewed. It is spawned by `Report/WriteSections` and spawns nothing. States: `WriteSection` (agent, the writer), `ReviewSection` (agent, the reviewer), `KeepSection` (write: `sections/<id>.md` and `notes/<id>.md` in the run's shared data). Ends: `accepted`, and the engine's `failed`.

All agent states run at tier `normal`, effort `medium`, set on each root.

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | Declining the brief ends the run `abandoned`. | `Report/Brief`, rule `abandoned` |
| q2 | On a requested change the writer revises the current text on the requester's comments; the reviewer also checks those comments, with up to two new rounds of fixes; new remaining notes replace the old ones. | `WriteSections` passes `currentText` and `request` to a new `Section` run, so `fixRounds` starts at 0; the prompts `WriteSection.md` and `ReviewSection.md` (check 3); `KeepSection` overwrites `notes/<id>.md`, also with nothing |
| q3 | When a section's writer or reviewer breaks down, the run ends as failed, distinct from `abandoned`; no report with a section missing. | `Section` ends `failed`; `WriteSections`, rule and route `childFailed`, before `Assemble` |
| q4 | Only the outline's sections can be named for changes; the introduction and the conclusion are written anew at each assembly; the title stays as approved. | `ApproveReport`, rule `changesAsked` (other names are asked again); `ComposeReport` takes the title from `outline`; `Introduce` runs at each assembly and its prompt asks for new texts. The check does not enforce that they are new: see Findings left |

## Ambiguities and decisions

| source | reading taken |
| --- | --- |
| "the reviewer either accepts it or lists what to fix, and the writer revises" against "After two rounds of fixes the section is accepted as it is" | The second is more specific and wins once two rounds are made. The second revision is still reviewed; what that review lists are the remaining notes. At most three texts and three reviews per pass. |
| "one section per question" against "sends it back with comments; the assistant revises it" | A comment may change the title, headings, bullets and order, never the one section per question. |
| "up to eight questions" gives no minimum | At least one; none or more than eight is asked again. |
| "sends it back with comments" | Comments are required; a send-back without them is asked again. |
| "changes to named sections" | At least one section, named by its number, each with what to change; otherwise asked again. |
| "only those sections go through step 3 again" | The other sections keep their text and their notes in the next assembly. |
| "Remaining reviewer notes are listed in an appendix" | No appendix when no note remains. |
| "cancels at the outline or at the final approval" | The choice `cancel` and declining the form both mean it. |
| malformed agent output, which the source does not mention (engine) | Sent back to the same agent, `failed` when the third try still breaks its form; not counted as a round of fixes. |

## Outside resources

None: the source names no outside system, so there is no `fixtures/` folder and no fake.

## Departures

- **Changes are typed as text.** A form has no list fields, so the requester writes one change per line, `<section number>: <what to change>`. A change cannot span several lines.
- No route differs from the source because of what a table can express, and there is no trigger or handler code.

## Findings left

From the last review, all minor, not fixed because the library was accepted as it is:

1. **An old introduction or conclusion can pass.** On a later assembly the previous texts already satisfy `framed`, so an agent that claims `framed` without writing leaves them in the report. Answer q4 then rests on the prompt alone. Fix: clear the two files before `Introduce`, or compare with the previous texts.
2. **A later `# ` line passes.** `written` and `framed` refuse text starting with `#` and any `## ` line, but not a `# ` line further down, though their message forbids it. This was deliberate: in a technical report such a line can be a comment in a code block. A real level 1 heading there would go unnoticed.
3. **A request that contradicts a bullet.** The Section prompts do not say that the requester's `request` wins over a bullet it contradicts ("drop the hosting cost"), so the review may spend both rounds and leave that note in the appendix. Fix: say so in both prompts.
4. **The failure ends are never played**: see Untested.

From the check, notes it counts neither as hard nor as advisory: seven `NEEDED` lines, data no path checks where it is used (`comments`, `changes`, `id`, `currentText`, `fixRounds`, `notes`, `section.md`). Left because this process allows no hand-written path files, and the generated ones pin routes and visits, not values. The static data flow check passes. The Designer also read the reports of `smoke-Report-approved` and `smoke-Report-approved-2`: the order, the appendix and the replaced sections and notes were right.

## Untested

- **Real agents.** Every run used the scripted stand-ins; there was no run with a real agent (the skill's step 5b). The quality of outlines, sections, reviews, introductions and conclusions is unmeasured, and so is whether a real reviewer keeps to the three checks.
- **The ends `failed` and `childFailed`, and the `revise` loops.** Routes and rule cases prove them; no smoke path runs them. The stand-in row that makes a writer fail (a request containing "attached") is never played.
- **Values passed between states**: the seven crossings above are not asserted by any path.
- **Eight sections at once.** The runs had three sections; eight questions are covered only by a rule case of `Brief`.
- No stand-in row is keyed on `"path"`, and no smoke route was contested.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Report 21 pairs, 10 covering routes; Section 9 pairs, 4 covering routes)
cases: ok (11 table leaves, 4172 cases, 17 from cases.json)
paths-needed: 13 crossings, 7 no path checks
dataflow: ok (32 required reads checked on every route)
covering routes of Report (10; 8 smoke paths):
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:outlineApproved → WriteSections:sectionsAccepted → Assemble/JoinSections:sectionsJoined → Assemble/Introduce:revise → Assemble/Introduce:framed → Assemble/ComposeReport:assembled → ApproveReport:approved
  Brief:reask → Brief:abandoned
  Brief:briefGiven → Outline/ProposeOutline:revise → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:abandoned
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:outlineApproved → WriteSections:sectionsAccepted → Assemble/JoinSections:sectionsJoined → Assemble/Introduce:framed → Assemble/ComposeReport:assembled → ApproveReport:changesAsked → WriteSections:childFailed
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:sentBack → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:abandoned
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:reask → Outline/ApproveOutline:abandoned
  Brief:briefGiven → Outline/ProposeOutline:revise → Outline/ProposeOutline:revise → Outline/ProposeOutline:failed
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:outlineApproved → WriteSections:sectionsAccepted → Assemble/JoinSections:sectionsJoined → Assemble/Introduce:revise → Assemble/Introduce:revise → Assemble/Introduce:failed
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:outlineApproved → WriteSections:sectionsAccepted → Assemble/JoinSections:sectionsJoined → Assemble/Introduce:framed → Assemble/ComposeReport:assembled → ApproveReport:abandoned
  Brief:briefGiven → Outline/ProposeOutline:outlineProposed → Outline/ApproveOutline:outlineApproved → WriteSections:sectionsAccepted → Assemble/JoinSections:sectionsJoined → Assemble/Introduce:framed → Assemble/ComposeReport:assembled → ApproveReport:reask → ApproveReport:approved
rule cases (one per leaf and event):
  Report/Brief:briefGiven ← brief answered {"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":"Why does the current database no longer fit?\nWhat does the move cost?\nHow does
  Report/Brief:abandoned ← brief declined
  Report/Brief:reask ← brief answered {"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":"Question 1?\nQuestion 2?\nQuestion 3?\nQuestion 4?\nQuestion 5?\nQuestion 6?\nQu
  Report/ProposeOutline:revise ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers"},"event":"outlineProposed","outline":{},"comments":"yearly"}
  Report/ProposeOutline:outlineProposed ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":[]},"event":"outlineProposed","outline":{"title":"x","sections":[]},"comments":"yearly"
  Report/ApproveOutline:outlineApproved ← outline answered {"decision":"approve"}
  Report/ApproveOutline:abandoned ← outline answered {"decision":"cancel"}
  Report/ApproveOutline:reask ← outline answered {"decision":"sendBack","comments":" "}
  Report/ApproveOutline:sentBack ← outline answered {"decision":"sendBack","comments":"Section 2 should also give the yearly saving."}
  Report/WriteSections:sectionsAccepted ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/WriteSections:childFailed ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/JoinSections:sectionsJoined ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/Introduce:revise ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/Introduce:framed ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/ComposeReport:assembled ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Report/ApproveReport:approved ← report answered {"decision":"approve"}
  Report/ApproveReport:abandoned ← report answered {"decision":"cancel"}
  Report/ApproveReport:reask ← report answered {"decision":"askChanges","changes":"2: one table\n9: shorter"}
  Report/ApproveReport:changesAsked ← report answered {"decision":"askChanges","changes":"2: compare the cost with staying: one table\n3: name who decides to switch back"}
  Section/WriteSection:revise ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/WriteSection:written ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/ReviewSection:revise ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/ReviewSection:accepted ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/ReviewSection:fixesAsked ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/ReviewSection:roundsSpent ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
  Section/KeepSection:accepted ← {"brief":{"subject":"Moving the billing service to a new database","audience":"engineering managers","questions":["Why does the current database no longer fit?","What does the move cost?","How does bi
smoke: 8 path(s) generated: smoke-Report-abandoned, smoke-Report-abandoned-2, smoke-Report-abandoned-3, smoke-Report-abandoned-4, smoke-Report-approved, smoke-Report-approved-2, smoke-Report-abandoned-5, smoke-Report-approved-3
  NEEDED      Report: var comments (ApproveOutline → ProposeOutline): no path checks it where it is used
  NEEDED      Report: var changes (ApproveReport → WriteSections): no path checks it where it is used
  NEEDED      Report: parameter id of Section (WriteSections → Section/KeepSection): no path checks it where it is used
  NEEDED      Report: parameter currentText of Section (WriteSections → Section/WriteSection): no path checks it where it is used
  NEEDED      Section: var fixRounds (WriteSection → ReviewSection): no path checks it where it is used
  NEEDED      Section: var notes (ReviewSection → WriteSection, KeepSection): no path checks it where it is used
  NEEDED      Section: file section.md (WriteSection → ReviewSection, KeepSection): no path checks it where it is used
PASS       smoke-Report-abandoned-2 (abandoned)
PASS       smoke-Report-abandoned-3 (abandoned)
PASS       smoke-Report-abandoned-4 (abandoned)
PASS       smoke-Report-abandoned-5 (abandoned)
PASS       smoke-Report-abandoned (abandoned)
PASS       smoke-Report-approved-2 (approved)
PASS       smoke-Report-approved-3 (approved)
PASS       smoke-Report-approved (approved)
smoke kept: 8 path(s); unreproduced: 0 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% Report
sequenceDiagram
  participant Report as Report
  actor Person
  participant Report_agent as Report agent
  participant Shared as Run's shared data
  participant Section as Section
  participant Section_agent as Section agent
  Report->>Person: Brief: asks brief
  Person-->>Report: answers brief
  Note over Report: Outline
  Report->>Report_agent: ProposeOutline (brief, comments, outline)
  Report_agent-->>Report: ProposeOutline_rounds, outline
  Report->>Person: ApproveOutline: asks outline
  Person-->>Report: answers outline
  Note over Report: again: ApproveOutline —sentBack→ ProposeOutline
  Shared-->>Report: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    Report->>+Section: WriteSections spawns Section (id, heading, question, bullets, subject, audience, currentText, request)
      Section->>Section_agent: WriteSection (section.md, audience, bullets, currentText, fixRounds, heading, notes, question, request, subject, writtenText)
      Section_agent-->>Section: section.md, WriteSection_rounds, fixRounds, writtenText
      Section->>Section_agent: ReviewSection (section.md, audience, bullets, fixRounds, heading, question, request, subject)
      Section_agent-->>Section: ReviewSection_rounds, notes, verdict
      Section->>Shared: KeepSection writes sections/*.md
      Section->>Shared: KeepSection writes notes/*.md
      Note over Section: again: ReviewSection —fixesAsked→ WriteSection
      Note over Section: again: ReviewSection —roundsSpent→ KeepSection
    Section-->>-Report: failed | accepted (WriteSections joins)
  end
  Note over Report: Assemble
  Shared-->>Report: JoinSections reads sections/*.md
  Report->>Report_agent: Introduce (conclusion.md, introduction.md, sections.md, brief, outline)
  Report_agent-->>Report: conclusion.md, introduction.md, Introduce_rounds
  Shared-->>Report: ComposeReport reads notes/*.md
  Report->>Person: ApproveReport: asks report
  Person-->>Report: answers report
  Note over Report: again: ApproveReport —changesAsked→ WriteSections
```

## Review

Verdict: `accepted`.

- **design** processes/Report/process.fsm.json, Assemble/Introduce, `framed`: on a later assembly, introduction.md and conclusion.md from the previous one already satisfy the rule, so an agent that returns `framed` without writing leaves the old texts, although owner answer q4 wants both written anew. The prompt asks for it; the check does not enforce it. Fix: Clear the two files, or keep the previous texts in variables and require new ones, before accepting `framed`; an unchanged text may be legitimate when the sections barely changed. (minor)
- **design** `Section/WriteSection` `written` and `Assemble/Introduce` `framed` reject a leading `#` and `## ` lines only; a level 1 heading (`# `) later in the text passes, although the rule's message forbids it. Fix: Also reject lines starting with `# `. (minor)
- **design** processes/Section/prompts/ReviewSection.md checks the bullets and also the requester's `request`, and does not say which wins when a change contradicts a bullet (for example, "drop the hosting cost"). The section can then spend both fix rounds and end with that note in the appendix. Fix: Say in both Section prompts that the requester's `request` overrides a bullet it contradicts. (minor)
- **design** No smoke path plays the `childFailed` or `failed` ends; they are shown by routes and rule cases only, and the stand-in row in processes/Section/scripted/standins.json for a request containing "attached" is never used. The Designer's reason (no hand-written path files) is fair. Fix: None needed for acceptance; mention it in the report. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
