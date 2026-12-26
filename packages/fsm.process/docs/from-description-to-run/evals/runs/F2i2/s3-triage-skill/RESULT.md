# RESULT

One process, `Triage`: 29 states, 26 table leaves, no trigger or handler code, 13 agent states, 12 ends. `check.sh --static`: ok with 9 warnings (explained below). 23 of 23 scripted paths PASS (12 generated, 11 by hand). The real agent's path PASS.

## Ends reached

| end | scripted paths | real agent |
| --- | --- | --- |
| `needsTriage` | partial-progress | |
| `needsInfo` | conflict-unusual | |
| `readyForAgent` | grilled-brief, override-brief, override-no-brief | real-grilled |
| `readyForHuman` | human-brief | |
| `wontfix` | picked-rejected, override-implemented | |
| `listed` | gen-listed-1 to 4 | |
| `notFound` | gen-notFound-1 to 3 | |
| `unmatched` | gen-unmatched | |
| `cancelled` | gen-cancelled-1, 2, override-stopped | |
| `unconfigured` | unconfigured | |
| `checkFailed` | gen-checkFailed-1, 2, unreadable-request | |
| `failed` | none: only an agent's crash leads there | |

`logs/check/summary.txt` has the paths, `logs/check/summary-claude-real-grilled.txt` the real run. `gen-listed-1` is AMBIGUOUS with `gen-listed-2` (both generated: advisory).

## Levels, restarts

- Two levels: 15 parts at level 1; 15 at level 2, in the composites `Attention` and `Grill` and in four groups inlined in the root (`Standing`, `CheckMove`, `ConfirmMove`, `Compose`).
- One restart, at the root (CONTRACTS.md, change log, round 1): the request and the tracker's settings, which the stubs did not declare. Converged: `$K diff` prints `STUBS none`, `contracts: unchanged`.
- In the change log, two lost reads (Grill, Compose) are the analysis not seeing optional files, not a change of the process.

## Checks run

Validate alone: 0; it runs inside every check. `check.sh`: 18 (10 static, 3 mapping, 3 full, 1 dry run, 1 real).

## Warnings left

- 7 READ BEFORE WRITE: `context.md`, `recommendation.md`, `questions`, `stateRoles`, `reporterReplied` are optional outputs, but the rule of the event that leads to each reader tests them, so they are there.
- 2 COMPOSITE OUTPUT on `Grill`'s `grilling.md`: both events of `Question` require the file, and `Answer` comes only after one of them.

## Not generated

46 ends, loops and branches (`logs/07-static-paths.txt`, last lines). The hand paths take every end among them, and the full check with the real path counts 18 of 18 decision branches taken. `--paths` was run before the last two rule guards (`Configured`, `ReadItem`); the 12 generated paths passed again after them.

No path at all takes: `failed` from any state, `checkFailed` other than of `Interpret`, `Mark` and `Gather`, and a decline of `ConfirmUnusual`. The static check proves their routes.

## Real agent

`real-grilled`: "Let's look at #42", a bug the maintainer has verified, grilled and marked ready for an agent. Ended `readyForAgent` in about two minutes, every check passing. The agent used the project's own label strings, put `triage: needed` on at the start, asked one round of questions, added a glossary term and an ADR, posted one comment starting with the disclaimer, and ended with exactly `kind: bug` and `ready: agent`; the issue stayed open.

- No agent was sent back by a check. The loop taken was the grilling: one round, then settled.
- Different from the stand-in: the maintainer's last note ("Keep the function's signature") conflicted with an answer given in the grilling (an optional argument). The brief states the conflict as an assumption for the maintainer to settle, instead of hiding it. `ready-for-agent` was applied all the same: nothing in the source sends a brief back.
- Not run by a real agent: `Discover`, `ListReady`, `Notes`, `Closing`. So closing an item and writing to `.out-of-scope/` were only played by stand-ins.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker | `tracker`, `trackerConfig`, `labels`, `pullRequests` | `fixtures/bin/gh` over `fixtures/.server/` |
| codebase, glossary, ADRs, `.out-of-scope/` | `repo` | `fixtures/repo` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | `guides` | `fixtures/docs`, written from what the source says of them; the project's own files replace them |

Narrowing: the prompts name the `gh` CLI. Another tracker needs its commands in `trackerConfig`.

## Decisions on ambiguous places

Answered by the process owner (`questions.json`; most are marked as assumptions there):

- An outcome may be decided without a verification; the brief then says "not verified". Grilling needs a confirmed verification.
- Unusual: leaving `ready-for-agent`, `ready-for-human` or `wontfix`, or leaving `needs-info` before the reporter replied; in an override also skipping `needs-triage`.
- `needs-triage` is put on an unlabeled item when its evaluation starts, so a cancelled evaluation leaves it there.
- The agent writes and posts the brief; an override posts the comment its state asks for.
- The two lists end the run.

Decided here:

- A request triage does not know ends on `unmatched`, a missing item on `notFound`; the source names neither.
- `needs-info` ends the run. The reporter's reply is read by the next run.
- An item in `needs-info` whose reporter replied goes to `needs-triage` before its evaluation.
- For an enhancement, "verify the claim" means confirming that the behaviour is missing; the source covers only bugs and PRs.
- Three calls per agent before `checkFailed`; two for `Mark` and `Apply`, whose second only re-reads.
- That questions to the reporter are specific is asked by the prompt; no rule judges it.
- Which of a mapping's labels is missing is told by the start's refusal; `unconfigured` is for no mapping at all.

## Sequence

```mermaid
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, itemRef, message, mode, requestedItem, requestedState, target
  Note over Triage: Attention
  Triage->>Triage_agent: Discover
  Triage_agent-->>Triage: Discover_rounds, items, message
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Triage->>Triage_agent: ListReady
  Triage_agent-->>Triage: ListReady_rounds, message, readyItems
  Triage->>Triage_agent: ReadItem (itemRef)
  Triage_agent-->>Triage: ReadItem_rounds, categoryRoles, currentCategory, fromState, itemKind, itemTitle, itemType, message, reporterReplied, stateRoles, title
  Triage->>role_maintainer: Settle: asks settle
  role_maintainer-->>Triage: answers settle
  Triage->>Triage_agent: Mark (itemRef, itemType)
  Triage_agent-->>Triage: Mark_rounds, fromState, markedRoles
  Triage->>Triage_agent: Gather (context.md, itemRef, itemType)
  Triage_agent-->>Triage: context.md, Gather_rounds, implementedAt, implementedIn, searched
  Triage->>role_maintainer: ConfirmMove: asks move
  role_maintainer-->>Triage: answers move
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, currentCategory, fromState, implementedAt)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recommended, recommendedCategory, suggestedCategory, suggestedState, verification
  Triage->>role_maintainer: AskBrief: asks brief
  role_maintainer-->>Triage: answers brief
  Triage->>role_maintainer: Direct: asks direction
  role_maintainer-->>Triage: answers direction
  Triage->>Triage_agent: Brief (comment.md, verification.md, category, itemRef, itemType, note, target)
  Triage_agent-->>Triage: comment.md, Brief_rounds, withComment
  Triage->>Triage_agent: Notes (comment.md, itemRef, note)
  Triage_agent-->>Triage: comment.md, Notes_rounds, reporterQuestions, withComment
  Triage->>Triage_agent: Closing (comment.md, out-of-scope.md, category, itemRef, note, why)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, Closing_rounds, kbPath, pointer, withComment
  Triage->>Triage_agent: Apply (comment.md, out-of-scope.md, category, itemRef, itemType, target, why, withComment)
  Triage_agent-->>Triage: Apply_rounds, closed, commentUrl, kbStored, message, rolesNow
  Triage->>Triage_agent: Verify (context.md, verification.md, itemRef, itemType, note)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, verdict, verification
  Note over Triage: Grill
  Triage->>Triage_agent: Question (context.md, grilling.md, answer, note, questions)
  Triage_agent-->>Triage: grilling.md, Question_rounds, answer, questions
  Triage->>role_maintainer: Answer: asks answers
  role_maintainer-->>Triage: answers answers
  Note over Triage: again: Answer —answered→ Question
  Triage->>role_maintainer: ConfirmUnusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Note over Triage: again: Verify —verified→ Direct
  Note over Triage: again: Grill —settled→ Direct
  Note over Triage: again: Grill —stopped→ Direct
  Note over Triage: again: ConfirmUnusual —sentBack→ Direct
```

The other "again" notes of `cli sequence` (joins into `ReadItem`, `Standing`, `Compose`, `Apply`) are left out.
