# CONTRACTS

Reads and writes as `$K show` prints them for the final chart. Parameters are not listed: `$K` exempts them. `failed` and `checkFailed` leave every agent part through the root's wildcard transitions, so they show only in the ends of `Triage` (and in `Survey`, whose parent is `Show`).

## Level 0

| part | source | parameters | ends |
| --- | --- | --- | --- |
| `Triage` | "Move issues on the project issue tracker through a small state machine of triage roles" | `request`, `repo`, `trackerConfig`, `prsInScope`, `labels`, `agentBriefGuide`, `outOfScopeGuide` | `listed`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `implemented`, `rejected`, `cancelled`, `unconfigured`, `checkFailed`, `failed` |

## Level 1 (Triage)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Triage/Setup` | "The mapping should have been provided to you" | – | – | `configured`, `unconfigured` | (check) |
| `Triage/Understand` (group: `Interpret`, `Clarify`) | "Interpret the request and act" | `var:clarification` (inside) | `var:item`, `var:override`, `var:targetState`, `var:view`, `var:why`, `var:clarification` (inside) | `showAsked`, `itemNamed`, `cancelled` | maintainer, triager |
| `Triage/Show` | "Show what needs attention" | `var:view` | `var:item` | `picked`, `listed` | triager, maintainer |
| `Triage/Look` (group: `Inspect`, `Roles`, `Resolve`) | "Read the full issue or PR"; "If state roles conflict…" | `var:item`, `var:override`; inside: `file:/item.md`, `var:stateRoles` | `file:/item.md`, `var:category`, `var:currentState`, `var:kind`, `var:replied`; inside: `var:stateRoles` | `evaluating`, `overriding`, `notFound`, `cancelled` | triager, maintainer |
| `Triage/Assess` (group: `Research`, `Recommend`, `Direct`) | "Gather context", "Recommend", "Wait for direction" | `file:/item.md`, `var:currentState`, `var:item`, `var:kind`, `var:replied`; inside: `file:/context.md`, `file:/recommendation.md`, `var:implementedAt`, `var:remark` | `file:/context.md`, `var:fleshOut`, `var:suggestedCategory`, `var:suggestedState`; inside: `file:/recommendation.md`, `var:implementedAt`, `var:remark` | `verifyAsked`, `settleAsked`, `cancelled` | triager, maintainer |
| `Triage/Verify` | "Verify the claim" | `file:/context.md`, `file:/item.md`, `file:/verification.md` (its own), `var:item`, `var:kind` | `file:/verification.md`, `var:fleshOut`, `var:suggestedState` | `confirmed`, `notConfirmed`, `insufficient` | triager |
| `Triage/Settle` | "Grill (if needed)"; "Apply the outcome" | `file:/context.md`, `file:/grilling.md`, `file:/verification.md`, `var:fleshOut`, `var:item`, `var:suggestedCategory`, `var:suggestedState` | `var:category`, `var:note`, `var:targetState`, `var:why` | `settled`, `grillAsked`, `cancelled` | maintainer |
| `Triage/Grill` (group: `Question`, `Answer`) | "grill it into shape a round of questions at a time" | `file:/context.md`, `file:/item.md`, `var:item`, `var:note`; inside: `file:/grilling.md`, `var:answers`, `var:questions` | `file:/grilling.md`; inside: `var:answers`, `var:questions` | `grilled` | triager, maintainer |
| `Triage/Apply` (group: `Weigh`, `AskWhy`, `AskBrief`, `Draft`, `Gate`, `Judge`, `Confirm`, `Post`, `Finish`) | "Apply the outcome"; "Quick state override" | `file:/item.md`, `var:category`, `var:currentState`, `var:item`, `var:kind`, `var:note`, `var:override`, `var:replied`, `var:targetState`, `var:why`; inside: `file:/comment.md`, `file:/out-of-scope.md`, `var:flag`, `var:kbPath` | `var:category`, `var:note`, `var:why`; inside: `file:/comment.md`, `file:/out-of-scope.md`, `var:flag`, `var:kbPath` | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `implemented`, `rejected`, `cancelled` | triager, maintainer |

`Draft` and `Question` also read `context.md`, `verification.md` or `grilling.md` as optional files, which `$K` does not list.

## Level 2 (inside the parts)

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Triage/Interpret` | "Interpret the request" | `var:clarification` | `var:item`, `var:override`, `var:targetState`, `var:view`, `var:why` | `showAsked`, `itemNamed`, `unclear` | maintainer, triager |
| `Triage/Clarify` | (engine) | – | `var:clarification` | `clarified`, `cancelled` | maintainer |
| `Triage/Show/Survey` | "present three buckets, oldest first" | `var:view`, `file:/listing.md` (its own) | `file:/listing.md`, `var:items` | `waiting`, `listed`, `checkFailed` | triager |
| `Triage/Show/Pick` | "Let the maintainer pick" | `file:/listing.md`, `var:items` | `var:item` | `picked`, `listed` | maintainer |
| `Triage/Inspect` | "Read the full issue or PR" | `var:item`, `file:/item.md` (its own) | `file:/item.md`, `var:category`, `var:kind`, `var:replied`, `var:stateRoles` | `read`, `notFound` | triager |
| `Triage/Roles` | "If state roles conflict, flag it" | `var:override`, `var:stateRoles` | `var:currentState` | `conflicting`, `evaluating`, `overriding` | (decision) |
| `Triage/Resolve` | "ask the maintainer before doing anything else" | `var:item`, `var:stateRoles` | `var:stateRoles` | `resolved`, `cancelled` | maintainer |
| `Triage/Research` | "redundancy", "prior rejection" | `file:/item.md`, `var:kind`, `file:/context.md` (its own) | `file:/context.md`, `var:implementedAt` | `researched` | triager |
| `Triage/Recommend` | "Recommend" | `file:/context.md`, `file:/item.md`, `var:currentState`, `var:implementedAt`, `var:kind`, `var:remark`, `var:replied`, `file:/recommendation.md` (its own) | `file:/recommendation.md`, `var:fleshOut`, `var:suggestedCategory`, `var:suggestedState` | `recommended` | triager |
| `Triage/Direct` | "Wait for direction" | `file:/recommendation.md`, `var:item` | `var:remark` | `verifyAsked`, `settleAsked`, `redo`, `cancelled` | maintainer |
| `Triage/Question` | "a round of questions at a time" | `file:/context.md`, `file:/item.md`, `var:answers`, `var:item`, `var:note`, `file:/grilling.md` (its own) | `file:/grilling.md`, `var:questions` | `asking`, `grilled` | triager |
| `Triage/Answer` | the same | `var:questions` | `var:answers` | `answered`, `grilled` | maintainer |
| `Triage/Weigh` | "the comment depending on *why*"; "ask whether they want to write an agent brief" | `var:targetState`, `var:why` | – | `whyUnknown`, `briefOffered`, `drafting` | (decision) |
| `Triage/AskWhy` | "depending on *why*" | `var:category`, `var:item` | `var:category`, `var:note`, `var:why` | `explained`, `cancelled` | maintainer |
| `Triage/AskBrief` | "ask whether they want to write an agent brief" | `var:item` | – | `briefWanted`, `briefDeclined` | maintainer |
| `Triage/Draft` | "Apply the outcome", the templates | `file:/item.md`, `var:category`, `var:item`, `var:kind`, `var:note`, `var:targetState`, `var:why`, `file:/comment.md` and `file:/out-of-scope.md` (its own) | `file:/comment.md`, `file:/out-of-scope.md`, `var:kbPath` | `drafted`, `noComment` | triager |
| `Triage/Gate` | "Confirm what you're about to do"; "flag transitions that look unusual" | `var:currentState`, `var:override`, `var:replied`, `var:targetState` | `var:flag` | `ordered`, `evaluated` | (decision) |
| `Triage/Judge` | "flag transitions that look unusual and ask before proceeding" | `var:currentState`, `var:replied`, `var:targetState` | `var:flag` | `unusual`, `clear` | (decision) |
| `Triage/Confirm` | "Confirm what you're about to do" | `file:/comment.md`, `file:/out-of-scope.md`, `var:category`, `var:currentState`, `var:flag`, `var:item`, `var:kbPath`, `var:targetState` | – | `confirmed`, `cancelled` | maintainer |
| `Triage/Post` | "post…", "close the issue", "write to `.out-of-scope/`" | `file:/comment.md`, `var:category`, `var:item`, `var:kbPath`, `var:targetState` | – | `applied` | triager |
| `Triage/Finish` | (engine) | `var:targetState`, `var:why` | – | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `implemented`, `rejected` | (decision) |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Triage` | + end `checkFailed` | a check failing to its bound (agents.md); could not be drawn while every part was a stub (`END UNREACHED`) | `Triage`, level 1 |
| 1 | `Triage/Understand`, `Look`, `Assess`, `Grill`, `Apply` | + the cells their own states share, as reads and writes | not the source: `$K` counts a group's inside cells, scoped at the root, as crossing its border | `Triage`, level 1 |
| 1 | `Triage/Verify` | + read of `file:/verification.md` | not the source: its rule checks the file it writes | `Triage`, level 1 |
| 2 | `Triage/Look`, `Grill`, `Inspect`, `Research`, `Recommend`, `Question`, `Draft`, `Post`, `Show/Survey` | + read of files their own rules check | the same | `Triage`, level 1 (`Survey`: `Show`) |
| 2 | `Triage/Show/Survey` | + outcome `checkFailed` | its bounded check, routed in its own parent | `Triage/Show`, level 2 |
| 2 | `Triage/Question` | − read of `var:questions` | `answers` carries the round's questions with their answers | `Triage`, level 1 |
| 2 | `Triage/Confirm` | + read of `var:kbPath` | "write to `.out-of-scope/`": the confirmation names the entry (owner, question 3) | `Triage`, level 1 |
| 3 | `Triage/Gate` | outcomes `ordered`, `evaluated`; `unusual` and `clear` moved to a new part, `Judge` | "Quick state override": an order is always confirmed; the path generator found no inputs for the routes the single decision allowed | `Triage`, level 1 |
| 3 | `Triage/Weigh` | − read of `var:override`; only ordered states enter it, `Settle` and `AskWhy` go to `Draft` | "ask whether they want to write an agent brief" stands under "Quick state override" | `Triage`, level 1 |
