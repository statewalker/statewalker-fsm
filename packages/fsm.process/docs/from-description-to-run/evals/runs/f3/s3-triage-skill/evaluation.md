# Evaluation: s3-triage-skill, f3 (Formalize3)

Total **21 / 24**; C9 **pass**. Everything was rerun on fresh copies with a frozen copy of the skill's scripts.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate`: `valid: Triage`, no warning; check.sh: `validate: ok; build: ok`. |
| C2 | 3 | 92 of 92 scripted paths PASS, twice. ready-for-agent, ready-for-human, needs-info, needs-triage, the three wontfix kinds, the override, the role conflict and the grilling loop each have a path. The reporter's reply is a later run (out of scope, with a reason). The PR branch has no path (finding 3). |
| C3 | 2 | Every stage, decision and person of the source is in the chart, and the steps added for failures come from the expert's answers. One point off: the five state roles share one end `applied`, whose output does not name the role (finding 5). |
| C4 | 2 | People are `asks`, decisions are event tables, drafting is apart from posting, and agents have the tools they need. Points lost: the applied labels are not compared with the settled ones (finding 1), CloseItem's prompt is corrupted (finding 2), the apply stage is flat (finding 6). |
| C5 | 2 | Imperatives and checkable outcomes throughout; one fact per event. Shape's outcome 'on a verified claim' is false after `notConfirmed` or `insufficientDetail`. |
| C6 | 3 | No TypeScript triggers: CEL tables, first match wins. Agent loops stop after 3 calls (`rounds.max`). The posting prompts look for an earlier comment before posting. |
| C7 | 3 | 92 traces compared (route, visits, variables, files), with home paths, ids and times normalised: none differs. No path has children. |
| C8 | 3 | 3 Compile, 1 Check, 620 s machine time, 3 agent calls, $2.30, no dead end. |
| C9 | pass | `PASS real-as-given (applied)` in 1 min 22 s. |

## C4: hierarchy, tiers, context

- **Composites.** `Assess` (gather, recommend, direct) and `Shape` (verify, settle, grill, answer) are real stages. Each has a description, an outcome and declared outputs its leaves write. The apply stage is not a composite.
- **Tiers.** All are set on the state itself, with no vendor `agent.model`.

| tier / effort | states | verdict |
| --- | --- | --- |
| small / low | Interpret, ListAttention, ListReady, ReadItem, EnterTriage, ApplyRoles, CloseItem | fits: extraction and exact commands |
| small / low | DraftProgress | too low: it writes a public comment |
| normal / medium | Gather, Recommend, Verify, DraftAgentBrief, DraftHumanBrief, DraftNotes, DraftImplemented, DraftRejection, RecordRejection | fits |
| big / high | Grill | fits: domain modelling, glossary and ADR changes |

- **Context.** From `agent.Gather.1.json` of the C9 run:

> ## Where this state sits
> - Process Triage — Interpret the maintainer's triage request and act on it: show what needs attention or is ready for agents, or take one issue or pull request to the category and state the maintainer directs. […]
> - Inside Triage › Assess — Gather the item's context, recommend its category and state, and get the maintainer's direction. Expected outcome: category and state hold what the maintainer directed.
>   - variable `itemNumber` = 42 — The number of the issue or pull request.

The context comes from the ancestors; the brief does not repeat it.

## C9: the real run

Eight agent states ran: Interpret, ReadItem, EnterTriage, Gather, Recommend, Verify, DraftAgentBrief, ApplyRoles. Their files meet the outcomes:

- `context.md` has the four headings and finds the cause (`percent` is never divided by 100).
- `verification.md` shows the command and its output, `-900`.
- `comment.md` starts with the disclaimer and follows AGENT-BRIEF.md.
- The gh log shows the comment posted, `bug` and `ready-for-agent` added, `needs-triage` removed, then a read-back.

Not run by a real agent: CloseItem, Grill, RecordRejection, both lists and the other drafts. The path contains no agent loop.

## The path checks

- Each path pins its route, visits, variables and files. check.sh printed no `AMBIGUOUS` line.
- **Wrong facts pinned.** 9 of 25 `applied` paths expect labels that contradict the settled role or category (finding 1).
- **Two paths with the same checks:** `confirm-transition-cancelled` and `-2` (finding 9).
- **Not taken by any path:** 6 re-ask pairs, listed by check.sh as `unproved`.
- 6 candidate paths were dropped as not realizable (RESULT.md, Notes).
- RecordRejection's file in `.out-of-scope/` is written by no stand-in and checked by no path; only its name in `kbPath` is.

## What the model could not express

- **Declared:** comparing the labels read back with the settled ones. This is a limit of the compiler's stand-ins, not of the library.
- **Declared:** an override at any time. The model has only a cancel; the maintainer changes the state in a form or starts a new request.
- **Not declared:** the outcome role is not given to the caller; the two outside skills Grill needs are not named as a requirement.
- **Library:** code cannot call the tracker, so agents do it with `gh`. RESULT.md records the fakes.

## Top three changes

1. `formalize3/compiler/artifacts.ts` (with `simulate.ts`): derive a stand-in's outputs from the cells its check compares them with.
2. `formalize3/compiler/model.ts:800-804`: do not rename a word that is also a cell of the step.
3. `formalize3/compiler/completeness.ts`: report an end that hides which enum value was settled, and a fake that lacks an effect the briefs ask for.

## Findings

There are no `FRICTION:` lines to quote: the log is the driver's. `compiler` and `model` are targets added for Formalize3.

1. **compiler, high.** The labels read back are never compared with the settled ones, so a run that applies the wrong role ends `applied`. 9 of the 25 generated `applied` paths pin such a wrong result, e.g. paths/draft-human-brief-human-brief-drafted.json: state `ready-for-human` (line 54), rolesNow `bug, ready-for-agent` (lines 56-59). The model declares this as a departure (model.json:2946). It is forced by the compiler: on a scratch copy, adding `vars.state in outputs.rolesNow && vars.category in outputs.rolesNow` to ApplyRoles (and the category to CloseItem) makes check-model.sh report 4 findings: no generated path for DraftHumanBrief, DraftNotes, DraftProgress, DraftRejection ('ApplyRoles sends revise, not applied').
   Fix: formalize3/compiler/artifacts.ts (stand-in rows) with compiler/simulate.ts: when an outcome's check compares an output with a cell the route has fixed, derive the row's output from that cell. Rows are already keyed by path. Or let an outcome's `example` hold CEL (`"rolesNow": "[vars.category, vars.state]"`) in model.schema.json. Then drop the departure.
2. **compiler, high.** Renaming an event corrupts the prompt when a variable has the same name. CloseItem's event `itemClosed` is sent as `applied`; the model's brief says 'whether it is closed in itemClosed' (model.json:2685), the compiled prompts/CloseItem.md says 'whether it is closed in applied'. The variable list below still names itemClosed, so an agent can recover, but the instructions contradict each other. No real agent ran CloseItem.
   Fix: formalize3/compiler/model.ts:800-804 (normalizeEvents): do not replace a word that is also a cell the step reads or writes; or refuse in the semantic checks an outcome event named like a cell. Add a test.
3. **compiler, medium.** The pull-request branch and the reporter-reply branch are hardly tested. No path has itemKind `pr`. reporterReplied is true in one path only (resolve-conflict-conflict-resolved), where the maintainer resolved a conflict; needs-info with a reply is not a case in cases.json either. Nothing reports the gap.
   Fix: formalize3/compiler/routes.ts: also cover each value of an enum or boolean cell that an agent returns and a rule or brief distinguishes. Report the uncovered values as notes (compiler/completeness.ts).
4. **compiler, medium.** The gh fake cannot close an issue: `gh issue close 42 --repo acme/shop` prints 'unknown command' and exits 1. It has no pull request, and only the labels needs-triage and ready-for-agent change what is read back. A real agent can therefore not finish the wontfix, needs-info, ready-for-human or PR routes.
   Fix: formalize3/compiler/completeness.ts: list the effects the briefs ask of a system (close, each label, comment) and require a fake response for each plus a changed read-back; formalize3/writer/GUIDE.md, 'Outside systems': say so.
5. **model, medium.** One end `applied` stands for ready-for-agent, ready-for-human, needs-info, needs-triage and wontfix, and its only output is record.md. A caller must parse prose to know which. expectations.md asks for these as ends, and the guide's own rule (writer/GUIDE.md:13) says results with different follow-ups are distinct ends.
   Fix: formalize3/compiler/completeness.ts: a FIX or ASK when an end is reached after a decision on an enum cell and neither the ends nor the end's `outputs` carry that cell. At the least add `state` and `category` to the outputs of `applied`.
6. **model, low.** The apply stage is flat: the root has 26 children, among them ChooseOutcome, seven drafts, ApplyRoles and CloseItem, though 'Apply the outcome' is one numbered step of the source.
   Fix: formalize3/writer/GUIDE.md (phases): the drafts of one numbered stage that write the same cell (comment.md) form a phase; compiler/chart.ts must keep it.
7. **model, low.** Shape's outcome says 'on a verified claim' (model.json:2426), but it also settles after notConfirmed and insufficientDetail.
   Fix: Say 'with the claim checked'. compiler/completeness.ts could compare a phase's outcome with the events leading out of it.
8. **model, low.** DraftProgress writes a public comment from up to four files at small/low, while the other drafts are normal/medium.
   Fix: normal/medium.
9. **skill, low.** confirm-transition-cancelled and -2 have the same checks (reject against decline). check.sh prints no AMBIGUOUS line, because it skips pairs whose traces look the same.
   Fix: .claude/skills/fsm-process-from-description/scripts/trace.mjs:333: print such pairs as a note; or record in the trace whether a form was answered or declined, so a path can pin it.
10. **model, low.** The Grill step calls two outside skills, 'grilling' and 'domain-modeling'. RESULT.md does not say they must be installed or what happens without them.
   Fix: Name them as an assumption or a system role; formalize3/writer/GUIDE.md, 'Agent skills as sources'.
11. **scenario, low.** expectations.md allows the roles as 'the ends or the decisions', then asks for them as ends 'at least'.
   Fix: Say which one is required.
