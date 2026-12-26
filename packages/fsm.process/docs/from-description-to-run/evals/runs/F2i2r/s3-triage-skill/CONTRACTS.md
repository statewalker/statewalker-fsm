# Contracts

Cells as `$K show` prints them. Parameters are read through `params.*`; `$K` does not list them as reads of a part (LOG.md, FRICTION), so the last column names them.

## Level 1 (IssueTriage)

| part | source | reads | writes | outcomes | roles; parameters |
| --- | --- | --- | --- | --- | --- |
| `IssueTriage/Setup` | "The mapping should have been provided to you. If not, tell the user to run …" | – | `var:message` | `configured`, `unconfigured` | (decision); labels |
| `IssueTriage/Interpret` | "Interpret the request and act" | – | `var:item`, `var:message`, `var:mode`, `var:query`, `var:targetState` | `listAsked`, `itemNamed`, `moveAsked`, `unmatched`, `failed`, `checkFailed` | triager; request |
| `IssueTriage/Browse` | "present three buckets, oldest first … Let the maintainer pick" | `var:query` | `var:item`, `var:message` | `picked`, `shown`, `failed`, `checkFailed` | triager, maintainer; tracker, labels, prsInScope, externalRule |
| `IssueTriage/ReadItem` | "Read the full issue or PR … Parse any prior triage notes" | `var:item` | `file:/item.md`, `var:stateRoles`, `var:categoryRoles`, `var:reporter`, `var:reporterReplied`, `var:established`, `var:openQuestions`, `var:message` | `itemRead`, `notFound`, `failed`, `checkFailed` | triager; tracker, labels |
| `IssueTriage/Sort` | "If state roles conflict, flag it"; "Quick state override" | `var:mode`, `var:stateRoles`, `var:categoryRoles` | `var:currentState`, `var:category` | `conflict`, `evaluate`, `move` | (decision) |
| `IssueTriage/AskRole` | "ask the maintainer before doing anything else" | `var:item` | `var:stateRoles`, `var:message` | `roleChosen`, `cancelled` | maintainer |
| `IssueTriage/Assess` | "Explore the codebase … Run two checks"; "your category and state recommendation with reasoning" | `file:/item.md`, `var:item`, `var:established`, `var:openQuestions` | `file:/context.md`, `file:/recommendation.md`, `var:suggestedCategory`, `var:suggestedState`, `var:wontfixWhy` | `recommended`, `failed`, `checkFailed` | triager; codebase |
| `IssueTriage/Decide` | "Tell the maintainer … Wait for direction"; "Report what happened" | `file:/recommendation.md`, `file:/verification.md`, `var:item`, `var:established`, `var:openQuestions`, `var:suggestedCategory`, `var:suggestedState`, `var:verdict` | `var:targetState`, `var:category`, `var:wontfixWhy`, `var:note`, `var:message` | `verify`, `grill`, `directed`, `cancelled` | maintainer |
| `IssueTriage/Verify` | "Before any grilling, check that the claim holds up" | `file:/item.md`, `file:/context.md`, `var:item` | `file:/verification.md`, `var:verdict` | `verified`, `failed`, `checkFailed` | triager; tracker, codebase |
| `IssueTriage/Grilling` | "grill it into shape a round of questions at a time …" | `file:/item.md`, `file:/context.md`, `file:/verification.md`, `var:item` | `file:/GLOSSARY.md`, `file:/docs/adr/*.md`, `var:established`, `var:openQuestions` | `grilled`, `failed`, `checkFailed` | triager, maintainer; codebase |
| `IssueTriage/Confirmation` | "flag transitions that look unusual and ask"; "Confirm what you're about to do"; "ask whether they want to write an agent brief" | `var:mode`, `var:item`, `var:currentState`, `var:targetState`, `var:reporterReplied` | `var:category`, `var:wontfixWhy`, `var:writeBrief`, `var:note`, `var:message` | `goAhead`, `reconsider`, `cancelled` | maintainer |
| `IssueTriage/Apply` | "Apply the outcome" | `file:/item.md`, `file:/context.md`, `file:/verification.md`, `var:item`, `var:targetState`, `var:category`, `var:reporter`, `var:established`, `var:openQuestions`, `var:wontfixWhy`, `var:writeBrief`, `var:note` | `file:/comment.md`, `file:/.out-of-scope/*.md`, `var:message` | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`, `failed`, `checkFailed` | triager; tracker, labels, codebase, agentBriefDoc, outOfScopeDoc |

## Level 2

Every part of several acts became a group (D5: its states' contract is more than twice what they share). Failures (`failed`, `checkFailed`) of the triager's states are left out of the outcomes here. Parameters as `$K` lists them once a state declares them.

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Browse`: `List` | "present three buckets" | `var:query`, `param:externalRule`, `param:labels`, `param:prsInScope`, `param:tracker` | `var:found`, `var:message` | `listed`, `shown` | triager |
| `Browse`: `Pick` | "Let the maintainer pick" | `var:found`, `var:message` | `var:item` | `picked`, `shown` | maintainer |
| `Assess`: `Explore` | "Run two checks" | `file:/item.md`, `var:item`, `param:codebase` | `file:/context.md`, `var:implementedAt` | `explored` | triager |
| `Assess`: `Recommend` | "your category and state recommendation" | `file:/item.md`, `file:/context.md`, `var:item`, `var:established`, `var:openQuestions`, `var:implementedAt` | `file:/recommendation.md`, `var:suggestedCategory`, `var:suggestedState`, `var:wontfixWhy` | `recommended` | triager |
| `Grilling`: `Grill` | "grill it into shape a round of questions at a time" | `file:/item.md`, `file:/context.md`, `file:/verification.md`, `var:item`, `var:answers`, `param:codebase` | `file:/GLOSSARY.md`, `file:/docs/adr/*.md`, `var:established`, `var:openQuestions`, `var:questions` | `asking`, `grilled` | triager |
| `Grilling`: `Answer` | "a round of questions" | `var:item`, `var:questions` | `var:answers` | `answered`, `grilled` | maintainer |
| `Confirmation`: `Judge` | "flag transitions that look unusual" | `var:mode`, `var:currentState`, `var:targetState`, `var:reporterReplied` | `var:flag`, `var:writeBrief` | `direct`, `unusual`, `goAhead` | (decision) |
| `Confirmation`: `Confirm` | "Confirm what you're about to do" | `var:mode`, `var:item`, `var:currentState`, `var:targetState`, `var:flag` | `var:category`, `var:wontfixWhy`, `var:note`, `var:writeBrief`, `var:message` | `askBrief`, `goAhead`, `reconsider`, `cancelled` | maintainer |
| `Confirmation`: `OfferBrief` | "ask whether they want to write an agent brief" | `var:item` | `var:writeBrief` | `goAhead` | maintainer |
| `Apply`: `Choose` | (engine) | `var:targetState`, `var:writeBrief`, `var:established` | – | `noComment`, `toBrief`, `toNotes`, `toClosing` | (decision) |
| `Apply`: `Brief` | "post an agent brief comment" | `file:/item.md`, `file:/verification.md`, `var:item`, `var:targetState`, `var:category`, `var:established`, `var:note`, `param:agentBriefDoc`, `param:codebase` | `file:/comment.md` | `briefed` | triager |
| `Apply`: `Notes` | "post triage notes" | `file:/item.md`, `var:item`, `var:targetState`, `var:reporter`, `var:established`, `var:openQuestions`, `var:note` | `file:/comment.md` | `noted` | triager |
| `Apply`: `Closing` | "the comment depending on why" | `file:/item.md`, `var:item`, `var:category`, `var:wontfixWhy`, `var:note`, `param:codebase`, `param:outOfScopeDoc` | `file:/comment.md`, `var:kbTopic`, `var:kbEntry` | `explained`, `rejectionToKeep` | triager |
| `Apply`: `KeepRejection` | "write to `.out-of-scope/`" | `var:kbTopic`, `var:kbEntry` | `file:/.out-of-scope/*.md` | `kept` | (handler) |
| `Apply`: `Post` | "post … close … apply the role" | `file:/comment.md`, `var:item`, `var:targetState`, `var:category`, `param:labels`, `param:tracker` | `var:message` | `posted` | triager |
| `Apply`: `Landed` | (engine) | `var:targetState` | – | the five states | (decision) |

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| 1 | `Interpret`, `Browse`, `ReadItem`, `Assess`, `Verify`, `Grilling`, `Apply` | + the parameters each reads (`param:*`) | an agent state declares the parameters its prompt names; the stubs read them in a form text, which `$K` does not count | `IssueTriage`, level 1 |
| 1 | `Apply` | – `file:/context.md` | a direct move has no context ("Skip grilling"): the input is optional, and `$K` lists no optional file input | `IssueTriage`, level 1 |

The owner's answers (questions.json) shaped: the reading of "unusual" (1), step 5's comments on a direct move and the cell `note`, asked rather than made up (2), `Decide` offering `directed` before `verify` (3), the outcome `reconsider` (4).
