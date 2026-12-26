# CONTRACTS

## Level 1 (Triage)

`failed` and `checkFailed` are outcomes of every part with agent work (marked +F).

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Triage/Configured` | "The mapping should have been provided to you. If not, tell the user to run …" | param labels | `var:message` | `configured`, `unconfigured` | (check) |
| `Triage/Interpret` | "Interpret the request and act" | param request | `var:mode`, `var:itemRef`, `var:target`, `var:message` | `attention`, `ready`, `item`, `override`, `unmatched` +F | triage agent |
| `Triage/Attention` | "present three buckets, oldest first … Let the maintainer pick" | – | `var:itemRef`, `var:message` | `picked`, `listed` +F | triage agent, maintainer |
| `Triage/ListReady` | "What's ready for agents to pick up?" | – | `var:message` | `listed` +F | triage agent |
| `Triage/Standing` | "If state roles conflict, flag it and ask the maintainer before doing anything else"; "an unlabeled issue normally goes to needs-triage first" | `var:itemRef`, `var:mode` | `var:itemType`, `var:title`, `var:currentCategory`, `var:fromState`, `var:message` | `triage`, `move`, `notFound`, `cancelled` +F | triage agent, maintainer |
| `Triage/Gather` | "Gather context … Run two checks against the codebase" | `var:itemRef`, `var:itemType` | `file:/context.md`, `var:implementedAt` | `gathered` +F | triage agent |
| `Triage/Recommend` | "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `file:/context.md`, `var:implementedAt`, `var:currentCategory`, `var:fromState` | `file:/recommendation.md`, `var:recommendedCategory`, `var:recommended`, `var:verification` | `recommended` +F | triage agent |
| `Triage/Direct` | "Wait for direction" | `file:/recommendation.md`, `file:/verification.md`, `file:/grilling.md`, `var:itemRef`, `var:title`, `var:implementedAt`, `var:recommendedCategory`, `var:recommended`, `var:verification` | `var:category`, `var:target`, `var:why`, `var:note`, `var:withBrief`, `var:message` | `verify`, `grill`, `decided`, `cancelled` | maintainer |
| `Triage/Verify` | "check that the claim holds up … Report what happened" | `file:/context.md`, `var:itemRef`, `var:itemType`, `var:note` | `file:/verification.md`, `var:verification` | `verified` +F | triage agent |
| `Triage/Grill` | "grill it into shape a round of questions at a time" | `file:/context.md`, `file:/verification.md`, `var:note` | `file:/grilling.md` | `settled`, `stopped` +F | triage agent, maintainer |
| `Triage/CheckMove` | "flag transitions that look unusual and ask before proceeding" | `var:itemRef`, `var:fromState`, `var:target` | `var:message` | `usual`, `confirmed`, `sentBack`, `cancelled` | (decision), maintainer |
| `Triage/ConfirmMove` | "Confirm what you're about to do … ask whether they want to write an agent brief" | `var:itemRef`, `var:title`, `var:currentCategory`, `var:fromState`, `var:target` | `var:category`, `var:why`, `var:note`, `var:withBrief`, `var:message` | `confirmed`, `cancelled` | maintainer |
| `Triage/Compose` | "Apply the outcome" (what each comment holds) | `file:/context.md`, `file:/verification.md`, `file:/grilling.md`, `var:itemRef`, `var:itemType`, `var:category`, `var:target`, `var:why`, `var:note`, `var:withBrief` | `file:/comment.md`, `file:/out-of-scope.md`, `var:withComment` | `composed`, `roleOnly` +F | triage agent |
| `Triage/Apply` | "post …", "close the issue", "apply the role" | `file:/comment.md`, `file:/out-of-scope.md`, `var:itemRef`, `var:itemType`, `var:category`, `var:target`, `var:why`, `var:withComment` | `var:message` | `applied` +F | triage agent |
| `Triage/Result` | the five state roles | `var:target` | – | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` | (decision) |

## Level 2

Groups (their states share no cell of their own, so they sit in the root): `Triage/Standing`, `Triage/CheckMove`, `Triage/ConfirmMove`, `Triage/Compose`.

| part | source | reads | writes | outcomes | roles |
| --- | --- | --- | --- | --- | --- |
| `Triage/Attention/Discover` | "Query the issue tracker" | – | `var:items`, `var:message` | `gotItems`, `listed` +F | triage agent |
| `Triage/Attention/Pick` | "Let the maintainer pick" | `var:items`, `var:message` | `var:itemRef` | `picked`, `listed` | maintainer |
| `Triage/ReadItem` (Standing) | "Resolve a bare #42 to an issue or PR" | `var:itemRef` | `var:itemType`, `var:title`, `var:currentCategory`, `var:fromState`, `var:stateRoles`, `var:reporterReplied`, `var:message` | `found`, `notFound` +F | triage agent |
| `Triage/Standing` (Standing) | "If state roles conflict" | `var:mode`, `var:fromState`, `var:reporterReplied` | – | `conflict`, `enters`, `triage`, `move` | (decision) |
| `Triage/Settle` (Standing) | "flag it and ask the maintainer" | `var:itemRef`, `var:title`, `var:stateRoles` | `var:fromState`, `var:message` | `chosen`, `cancelled` | maintainer |
| `Triage/Mark` (Standing) | "normally goes to needs-triage first" | `var:itemRef`, `var:itemType` | `var:fromState` | `marked` +F | triage agent |
| `Triage/Grill/Question` | "a round of questions at a time" | `file:/context.md`, `file:/verification.md`, `var:note`, `var:answer` | `file:/grilling.md`, `var:questions`, `var:answer` | `asked`, `settled` +F | triage agent |
| `Triage/Grill/Answer` | the maintainer's side of a round | `var:questions` | `var:answer` | `answered`, `stopped` | maintainer |
| `Triage/ConfirmUnusual` (CheckMove) | "ask before proceeding" | `var:itemRef`, `var:fromState`, `var:target` | `var:message` | `confirmed`, `sentBack`, `cancelled` | maintainer |
| `Triage/AskBrief` (ConfirmMove) | "ask whether they want to write an agent brief" | `var:itemRef` | `var:withBrief` | `confirmed` | maintainer |
| `Triage/Compose` (Compose) | one comment per outcome | `var:target`, `var:note`, `var:withBrief` | `var:withComment` | `brief`, `notes`, `closing`, `progress`, `roleOnly` | (decision) |
| `Triage/Brief` (Compose) | "post an agent brief comment" | the three files, `var:itemRef`, `var:itemType`, `var:category`, `var:target`, `var:note` | `file:/comment.md`, `var:withComment` | `composed` +F | triage agent |
| `Triage/Notes` (Compose) | "post triage notes" | the three files, `var:itemRef`, `var:note` | `file:/comment.md`, `var:withComment` | `composed` +F | triage agent |
| `Triage/Closing` (Compose) | "the comment depending on why" | `file:/context.md`, `var:itemRef`, `var:category`, `var:why`, `var:note` | `file:/comment.md`, `file:/out-of-scope.md`, `var:withComment` | `composed` +F | triage agent |
| `Triage/Progress` (Compose) | "Optional comment if there's partial progress" | `var:note` | `file:/comment.md`, `var:withComment` | `composed` | (handler) |

## Owner's answers (`questions.json`)

1. An outcome may be decided without a verification; a brief for an unverified claim says so (prompt `Brief`). Grilling only after a confirmed verification.
2. The unusual transitions as read. The flag of an override is part of its one confirmation.
3. The agent writes and posts the brief.
4. An override posts the comment its state asks for; the reason or the questions are asked of the maintainer (`ConfirmMove` requires `note`).
5. `needs-triage` goes on an unlabeled item when its evaluation starts: inside `Standing` (state `Mark`), no contract changed.
6. 7. The lists end the run.

## Change log

| round | part | change | cause | owner, restart from |
| --- | --- | --- | --- | --- |
| – | `Triage/Grill` | - `var:itemRef` (before the first freeze, no restart) | context.md holds the item | `Triage`, level 1 |
| 1 | `Triage/Interpret` | + `param:request` | the real leaf reads the maintainer's words; the stub could not | `Triage`, level 1 |
| 1 | `Triage` (root) | + `inputs`: tracker, trackerConfig, labels, pullRequests, repo, guides | every agent acting outside needs them ("per the tracker config", "the actual label strings"); declared once at the root, not by each part | `Triage`, level 1 |
| 1 | `Triage/Grill`, `Triage/Compose` | - `file:/verification.md` (Grill), - `file:/context.md`, `file:/grilling.md` (Compose), in `contracts.json` only | the scope analysis does not count a file input with `"required": false`; the rows above still hold | `Triage`, level 1 |
