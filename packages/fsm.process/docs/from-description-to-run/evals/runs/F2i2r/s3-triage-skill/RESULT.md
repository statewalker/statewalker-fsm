# RESULT

`IssueTriage`: one process, 23 states (11 agent, 6 form, 5 decision, 1 write), 12 ends, no trigger or handler code. One run handles one request.

## Checks

| check | result | output |
| --- | --- | --- |
| `check.sh --static` | `static: ok`, 39 warnings of one kind (below); 24 of 24 states reached, 12 ends witnessed | `logs/29` |
| `check.sh --mapping` | `MAPPING.md: ok` | – |
| `$K diff` | `contracts: unchanged`, `STUBS none` | `logs/30` |
| `check.sh <work>`, 14 hand and 10 generated paths | 24 PASS; the hand paths alone reach all 12 root ends; `AMBIGUOUS` between generated paths only | `logs/31`, `logs/check/summary.txt` |
| `check.sh <work> claude real-evaluate` | first run `failed`, second PASS (`readyForAgent`) | `logs/16`, `logs/21`, `logs/check/summary-claude-real-evaluate.txt` |
| `check.sh --static --paths` | 10 generated, 10 PASS, 46 not generated (below) | `logs/17` |

**Generated paths** reach four ends: `unmatched`, `shown`, `notFound`, `cancelled`. The search took 414 s. It could not build a path to:
- `unconfigured`: the hand paths' parameters, its base, give the labels;
- `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`, and the 39 loops and branches, most of them behind these ends: the early `mode` decides a later branch, `Post`'s record depends on earlier variables, `grill` needs a verdict. `logs/17` lists each with its reason.

Hand paths cover each of those ends. It does not attempt `failed` and `checkFailed` (engine ends); `tracker-down` and `read-bound` do.

The generator and the second real run started before the last two rule guards (`has(vars.item)` in `ReadItem`, `has(vars.query)` in `List`). The generated paths were run again on the final chart, the real path was not. 35 of 90 state and event pairs are taken by no path; the static check covers their routes.

**The 39 warnings** are all `READ BEFORE WRITE … only conditional writes`. None is a read that can miss its value:
- `item`, `item.md`, `found`, `stateRoles`, `categoryRoles`, `reporter`, `reporterReplied`, `established`, `openQuestions` are optional outputs of an agent state with several exits. The rule of the exit taken demands each (`has(outputs.item)`), which the check does not read.
- `context.md`, `verification.md` and `note` are named on routes data rules out: a direct move never goes `reconsider`, and never passes `Judge` without `Confirm`; `Decide` refuses `grill` before a verdict.

**Not checked by a path where used** (`NEEDED`, advisory): `found`, `categoryRoles`, `reporterReplied`, `implementedAt`, `writeBrief`, `kbTopic`, `kbEntry`. The paths write and read each of them, but none has `reporterReplied` true or an `implementedAt` that names a place: those two branches rest on the rule cases alone.

## Levels and restarts

- Levels: 2. Level 1 has 12 parts, five of them of several acts. D5 turned all five into groups in the root (`Browse`, `Assess`, `Grilling`, `Confirmation`, `Apply`), so the chart itself is flat.
- Restarts: 1, at the root (CONTRACTS.md, change log): the parameters each part reads were missing from the contracts. Converged: the second pass changed none.
- Contract additions before the first freeze: the cell `note`, from the owner's answer 2.
- Sub-agents: none (LOG.md, FRICTION 2).

## The real agent (step 5b)

Path `real-evaluate`: "Let's look at #42", verify, grill, one round, apply `ready-for-agent`, against the fake tracker and a small project with the bug in it.

- **First run: `failed` in `Grill`.** The agent did the work, but called `submit_outputs` with everything in one `outputs` text. The engine kept that malformed call rather than the correct structured result that followed (`src/node/cli-agent/adapter.ts:263`), found no declared output, and failed the state. The engine is not mine to change: the prompts of `Grill`, `Closing` and `List` now say to give each variable as its own argument. That makes the mistake less likely, not impossible.
- **Second run: PASS.** `Verify` reproduced the bug and named `src/schedule.js`, `endOf`. `Grill` went on without the two missing skills, asked four specific questions, then ended the grilling, having written `GLOSSARY.md` and `docs/adr/0002-overnight-watering-end.md`. No check sent an agent back, unlike the stand-in, which asks the same round again.
- **On the tracker** (the fake's log): one comment starting with the disclaimer, the labels `bug` and `agent-ready` added, no close.
- **A weakness it showed:** the glossary and the ADR stay in the run's folder, so the posted brief says its ADR is not in the codebase. Someone must copy the run's `GLOSSARY.md`, `docs/adr/` and `.out-of-scope/` into the project; a wontfix comment linking `.out-of-scope/<topic>.md` points nowhere until then.
- Not run by a real agent: `List`, `Notes`, `Closing` (with `KeepRejection`), any pull request.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| the issue tracker (`gh`) | `fixtures/bin/gh`, `fixtures/.server/`: three issues, no pull request |
| the project | `fixtures/codebase` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md: linked by the source, not given | `fixtures/docs`, written by me from what the source says of them; the real ones replace them |
| the skills "grilling", "domain-modeling" | none; the prompt goes on without them |

## Readings

Answered by the owner (`questions.json`; the driver's stand-in for the maintainer):
1. Unusual: a direct move other than unlabeled to `needs-triage`, `needs-triage` to any role, `needs-info` to `needs-triage`; in an evaluation, an item that already left triage, or a `needs-info` item without a reply. Keeping the same state is not a transition.
2. A direct move still gets step 5's comment and close, except `ready-for-agent`, where the brief is asked. What the comment must say is asked, not made up.
3. An outcome may be applied before verification, grilling may not. A brief without verification says so.
4. A refused unusual transition goes back to the direction in an evaluation, and ends a direct move.

Assumed by me:
- The ends `unmatched`, `notFound` and `cancelled`: the source names none for these cases.
- `needs-info` is an end: the reporter's reply starts another run.
- The issue-tracker config comes in as the parameters `labels`, `prsInScope` (default false) and `externalRule`.
- `needs-triage` gets a comment only when something is established.
- Three attempts for an agent's output, two for `Post`, which only re-reads.
- Only the phrase "please provide more info" is refused by a rule; whether a question is specific is left to the prompt.

## Counts

- Validate: 21, each inside a `check.sh` run (11 static, 10 of paths); none on its own.
- `check.sh`: 25 (11 `--static`, one of them stopped; 10 of paths, two with the real agent; 4 `--mapping`).
- Contract diffs: 7, two with changes (4, then 7, the same restart).

## Sequence

```mermaid
sequenceDiagram
  participant IssueTriage as IssueTriage
  participant IssueTriage_agent as IssueTriage agent
  actor role_maintainer as maintainer
  IssueTriage->>IssueTriage_agent: Interpret (request)
  IssueTriage_agent-->>IssueTriage: Interpret_rounds, item, message, mode, query, targetState
  IssueTriage->>IssueTriage_agent: List (externalRule, labels, prsInScope, query, tracker)
  IssueTriage_agent-->>IssueTriage: List_rounds, found, message
  IssueTriage->>IssueTriage_agent: ReadItem (item.md, item, labels, tracker)
  IssueTriage_agent-->>IssueTriage: item.md, ReadItem_rounds, categoryRoles, established, kind, message, openQuestions, reporter, reporterReplied, stateRoles
  IssueTriage->>role_maintainer: Pick: asks pick
  role_maintainer-->>IssueTriage: answers pick
  IssueTriage->>role_maintainer: AskRole: asks role
  role_maintainer-->>IssueTriage: answers role
  IssueTriage->>IssueTriage_agent: Explore (context.md, item.md, codebase, item)
  IssueTriage_agent-->>IssueTriage: context.md, Explore_rounds, implementedAt, lookedAt
  IssueTriage->>IssueTriage_agent: Recommend (context.md, item.md, recommendation.md, established, implementedAt, item, openQuestions)
  IssueTriage_agent-->>IssueTriage: recommendation.md, Recommend_rounds, suggestedCategory, suggestedState, wontfixWhy
  IssueTriage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>IssueTriage: answers confirm
  IssueTriage->>role_maintainer: Decide: asks direction
  role_maintainer-->>IssueTriage: answers direction
  IssueTriage->>role_maintainer: OfferBrief: asks brief
  role_maintainer-->>IssueTriage: answers brief
  IssueTriage->>IssueTriage_agent: Post (comment.md, category, item, labels, targetState, tracker)
  IssueTriage_agent-->>IssueTriage: Post_rounds, closed, commentUrl, message, rolesNow
  IssueTriage->>IssueTriage_agent: Brief (comment.md, item.md, verification.md, agentBriefDoc, category, codebase, established, item, note, targetState)
  IssueTriage_agent-->>IssueTriage: comment.md, Brief_rounds
  IssueTriage->>IssueTriage_agent: Notes (comment.md, item.md, established, item, note, openQuestions, reporter, targetState)
  IssueTriage_agent-->>IssueTriage: comment.md, Notes_rounds, asked
  IssueTriage->>IssueTriage_agent: Closing (comment.md, item.md, category, codebase, item, note, outOfScopeDoc, wontfixWhy)
  IssueTriage_agent-->>IssueTriage: comment.md, Closing_rounds, kbEntry, kbTopic, livesAt
  IssueTriage->>IssueTriage_agent: Verify (context.md, item.md, verification.md, codebase, item, tracker)
  IssueTriage_agent-->>IssueTriage: verification.md, Verify_rounds, codePath, verdict
  IssueTriage->>IssueTriage_agent: Grill (context.md, item.md, verification.md, answers, codebase, established, item, openQuestions, questions)
  IssueTriage_agent-->>IssueTriage: GLOSSARY.md, docs/adr/*.md, Grill_rounds, established, openQuestions, questions
  IssueTriage->>role_maintainer: Answer: asks round
  role_maintainer-->>IssueTriage: answers round
  Note over IssueTriage: again: Interpret —moveAsked→ ReadItem
  Note over IssueTriage: again: Pick —picked→ ReadItem
  Note over IssueTriage: again: AskRole —roleChosen→ Sort
  Note over IssueTriage: again: Judge —unusual→ Confirm
  Note over IssueTriage: again: Confirm —goAhead→ Choose
  Note over IssueTriage: again: Confirm —reconsider→ Decide
  Note over IssueTriage: again: Decide —directed→ Judge
  Note over IssueTriage: again: OfferBrief —goAhead→ Choose
  Note over IssueTriage: again: Brief —briefed→ Post
  Note over IssueTriage: again: Notes —noted→ Post
  Note over IssueTriage: again: Closing —explained→ Post
  Note over IssueTriage: again: Verify —verified→ Decide
  Note over IssueTriage: again: Grill —grilled→ Decide
  Note over IssueTriage: again: KeepRejection —kept→ Post
  Note over IssueTriage: again: Answer —answered→ Grill
  Note over IssueTriage: again: Answer —grilled→ Decide
```
