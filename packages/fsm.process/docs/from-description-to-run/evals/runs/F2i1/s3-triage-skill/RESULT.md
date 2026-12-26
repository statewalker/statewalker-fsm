# RESULT: the triage skill as an FSM process

One process, `processes/Triage`: 26 states (9 agents, 9 forms, 6 decisions, the composite `Show` and the root), 11 ends, tables only.

## State of the checks

- `check.sh --static --paths` (logs/21): `static: ok`, 19 warnings; 29 paths generated, 29 pass; 19 targets not generated.
- `check.sh <work>` (logs/23, `logs/check/summary.txt`): 32 of 32 scripted paths pass (29 generated, 3 by hand), all 18 decision branches taken. It exits 1 for 6 `AMBIGUOUS` lines, all between generated paths: they check only a route. I left them, since `--paths` rewrites those files.
- `check.sh --mapping`: `MAPPING.md: ok`. `$K diff`: contracts unchanged, `STUBS none`.
- Real agent (logs/22): 3 of 3 paths pass.

| paths | ends reached |
| --- | --- |
| generated | `listed`, `needsTriage`, `needsInfo`, `readyForHuman`, `implemented`, `rejected`, `cancelled` |
| by hand (scripted) | `readyForHuman` (`conflict-unusual`), `needsInfo` (`resumed-insufficient`), `unconfigured` |
| real agent | `listed` (`real-attention`), `readyForAgent` (`real-bug`), `rejected` (`real-reject`) |

No path reaches `checkFailed` or `failed`.

### Not generated (19), and what covers them

- `unconfigured` (end, branch): the generator starts from the hand paths' `labels`. Path `unconfigured`.
- `readyForAgent` (end, branch): it tried only the route of an ordered `ready-for-agent` that skips the brief question, which cannot happen. Path `real-bug`.
- `Settle:settled`, `Gate:evaluated`, `Judge:clear`, `Judge:unusual`, the loops `Direct:redo`, `Direct:reask`, `Settle:reask`: it combined a full triage with `Gate:ordered`. Paths `conflict-unusual`, `resumed-insufficient`.
- The loops `Answer:answered Question:asking` and `Question:grilled Settle:grillAsked`: the same cause. `real-bug` (one round, then `grilled`).
- The loops `Answer:grilled Settle:grillAsked` and `Answer:reask`: the same cause. Not run by any path.
- `end cancelled`: only its first route was tried; 15 generated paths end there.
- The loops `AskWhy:reask`, `AskBrief:reask`, `Confirm:reask`: every answer their schema allows is taken by a rule, so they cannot happen.

### Warnings explained

- 18 of the 19 are one case: `READ BEFORE WRITE` on `item.md`, `kind`, `category`, `stateRoles`, `replied`. `Inspect` declares them optional because `notFound` writes none; its `read` rule requires all of them (`has(...)`), and every reader comes after `read`.
- `END UNREACHED failed`: the engine's event for an agent that cannot work.

## The fractal loop

- Levels reached: 2 (root; 9 parts at level 1; 21 parts inside them). Five groups were inlined in the root, since their states share too few cells for a composite (D5); `Show` is a composite.
- Restarts: 3, all from level 1, which is the round limit (CONTRACTS.md, change log). Only parts of rounds 2 and 3 came from the source: `Confirm` reading `kbPath`, `Weigh` serving ordered states only, `Gate` split into `Gate` and `Judge`. The rest came from what `$K` counts as a contract, or from bounded checks (`checkFailed`).
- Sub-agents: none.
- Validate runs: 23, all inside `check.sh`. `check.sh` runs: 26 (3 of them `--mapping`; one `--paths` run was stopped).

## The real agent

- `real-bug`: the agent reproduced the bug in a copy, confirmed it at `src/export.js:4`, asked one round of questions, added **Header** and **Row** to `GLOSSARY.md`, wrote the brief, and set the labels `defect, agent-ready`. The grilling loop ran once; no check sent an agent back.
- `real-reject`: an ordered `wontfix` with its reason in the request. The agent wrote `.out-of-scope/pdf-export.md`, linked it from the comment, and closed the item after the confirmation.
- `real-attention`: two items in their buckets with counts; the maintainer picked none.
- Difference from the stand-ins: the real agent changes the fake tracker; the stand-ins only report that they did. The scripted runs of the real paths fail on exactly those checks.
- Not run by the real agent: pull requests, prior triage notes, conflicts, `insufficient` and `notConfirmed`, the comments for `needs-info`, `ready-for-human` and `implemented`. The skills "grilling" and "domain-modeling" are optional in the prompt; I did not check whether they were available.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| repository | `repo` | `fixtures/project/` |
| tracker | `trackerConfig` | Markdown files in `fixtures/project/tracker/`, described by its config |
| label mapping | `labels` | label strings that differ from the role names |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/`, short texts I wrote from what the source says of them |

## Ambiguities and decisions

The owner answered five questions (`questions.md`, `questions.json`); 1 and 2 are the owner's assumptions, 3 to 5 facts from the source.

1. Unusual moves: any move out of `wontfix`; an order on an unlabeled item; `needs-info` to another state without a reply. `needs-triage` as a target is usual, and so is re-applying a state.
2. The maintainer decides on grilling, told by the triager whether it is needed (`fleshOut`).
3. An ordered state gets its step 5 comment, shown before it is applied; only `ready-for-agent` asks first.
4. The maintainer may skip the verification.
5. An ordered `wontfix` without a reason asks why.

My own:

- A reply from the reporter starts a new run; `needsInfo` is an end.
- A list of one state ("What's ready for agents?") ends the run; only the attention list offers a pick.
- An unclear request, or an item the tracker lacks, asks the maintainer again (`Clarify`).
- Declining a form stops the run as `cancelled` with the tracker unchanged. Exceptions: `Pick` (`listed`), the brief (on without it), the grilling (on with what is established).
- The grilling edits `GLOSSARY.md` and the ADRs of the repository directly, as "inline as decisions land" says, so those edits stay when the run is later cancelled.
- `Post` gets one re-read after a wrong record, then `checkFailed`; the tracker may then hold a partial change.

## Rules left to a prompt, with no check

- An `implemented` comment points to where the feature lives.
- Questions to the reporter are specific; resolved questions are not asked again.
- Only external pull requests are listed.
- The knowledge base entry follows OUT-OF-SCOPE.md.

## Sequence

```mermaid
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (clarification, request)
  Triage_agent-->>Triage: Interpret_rounds, item, override, question, targetState, view, why
  Note over Triage: Show
  Triage->>Triage_agent: Survey (listing.md, view)
  Triage_agent-->>Triage: listing.md, Survey_rounds, items
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: Inspect (item.md, item)
  Triage_agent-->>Triage: item.md, Inspect_rounds, category, kind, replied, stateRoles
  Triage->>role_maintainer: Clarify: asks clarify
  role_maintainer-->>Triage: answers clarify
  Triage->>role_maintainer: Resolve: asks conflict
  role_maintainer-->>Triage: answers conflict
  Triage->>Triage_agent: Research (context.md, item.md, kind)
  Triage_agent-->>Triage: context.md, Research_rounds, implementedAt
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentState, implementedAt, kind, remark, replied)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, fleshOut, suggestedCategory, suggestedState
  Triage->>Triage_agent: Draft (comment.md, item.md, out-of-scope.md, agentBriefGuide, category, item, kind, note, outOfScopeGuide, targetState, why)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, Draft_rounds, kbPath
  Triage->>role_maintainer: AskWhy: asks reason
  role_maintainer-->>Triage: answers reason
  Triage->>role_maintainer: AskBrief: asks brief
  role_maintainer-->>Triage: answers brief
  Triage->>role_maintainer: Direct: asks direction
  role_maintainer-->>Triage: answers direction
  Triage->>Triage_agent: Verify (context.md, item.md, verification.md, item, kind)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, fleshOut, suggestedState
  Triage->>role_maintainer: Settle: asks outcome
  role_maintainer-->>Triage: answers outcome
  Triage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>Triage: answers confirm
  Triage->>Triage_agent: Question (context.md, grilling.md, item.md, answers, item, note)
  Triage_agent-->>Triage: grilling.md, Question_rounds, domainChanges, questions
  Triage->>Triage_agent: Post (comment.md, category, item, kbPath, targetState)
  Triage_agent-->>Triage: Post_rounds, categoryNow, closedNow, commentPosted, kbWritten, stateNow
  Triage->>role_maintainer: Answer: asks answers
  role_maintainer-->>Triage: answers answers
  Note over Triage: again: Show —picked→ Inspect
  Note over Triage: again: Inspect —notFound→ Clarify
  Note over Triage: again: Clarify —clarified→ Interpret
  Note over Triage: again: Resolve —resolved→ Roles
  Note over Triage: again: Draft —noComment→ Gate
  Note over Triage: again: AskWhy —explained→ Draft
  Note over Triage: again: AskBrief —briefWanted→ Draft
  Note over Triage: again: AskBrief —briefDeclined→ Gate
  Note over Triage: again: Direct —redo→ Recommend
  Note over Triage: again: Verify —confirmed→ Settle
  Note over Triage: again: Verify —notConfirmed→ Settle
  Note over Triage: again: Verify —insufficient→ Settle
  Note over Triage: again: Settle —settled→ Draft
  Note over Triage: again: Judge —unusual→ Confirm
  Note over Triage: again: Judge —clear→ Post
  Note over Triage: again: Question —grilled→ Settle
  Note over Triage: again: Answer —answered→ Question
  Note over Triage: again: Answer —grilled→ Settle
```
