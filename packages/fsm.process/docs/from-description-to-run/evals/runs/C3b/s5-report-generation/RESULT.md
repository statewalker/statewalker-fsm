# RESULT: Writing a technical report

The source's five steps are two processes, with every state's events in a CEL table and no trigger or handler code. The Designer ran the check three times: the first left five advisory findings and the second two, all fixed; the third had none. The Reviewer accepted the library with two minor findings, both still open (see `Findings left`). No real agent has run it.

## Processes

### `TechnicalReport` (the top process; spawns `ReportSection`)

Takes a requester's brief to an approved report. It has no start parameters: the brief is its first form. It ends `approved`, `abandoned` (the requester cancelled) or `failed` (an agent's work failed).

| state | does |
| --- | --- |
| `Brief` | the requester gives the subject, the audience and the questions; asked again until usable |
| `AgreeOutline` / `Outline` | the assistant proposes the outline, or revises it on the comments |
| `AgreeOutline` / `ApproveOutline` | the requester approves, sends back with comments, or cancels |
| `WriteSections` | starts one `ReportSection` per section, all at once, and waits for all; after changes, only the named sections |
| `SectionLost` | ends the run `failed` when the work on a section failed |
| `Assemble` / `JoinSections` | joins the sections in outline order (`body.md`) |
| `Assemble` / `WriteIntroAndConclusion` | the assistant writes the introduction and the conclusion |
| `Assemble` / `JoinReport` | writes `report.md`: title, introduction, sections, conclusion, appendix of remaining notes |
| `ApproveReport` | the requester approves, asks for changes to named sections, or cancels |

### `ReportSection` (one run per section; spawns nothing)

Writes one section and has it reviewed. It ends `accepted`, `acceptedWithNotes` or `failed`.

| state | does |
| --- | --- |
| `DraftSection` | the writer drafts the section, or rewrites its current text to the requester's change |
| `ReviewAndFix` / `ReviewSection` | the reviewer accepts the section or lists what to fix |
| `ReviewAndFix` / `CheckRounds` | compares the rounds of fixes done with the two allowed |
| `ReviewAndFix` / `ReviseSection` | the writer revises on the list |
| `KeepSection` | keeps the text in shared `sections/<id>.md` and the remaining notes in `notes/<id>.md` |

## Owner answers

| id | answer | honoured by |
| --- | --- | --- |
| q1 | Declining the brief ends the run `abandoned`. | `Brief`, rule `abandoned` |
| q2 | The section is reviewed once more after the second fix: at most three reviews and two revisions. If that review accepts, no notes remain; otherwise only its notes are kept. | `ReviseSection` `revised` always goes to `ReviewSection`; `CheckRounds` compares `rounds` with `fixRounds` (2) and, on `roundsSpent`, sets `remaining` to the last `fixes`; `ReviewSection` `accepted` empties `remaining` |
| q3 | Changes go to named sections only, at least one, each with what to change. The introduction and conclusion are written again at each assembly. | `ApproveReport`, rule `changesAsked`, asks again for an unknown id, a missing change or no section; `Assemble` always goes through `WriteIntroAndConclusion`. That the two texts really are rewritten is asked by the prompt only (see `Findings left`). |
| q4 | A section's technical failure ends the run `failed`, never `abandoned`, and no report is assembled without the section. | `WriteSections` `childFailed` goes to `SectionLost`, which ends `failed` |

## Ambiguities and decisions

- **"up to eight questions"** gives no minimum. Reading: at least one; a blank or longer list is asked again (`Brief`).
- **"only those sections go through step 3 again"** does not say whether the two rounds start afresh. Reading: they do. A new child starts from the current text and the request, and its notes replace the old ones; the other sections keep their text and notes.
- **"accepts it" and "accepted as it is"** name two results. Reading: two ends, `accepted` and `acceptedWithNotes`; both count for "When every section is accepted".
- **"Remaining reviewer notes are listed in an appendix"** does not cover having none. Reading: no appendix then; otherwise the notes are grouped by section, in outline order.
- **"approves the outline or sends it back" and "abandoned when the requester cancels"**: the steps name two answers, the last sentence a third. Reading: three answers at each approval. Declining the form also counts as cancelling.
- **"sends it back with comments"**: comments are required; without them the form is asked again.
- **No time limit is given.** Reading: the run waits for the requester as long as needed.

Choices the source does not make:

- An agent whose output fails its check is asked again, and the state fails after the third such call.
- A revision identical to the text reviewed is refused, so it does not use up a round of fixes.
- Section text, the introduction and the conclusion must start with a sentence, because the report adds the headings.
- The assistant gives each section an id (`s1`, `s2`, ...), which the requester uses to name sections.

## Outside resources

None. The source names no outside system, so there is no `fixtures/` folder.

## Departures

None changes a route. Two forms are nearest readings, because form fields hold no lists:

- The questions are typed one per line in one text field.
- Changes are typed one per line as `<section id>: <what to change>`. A change that runs over several lines must repeat the id on each.

## Findings left

Both are the Reviewer's, both minor. They are open, not contested: the library was accepted as it is and has not been changed since.

- **No smoke path reaches the `failed` end.** `Outline` failing, `WriteIntroAndConclusion` failing, and `childFailed` through `SectionLost` are proved by the route walk and the rule cases only. No stand-in row fails. Fix: add rows with `fail`, and a path for each place a failure leads.
- **A repeated assembly could keep the old introduction and conclusion.** The `written` rule checks that both files hold text without a heading, not that they were rewritten. An agent that rewrites neither would pass, against q3; only the prompt asks for the rewrite. Fix: compare the files with copies of the previous texts, or clear them before the agent runs.

The check also prints eight `NEEDED` notes, which it does not count as findings: no path checks these values where they are used. They are `remaining`, `reviewed`, `fixes`, `rounds` and `section.md` in `ReportSection`, and `comments`, `changes` and the child's `id` in `TechnicalReport`.

## Untested

- **Real agents.** The skill's step 5b was not done: there is no `real-*` path, and every run used the scripted stand-ins. The quality of outlines, sections, reviews, introductions and conclusions is unknown, as is how well the prompts work.
- **Judgements no rule can make**: that a section covers its bullet points and suits its audience, that a revision deals with every fix, that a requester's comment was followed, that the introduction and conclusion fit the sections.
- **Every route to `failed`**, as said above.
- **Exact content on the smoke paths.** They pin routes, visits and that files were written, not the text. The Designer read the `report.md` of two runs by hand: the order, the appendix and the redo of only the named sections were right.
- **The largest report.** A brief of eight questions is a rule case only; the runs used three sections.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (ReportSection 14 pairs, 6 covering routes; TechnicalReport 22 pairs, 9 covering routes)
cases: ok (14 table leaves, 4216 cases, 19 from cases.json)
paths-needed: 14 crossings, 8 no path checks
dataflow: ok (32 required reads checked on every route)
covering routes of TechnicalReport (9; 8 smoke paths):
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteIntroAndConclusion:written → Assemble/JoinReport:assembled → ApproveReport:changesAsked → WriteSections:childFailed → SectionLost:failed
  Brief:reask → Brief:abandoned
  Brief:briefed → AgreeOutline/Outline:revise → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:abandoned
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteIntroAndConclusion:revise → Assemble/WriteIntroAndConclusion:revise → Assemble/WriteIntroAndConclusion:failed
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteIntroAndConclusion:written → Assemble/JoinReport:assembled → ApproveReport:reask → ApproveReport:approved
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:sentBack → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:abandoned
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:reask → AgreeOutline/ApproveOutline:abandoned
  Brief:briefed → AgreeOutline/Outline:revise → AgreeOutline/Outline:revise → AgreeOutline/Outline:failed
  Brief:briefed → AgreeOutline/Outline:outlined → AgreeOutline/ApproveOutline:approved → WriteSections:sectionsAccepted → Assemble/JoinSections:joined → Assemble/WriteIntroAndConclusion:written → Assemble/JoinReport:assembled → ApproveReport:abandoned
rule cases (one per leaf and event):
  ReportSection/DraftSection:revise ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/DraftSection:drafted ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/ReviewSection:revise ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/ReviewSection:accepted ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/ReviewSection:fixesListed ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/CheckRounds:roundsLeft ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/CheckRounds:roundsSpent ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/ReviseSection:revise ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/ReviseSection:revised ← {"currentText":"","changeRequest":"","fixes":["Name the source of the storage price."],"reviewed":"The cost follows the retention period.\n","event":"revised"}
  ReportSection/KeepSection:accepted ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  ReportSection/KeepSection:acceptedWithNotes ← {"currentText":"","changeRequest":"","brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","que
  TechnicalReport/Brief:briefed ← brief answered {"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":"Which ways of backing
  TechnicalReport/Brief:abandoned ← brief declined
  TechnicalReport/Brief:reask ← brief answered {"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":"Question 1?\nQuestion
  TechnicalReport/Outline:revise ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL"},"event":"outlined","outline":{},"commen
  TechnicalReport/Outline:outlined ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":[]},"event":"outlined","outl
  TechnicalReport/ApproveOutline:approved ← outline answered {"decision":"approve"}
  TechnicalReport/ApproveOutline:abandoned ← outline answered {"decision":"cancel"}
  TechnicalReport/ApproveOutline:reask ← outline answered {"decision":"sendBack"}
  TechnicalReport/ApproveOutline:sentBack ← outline answered {"decision":"sendBack","comments":"Put recovery first: it is what worries the team."}
  TechnicalReport/WriteSections:sectionsAccepted ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/WriteSections:childFailed ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/SectionLost:failed ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/JoinSections:joined ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/WriteIntroAndConclusion:revise ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/WriteIntroAndConclusion:written ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/JoinReport:assembled ← {"brief":{"subject":"Choosing a backup strategy for our PostgreSQL databases","audience":"Operations engineers who run Linux servers but are new to PostgreSQL","questions":["Which ways of backing up a
  TechnicalReport/ApproveReport:approved ← report answered {"decision":"approve"}
  TechnicalReport/ApproveReport:abandoned ← report answered {"decision":"cancel"}
  TechnicalReport/ApproveReport:reask ← report answered {"decision":"changes","changes":"introduction: Make it shorter."}
  TechnicalReport/ApproveReport:changesAsked ← report answered {"decision":"changes","changes":"s3: Give the yearly cost for one terabyte.\ns2: Add the time a rehearsal takes."}
smoke: 8 path(s) generated: smoke-TechnicalReport-abandoned, smoke-TechnicalReport-approved, smoke-TechnicalReport-abandoned-2, smoke-TechnicalReport-abandoned-3, smoke-TechnicalReport-abandoned-4, smoke-TechnicalReport-approved-2, smoke-TechnicalReport-abandoned-5, smoke-TechnicalReport-approved-3
  NEEDED      ReportSection: var remaining (ReviewSection, CheckRounds → KeepSection): no path checks it where it is used
  NEEDED      ReportSection: var reviewed (ReviewSection → ReviseSection): no path checks it where it is used
  NEEDED      ReportSection: var fixes (ReviewSection → CheckRounds, ReviseSection): no path checks it where it is used
  NEEDED      ReportSection: var rounds (ReviseSection → CheckRounds): no path checks it where it is used
  NEEDED      ReportSection: file section.md (DraftSection, ReviseSection → ReviewSection, ReviseSection, KeepSection): no path checks it where it is used
  NEEDED      TechnicalReport: var comments (ApproveOutline → Outline): no path checks it where it is used
  NEEDED      TechnicalReport: var changes (ApproveOutline, ApproveReport → WriteSections): no path checks it where it is used
  NEEDED      TechnicalReport: parameter id of ReportSection (WriteSections → ReportSection/KeepSection): no path checks it where it is used
PASS       smoke-TechnicalReport-abandoned-2 (abandoned)
PASS       smoke-TechnicalReport-abandoned-3 (abandoned)
PASS       smoke-TechnicalReport-abandoned-4 (abandoned)
PASS       smoke-TechnicalReport-abandoned-5 (abandoned)
PASS       smoke-TechnicalReport-abandoned (abandoned)
PASS       smoke-TechnicalReport-approved-2 (approved)
PASS       smoke-TechnicalReport-approved-3 (approved)
PASS       smoke-TechnicalReport-approved (approved)
smoke kept: 8 path(s); unreproduced: 0 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 0
```

## Sequence

`cli sequence processes`:

```mermaid
%% TechnicalReport
sequenceDiagram
  participant TechnicalReport as TechnicalReport
  actor Person
  participant TechnicalReport_agent as TechnicalReport agent
  participant Shared as Run's shared data
  participant ReportSection as ReportSection
  participant ReportSection_agent as ReportSection agent
  TechnicalReport->>Person: Brief: asks brief
  Person-->>TechnicalReport: answers brief
  Note over TechnicalReport: AgreeOutline
  TechnicalReport->>TechnicalReport_agent: Outline (brief, comments, outline)
  TechnicalReport_agent-->>TechnicalReport: Outline_rounds, outline
  TechnicalReport->>Person: ApproveOutline: asks outline
  Person-->>TechnicalReport: answers outline
  Note over TechnicalReport: again: ApproveOutline —sentBack→ Outline
  Shared-->>TechnicalReport: WriteSections reads sections/*.md
  loop each item of vars.outline.sections
    TechnicalReport->>+ReportSection: WriteSections spawns ReportSection (id, section, audience, currentText, changeRequest)
      ReportSection->>ReportSection_agent: DraftSection (section.md, audience, changeRequest, currentText, section)
      ReportSection_agent-->>ReportSection: section.md, DraftSection_rounds
      Note over ReportSection: ReviewAndFix
      ReportSection->>ReportSection_agent: ReviewSection (section.md, audience, changeRequest, section)
      ReportSection_agent-->>ReportSection: ReviewSection_rounds, fixes, remaining, reviewed
      ReportSection->>ReportSection_agent: ReviseSection (section.md, audience, changeRequest, fixes, reviewed, rounds, section)
      ReportSection_agent-->>ReportSection: section.md, ReviseSection_rounds, rounds
      Note over ReportSection: again: ReviseSection —revised→ ReviewSection
      ReportSection->>Shared: KeepSection writes sections/*.md
      ReportSection->>Shared: KeepSection writes notes/*.md
      Note over ReportSection: again: ReviewAndFix —roundsSpent→ KeepSection
    ReportSection-->>-TechnicalReport: failed | accepted | acceptedWithNotes (WriteSections joins)
  end
  Note over TechnicalReport: Assemble
  Shared-->>TechnicalReport: JoinSections reads sections/*.md
  TechnicalReport->>TechnicalReport_agent: WriteIntroAndConclusion (body.md, conclusion.md, introduction.md, brief, outline)
  TechnicalReport_agent-->>TechnicalReport: conclusion.md, introduction.md, WriteIntroAndConclusion_rounds
  Shared-->>TechnicalReport: JoinReport reads notes/*.md
  TechnicalReport->>Person: ApproveReport: asks report
  Person-->>TechnicalReport: answers report
  Note over TechnicalReport: again: ApproveReport —changesAsked→ WriteSections
```

## Review

Verdict: `accepted`.

- **design** No smoke path runs the `failed` end: the covering routes through `Outline:failed`, `WriteIntroAndConclusion:failed` and `WriteSections:childFailed → SectionLost` have no passing path of their own. `childFailed` and `SectionLost` are covered by rule cases only. `failed` is an engine end, not one the source names. Fix: Optionally add paths with stand-in `fail` rows, so that a failing section agent and a failing assistant are each run to the `failed` end. (minor)
- **design** TechnicalReport `Assemble/WriteIntroAndConclusion`: the `written` rule only asks that introduction.md and conclusion.md hold text without a heading. If the files of an earlier assembly are still there on a redo, an agent that rewrites neither would still pass, although the model (q3) says both are written again from the current sections. Only the prompt asks for the rewrite. Fix: Optionally clear both files before the agent runs on a repeated assembly, or compare them with copies of the previous texts in the rule. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 0 advisory finding(s).
