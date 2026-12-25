# MAPPING — "Writing a technical report" → `Report` (+ child `Section`)

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "A requester asks for a technical report on a subject." | `Report` (root) | process; the request is the start of the run (no parameters: the brief form carries it) |
| 1 | "The requester gives the subject, the audience, and up to eight questions the report must answer." | `Brief` | person's step (form `brief`); checklist: subject, audience, 1–8 questions |
| 2a | "The assistant proposes an outline: a title and one section per question (each section with a heading and two or three bullet points of what it will say)." | `Outline/Propose` | agent work (assistant); checked by its trigger |
| 2b | "The requester approves the outline or sends it back with comments" | `Outline/ApproveOutline` | person's step (form `outline`, approval) |
| 2c | "the assistant revises it until it is approved." | `ApproveOutline --sendBack--> Propose` | loop (person-driven), comments carried in `outlineComments` |
| 3a | "Every section is written at the same time, each by its own writer (an AI agent)." | `WriteSections` (spawns one `Section` per section) | parallel group / per-item work, join on `job:*` |
| 3b | "A section is first drafted" | `Section/Draft` | agent work (writer) |
| 3c | "then checked by a reviewer (another AI agent) against its bullet points and the audience; the reviewer either accepts it or lists what to fix" | `Section/Review` | agent work (reviewer); verdict `accept`/`fix` + notes |
| 3d | "and the writer revises." | `Review --fix--> Draft` | loop (no person), notes as reason |
| 3e | "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." | `Review` trigger (bound) → `accepted`; `Section/Publish` stores notes beside the section | bound in a trigger; code state |
| 4a | "When every section is accepted" | `WriteSections` trigger (join) | (engine) join |
| 4b | "the sections are joined in outline order under the title" | `Collect` (code: shared sections → `body.md` in outline order) + `Assemble` | code |
| 4c | "with an introduction and a conclusion written by the assistant." | `Frame` | agent work (assistant) |
| 4d | "Remaining reviewer notes are listed in an appendix." | `Assemble` (code writes `report.md` with `## Appendix`) | code |
| 5a | "The requester approves the report or asks for changes to named sections" | `FinalApproval` | person's step (form `report`, decision + sections + comment) |
| 5b | "only those sections go through step 3 again before the report is assembled again." | `FinalApproval --changesAsked--> WriteSections` (only named sections spawned, round +1) → `Collect` → `Frame` → `Assemble` | loop (person-driven), reused step 3 |
| E1 | "The report ends approved" | root end on `approved` (from `FinalApproval`) | end |
| E2 | "or abandoned when the requester cancels at the outline or at the final approval." | root end on `abandoned` (decline of `outline` or `report` form) | end |

## Sentences moved or left out

| Sentence | Where / why |
|---|---|
| "A requester asks for a technical report on a subject." | Not a stage of its own: starting the run is the ask; the subject is collected by `Brief`. |
| "the reviewer's remaining notes kept beside it" | `Publish` writes `sections/<n>.json` (notes) beside `sections/<n>.md` in the shared data; `Assemble` lists them in the appendix. |
| "each by its own writer" | One child process instance per section → one writer agent per section. |
| what happens after "approved" (publishing, sending) | `out of scope`: the source names nothing after the end. |

## Required contents

| Item | Carried by → writer |
|---|---|
| outline: a title | `outline.title` (Propose) → `Assemble` writes `# <title>` |
| outline: one section per question | `outline.sections.length == brief.questions.length` (Propose trigger) → `WriteSections` spawns one child per section |
| section: a heading | `outline.sections[i].heading` → child param `section.heading` → Draft writes `## <heading>` first line (Draft trigger checks) |
| section: 2–3 bullet points | `outline.sections[i].bullets` (Propose trigger checks 2..3) → child param → Draft/Review prompts |
| report: sections in outline order under the title | `Collect` (order of `outline.sections`) → `body.md` → `Assemble` |
| report: introduction | `Frame` variable `introduction` → `Assemble` (`## Introduction`) |
| report: conclusion | `Frame` variable `conclusion` → `Assemble` (`## Conclusion`) |
| report: appendix of remaining reviewer notes | `Section/Publish` `sections/<n>.json` → `Collect` var `appendix` → `Assemble` (`## Appendix: remaining reviewer notes`) |

## "Done when" and "otherwise"

| Rule | Checking trigger / route |
|---|---|
| brief usable: subject, audience non-blank, 1–8 questions | `Brief` trigger; otherwise `unusable` → `Brief` with a note (asked until given) |
| outline well-formed (title; one section per question; heading; 2–3 bullets; headings unique) | `Propose` trigger; otherwise `redo` → `Propose` with `Check:` reason, bounded at 3 tries → `checkFailed` (root end) |
| outline approved | `ApproveOutline` trigger: `approve` → `outlineApproved`; `reject` with comment → `sendBack`; reject without comment → `unclear` (asked until given) |
| draft has its heading as `## <heading>` first line; a revision differs from the text before it | `Draft` trigger; otherwise `redraft` with `Check:` reason; 3rd bounce → `failed` |
| review verdict is `accept` or `fix` (with notes) | `Review` trigger; otherwise `recheck` with allowed values; 3rd bounce → `failed` |
| section accepted (accept, or after two fix rounds: accepted as is) | `Review` trigger: `accept` → `accepted`; `fix` & fixes<2 → `fix`; `fix` & fixes==2 → `accepted` with notes kept |
| every section accepted | `WriteSections` trigger: all of this round's `job:` keys `done` → `written`; a child failing → `childFailed` |
| report approved or changes named | `FinalApproval` trigger: `approve` → `approved`; `changes` naming known sections with a comment → `changesAsked`; otherwise `unclear` (asked until given) |
| "otherwise" of "approves the outline or sends it back" | the send-back loop |
| "otherwise" of "accepts it or lists what to fix" | the fix loop |

## Ends

| End | Required on every route in |
|---|---|
| `approved` (FinalApproval) | `report.md` exists with `# <title>`, `## Introduction`, every section `## <heading>` in outline order, `## Conclusion`, `## Appendix: remaining reviewer notes`; the requester approved it (`status: "approved"`) |
| `abandoned` | the requester declined the outline form or the final form (`status: "cancelled"`), or declined the brief (`status: "withdrawn"`, see RESULT.md) |
| `checkFailed` (engine-side, not in the source) | the outline failed its shape check three times; no report |
| `childFailed` (engine) | a section's child failed (agent failure or 3 bounced checks); no report |
| `failed` (engine) | Propose or Frame agent failed; no report |

## Loops

| Loop | Bound |
|---|---|
| Brief unusable → Brief | person (asked until given) |
| Propose redo → Propose | 3 tries → `checkFailed` |
| ApproveOutline sendBack → Propose | person ("until it is approved") |
| ApproveOutline unclear → ApproveOutline | person |
| Section: Review fix → Draft | 2 fix rounds, then accepted as is |
| Section: Draft redraft → Draft | 3 bounces → `failed` |
| Section: Review recheck → Review | 3 bounces → `failed` |
| FinalApproval changesAsked → WriteSections … → FinalApproval | person |
| FinalApproval unclear → FinalApproval | person |

## Outside resources

None: no repository, tracker, email or URL. Agents work only from the run's data.

## Cast

Roles: `requester` (a person), `assistant` (an AI agent), `writer` (an AI agent, one per section), `reviewer` (an AI agent).

| State | Participants |
|---|---|
| Brief | requester |
| Outline/Propose | assistant |
| Outline/ApproveOutline | requester |
| WriteSections | writer, reviewer (in children) |
| Section/Draft | writer |
| Section/Review | reviewer |
| Section/Publish | (engine) code |
| Collect | (engine) code |
| Frame | assistant |
| Assemble | (engine) code |
| FinalApproval | requester |

| Event | Sender |
|---|---|
| briefed, unusable | requester (Brief form; `unusable` judged by its check) |
| abandoned | requester (decline of brief/outline/report form) |
| proposed, redo, checkFailed | the check of the assistant's outline |
| outlineApproved, sendBack, unclear | requester |
| drafted, redraft | the check of the writer's draft |
| fix, accepted, recheck | reviewer (its verdict, passed by the check) |
| published | handler (Publish) |
| written, childFailed | join (engine) |
| collected | handler (Collect) |
| framed | the check of the assistant's introduction and conclusion |
| assembled | handler (Assemble) |
| approved, changesAsked, unclear (final) | requester |

## Goals

Root outcome: "The report is approved by the requester, or abandoned when the requester cancels at the outline or the final approval."
- brief (subject, audience, questions) — `Brief`, requester.
- approved outline (title, one section per question with heading and 2–3 bullets) — `Outline` (`Propose` assistant, `ApproveOutline` requester).
- each section drafted, reviewed and accepted, notes kept — `WriteSections` → `Section` (`Draft` writer, `Review` reviewer, `Publish`).
- report joined in outline order under the title with intro, conclusion, appendix — `Collect`, `Frame` (assistant), `Assemble`.
- report approved or changes on named sections redone — `FinalApproval` (requester) → `WriteSections`.
- abandoned on a cancel — decline of `outline` / `report` forms.
Actions the source assigns: "the assistant revises it" → Propose (assistant); "the writer revises" → Draft (writer); "reviewer accepts or lists what to fix" → Review (reviewer); "introduction and conclusion written by the assistant" → Frame (assistant). None left to nobody.
