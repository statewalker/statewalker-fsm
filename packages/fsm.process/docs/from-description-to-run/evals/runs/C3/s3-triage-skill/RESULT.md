# RESULT: Triage

The Reviewer accepted the library, with four minor findings that are still open. The last check found no hard fault and no `validate --strict` warning; 19 of its 24 generated smoke paths pass, and the five others are explained under "Findings left".

The Designer ran the check script four times, each including one validate run. The run's Check stage then ran it again on the final library.

## Processes

One process, `Triage`. It spawns nothing. One run handles one request of the maintainer: it shows a list, or takes one issue or PR to one outcome.

| part | purpose | states |
| --- | --- | --- |
| root, start | check the label mapping, then decide what happens to the item | `CheckSetup`, `TellSetup`, `RouteItem`, `ResolveConflict`, `MarkInTriage`, `ConfirmMove` |
| `Request` | work out what is asked; list items, or read one | `InterpretRequest`, `ClarifyRequest`, `ListItems`, `PickItem`, `ReadItem` |
| `Evaluate` | gather context, recommend, verify, grill, settle the outcome | `GatherContext`, `Recommend`, `GiveDirection`, `VerifyClaim`, `DecideOutcome`, `AskRound`, `AnswerRound`, `CheckTransition`, `ConfirmUnusual` |
| root, end | write the comment and apply the outcome | `WriteComment`, `ApplyOutcome`, `ApplyRole` |

Ends:
- Outcomes: `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`.
- No outcome: `listed`, `leftUnchanged`, `leftWithoutOutcome`, `setupMissing`.
- A step failed: `failed`, `timedOut`, `checkFailed`.

## Owner answers

| id | answer that held | honoured by |
| --- | --- | --- |
| `q1` | The maintainer decides after verification, on the triager's proposal: grill or pick an outcome; asked again after grilling. | `VerifyClaim` and both exits of the grilling lead to `DecideOutcome` |
| `q2` | A direct move waits for one yes, without reopening the decision. For `ready-for-agent` it also asks about the brief; the role is applied either way. Declining changes nothing. | `ConfirmMove`: `moveConfirmed`, `moveWithoutComment`, `leftUnchanged` |
| `q3` | No maximum of grilling rounds. It ends when nothing that matters is left to ask or the maintainer stops it; what was resolved is kept. | the loop `AskRound`, `AnswerRound` (`shaped`, `grillingStopped`); `grilling.md`, read by `WriteComment` |
| `q4` | `needs-triage` is applied when triage starts on an unlabeled item, or on a `needs-info` item with a reply. Listing changes nothing, a quick override goes straight to its target, a conflict is asked about first. | the rule order of `RouteItem`; `MarkInTriage` |
| `q5` | Nobody approves the comment's text; it must start with the disclaimer. | `WriteComment` leads straight to `ApplyOutcome`; its rule checks the first line |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "it's an already-implemented `wontfix` (step 5)" against "Wait for direction" | It is recommended; the maintainer's choice at `GiveDirection` goes straight to step 5. |
| "an unlabeled issue normally goes to `needs-triage` first" against "apply the role directly" | A quick override goes straight to its target, flagged as unusual in `ConfirmMove`. |
| "flag transitions that look unusual and ask" against "trust them" | On a direct move, one confirmation carries both. |
| "Before any grilling, check that the claim holds up", when an unverified outcome was not confirmed | Choosing `grill` at `DecideOutcome` goes to `VerifyClaim` first, then the maintainer is asked again. |
| what "look unusual" means | Any change from `needs-info` without a reply, `ready-for-agent`, `ready-for-human` or `wontfix` to another role; also a direct move of an unlabeled item to anything but `needs-triage`. |
| "The maintainer can override at any time" | At each of the maintainer's own steps; running agent work is not interrupted. |
| how to verify an enhancement | Confirm in the code that what it asks for is missing. |
| who answers the grilling | The maintainer; questions for the reporter go through `needs-info`. |
| which comment a direct move gets | `ready-for-human`, `needs-info` and `wontfix` get their step 5 comment; the agent brief is optional; `needs-triage` gets one only when a note is given. |
| category on a direct move | Asked for when the item does not carry exactly one. |
| two category roles | Not a conflict to ask about; the chosen category replaces them. |
| a conflict resolved, then the run stopped | The conflict stays in the tracker: the chosen role is written only by `MarkInTriage`, `ApplyOutcome` or `ApplyRole`. |
| `wontfix` on a PR | The PR is closed too. |
| an item moved out of `wontfix` | It is not reopened: the source does not say so. |
| the reporter's reply | Not waited for: `needsInfo` ends the run, and a new run picks the item up. |
| how many items a run takes | One. |
| running a PR's code | In a scratch copy, so the maintainer's working copy stays as it is. |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker and its config | `trackerConfig` | `fixtures/docs/issue-tracker.md`; `fixtures/bin/gh`, a small stand-in for the `gh` CLI |
| the tracker's label names | `labelMapping` | given in `processes/cases.json`; the labels differ from the canonical names |
| codebase with `GLOSSARY.md`, ADRs and `.out-of-scope/` | `repo` | `fixtures/repos/shop`; `fixtures/setup.sh` makes it a git repository with two PR branches |
| AGENT-BRIEF.md | `agentBriefGuide` | `fixtures/docs/AGENT-BRIEF.md` |
| OUT-OF-SCOPE.md | `outOfScopeGuide` | `fixtures/docs/OUT-OF-SCOPE.md` |

The two guides did not come with the source. Their fakes are short texts written for the tests: give the real guides in use. The skills "grilling" and "domain-modeling" have no fake; `AskRound`'s prompt says how to work without them.

## Departures

No route had to change to fit the tables. Some rules are carried by a prompt only, because no table can judge them:
- Questions are never asked again, and are "specific and actionable".
- Redundancy is searched "by domain concept"; the rule checks only that places searched are listed.
- Which PRs are external, and which reporters have been active since the last notes.
- The agent brief follows its guide and holds the verification result.

The tracker's state is checked through what the agent reads back and returns (labels, comment address, closed or not), not by the process itself.

Differences from the Analyst's model:
- `RouteComment` is replaced by two events of `ConfirmMove`.
- `ApplyRole` is added for outcomes without a comment.
- `DecideOutcome` can also send the item to `VerifyClaim`.
- `checkFailed` is an added end: an agent's output failed its check three times (twice for the states that change the tracker).

## Findings left

Open, from the review (all minor):
- **Items with only a category label are not listed.** `ListItems`' prompt defines the unlabeled bucket as "no triage role at all", so an open item with `bug` or `enhancement` but no state role appears in no attention bucket. Fix: put every open item without a state role in that bucket, unless it already had triage notes.
- **`nothingToAdd` is not played.** Fix: a `WriteComment` stand-in row for the path `smoke-Triage-needsTriage`.
- **`setupMissing` and `readyForHuman` are not played** by any smoke path; rule cases cover their rules.
- **The two data-flow lines below still stand in the check**, although the Reviewer accepted the contest. Fix for a clean check: mark both inputs `"required": false`.

Contested, from the check:
- **`AskRound` requires `grillAdvice` and `verification.md`** (two lines): no real route reaches it without them. `grillAsked` needs `verdict`, which `VerifyClaim` writes together with both.
- **`smoke-Triage-leftUnchanged-3`**: expects a conflict again after it was resolved; `resolved` sets the current role, so it cannot recur.
- **`smoke-Triage-leftWithoutOutcome-2`**: answers an approval with an empty decision, which the form refuses.
- **`smoke-Triage-needsTriage`**: expects no comment, but its move carries a note for one.
- **`smoke-Triage-readyForAgent-4`**: expects the same change of role to be unusual twice, then usual.
- **`smoke-Triage-setupMissing`**: starts with a complete label mapping, so the setup is rightly found.

## Untested

- **Real agents**: no run used one. The stand-ins show the routes, not the quality of recommendations, verifications, questions or comments.
- **Real outside systems**: no run touched a real tracker or codebase. The smoke paths do not call the fake `gh` either; a few of its commands were tried by hand.
- **Not played by a passing smoke path**, covered by rule cases only:
  - `MarkInTriage`, so the start of triage on an unlabeled item or after a reply (`q4`);
  - a resolved conflict going on to triage or a move;
  - the "ready for agents" list;
  - `nothingToAdd`, and the ends `setupMissing` and `readyForHuman`;
  - agent output sent back by its check, and the ends `checkFailed`, `failed` and `timedOut`.
- **Partial effects**: if `ApplyOutcome` fails midway, the tracker or `.out-of-scope/` may hold part of the outcome. No path tests this.
- **Stand-ins keyed on path names**: every smoke path starts with the same request, so rows of `InterpretRequest`, one of `ListItems` and one of `AskRound` (which now matches no path) use the path's name. If the paths are renumbered, these rows must follow.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Triage 80 pairs, 37 covering routes)
cases: ok (23 table leaves, 27852 cases, 57 from cases.json)
paths-needed: 28 crossings, 15 no path checks
dataflow: 2 finding(s) (67 required reads checked on every route)
covering routes of Triage (37; 24 smoke paths):
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:grillAsked → Evaluate/AskRound:questionsAsked → Evaluate/AnswerRound:answered → Evaluate/AskRound:shaped → Evaluate/DecideOutcome:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:listAsked → Request/ListItems:itemsListed → Request/PickItem:picked → Request/ReadItem:itemNotFound → Request/ClarifyRequest:clarified → Request/InterpretRequest:listAsked → Request/ListItems:itemsListed → Request/PickItem:listed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:revise → WriteComment:written → ApplyOutcome:readyForAgent
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:evaluationStarts → MarkInTriage:revise → MarkInTriage:marked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:outcomeChosen → Evaluate/CheckTransition:unusual → Evaluate/ConfirmUnusual:reask → Evaluate/ConfirmUnusual:notConfirmed → Evaluate/DecideOutcome:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:revise → Request/InterpretRequest:unclear → Request/ClarifyRequest:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:revise → Request/ReadItem:itemRead → RouteItem:rolesConflict → ResolveConflict:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveWithoutComment → ApplyRole:revise → ApplyRole:needsTriage
  CheckSetup:mappingMissing → TellSetup:setupMissing
  CheckSetup:mappingGiven → Request/InterpretRequest:listAsked → Request/ListItems:revise → Request/ListItems:revise → Request/ListItems:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:reask → ConfirmMove:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:revise → Evaluate/GatherContext:revise → Evaluate/GatherContext:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:revise → Evaluate/Recommend:revise → Evaluate/Recommend:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:written → ApplyOutcome:revise → ApplyOutcome:readyForHuman
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:outcomeChosen → Evaluate/CheckTransition:usual → WriteComment:written → ApplyOutcome:readyForAgent
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:revise → Evaluate/VerifyClaim:revise → Evaluate/VerifyClaim:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:grillAsked → Evaluate/AskRound:questionsAsked → Evaluate/AnswerRound:reask → Evaluate/AnswerRound:grillingStopped → Evaluate/DecideOutcome:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:grillAsked → Evaluate/AskRound:revise → Evaluate/AskRound:revise → Evaluate/AskRound:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:unclear → Request/ClarifyRequest:reask → Request/ClarifyRequest:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:revise → Request/InterpretRequest:revise → Request/InterpretRequest:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:listAsked → Request/ListItems:itemsListed → Request/PickItem:reask → Request/PickItem:listed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:evaluationStarts → MarkInTriage:revise → MarkInTriage:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:revise → Request/ReadItem:revise → Request/ReadItem:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:rolesConflict → ResolveConflict:resolved → RouteItem:rolesConflict → ResolveConflict:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:rolesConflict → ResolveConflict:reask → ResolveConflict:leftUnchanged
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:nothingToAdd → ApplyRole:needsTriage
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveWithoutComment → ApplyRole:readyForAgent
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:written → ApplyOutcome:needsInfo
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:written → ApplyOutcome:wontfix
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:written → ApplyOutcome:needsTriage
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:revise → WriteComment:revise → WriteComment:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveWithoutComment → ApplyRole:revise → ApplyRole:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:reask → Evaluate/GiveDirection:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:moveAsked → ConfirmMove:moveConfirmed → WriteComment:written → ApplyOutcome:revise → ApplyOutcome:checkFailed
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:verifyAsked → Evaluate/VerifyClaim:verified → Evaluate/DecideOutcome:reask → Evaluate/DecideOutcome:leftWithoutOutcome
  CheckSetup:mappingGiven → Request/InterpretRequest:itemNamed → Request/ReadItem:itemRead → RouteItem:triageAsked → Evaluate/GatherContext:contextGathered → Evaluate/Recommend:recommended → Evaluate/GiveDirection:outcomeChosen → Evaluate/CheckTransition:unusual → Evaluate/ConfirmUnusual:confirmed → WriteComment:written → ApplyOutcome:readyForAgent
rule cases (one per leaf and event):
  Triage/CheckSetup:mappingGiven ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/CheckSetup:mappingMissing ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/TellSetup:setupMissing ← setup answered {"decision":"approve"}
  Triage/InterpretRequest:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/InterpretRequest:itemNamed ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/InterpretRequest:listAsked ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/InterpretRequest:unclear ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ClarifyRequest:clarified ← clarify answered {"answer":"Show me the list again."}
  Triage/ClarifyRequest:leftUnchanged ← clarify declined
  Triage/ClarifyRequest:reask ← clarify answered {"answer":"  "}
  Triage/ListItems:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ListItems:itemsListed ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/PickItem:listed ← pick answered {}
  Triage/PickItem:reask ← pick answered {"item":"#7"}
  Triage/PickItem:picked ← pick answered {"item":"#42"}
  Triage/ReadItem:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ReadItem:itemNotFound ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ReadItem:itemRead ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/RouteItem:evaluationStarts ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/RouteItem:rolesConflict ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/RouteItem:triageAsked ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/RouteItem:moveAsked ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ResolveConflict:reask ← conflict answered {"role":"wontfix"}
  Triage/ResolveConflict:leftUnchanged ← conflict declined
  Triage/ResolveConflict:resolved ← conflict answered {"role":"ready-for-agent"}
  Triage/MarkInTriage:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/MarkInTriage:marked ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-4/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ConfirmMove:moveConfirmed ← move answered {"proceed":true,"category":"enhancement","writeBrief":true,"wontfixReason":"rejected","note":"Keep the list to one line per order."}
  Triage/ConfirmMove:leftUnchanged ← move answered {"proceed":false}
  Triage/ConfirmMove:reask ← move answered {"proceed":true,"category":"enhancement"}
  Triage/ConfirmMove:moveWithoutComment ← move answered {"proceed":true,"writeBrief":false}
  Triage/GatherContext:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/GatherContext:contextGathered ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/Recommend:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/Recommend:recommended ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/GiveDirection:verifyAsked ← direction answered {"choice":"verify","category":"enhancement","direction":"Check that nothing exports orders today."}
  Triage/GiveDirection:leftWithoutOutcome ← direction declined
  Triage/GiveDirection:outcomeChosen ← direction answered {"choice":"ready-for-agent","category":"enhancement","direction":"Export id, customer and total, for the orders the list shows."}
  Triage/VerifyClaim:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/VerifyClaim:verified ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/DecideOutcome:verifyAsked ← decide answered {"choice":"verify","category":"bug"}
  Triage/DecideOutcome:leftWithoutOutcome ← decide declined
  Triage/DecideOutcome:outcomeChosen ← decide answered {"choice":"ready-for-agent","category":"enhancement","note":"Keep it to the columns the list shows."}
  Triage/DecideOutcome:grillAsked ← decide answered {"choice":"grill","category":"enhancement"}
  Triage/AskRound:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/AskRound:questionsAsked ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/AskRound:shaped ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/AnswerRound:answered ← round answered {"answers":"The columns the list shows: id, customer and total.\nOnly the orders the list shows, after the search."}
  Triage/AnswerRound:grillingStopped ← round declined
  Triage/AnswerRound:reask ← round answered {"answers":"  "}
  Triage/CheckTransition:usual ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/CheckTransition:unusual ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ConfirmUnusual:reask ← unusual answered {"decision":""}
  Triage/ConfirmUnusual:notConfirmed ← unusual answered {"decision":"reject"}
  Triage/ConfirmUnusual:confirmed ← unusual answered {"decision":"approve"}
  Triage/WriteComment:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/WriteComment:written ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/WriteComment:nothingToAdd ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ApplyRole:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ApplyRole:readyForAgent ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyRole:needsTriage ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyOutcome:revise ← {"request":"Let's look at #42","repo":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3/s3-triage-skill/work/.home/smoke-Triage-leftUnchanged-2/world/repos/shop","trackerConfig":"/tmp/claude-0/s/123476
  Triage/ApplyOutcome:readyForAgent ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyOutcome:readyForHuman ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyOutcome:needsInfo ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyOutcome:wontfix ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
  Triage/ApplyOutcome:needsTriage ← {"request":"Let's look at #42","repo":"$FIXTURES/repos/shop","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"kind/bug","enhancement":"kind/enhancement","needs-triage":"status/
smoke: 24 path(s) generated: smoke-Triage-leftWithoutOutcome, smoke-Triage-listed, smoke-Triage-leftWithoutOutcome-2, smoke-Triage-setupMissing, smoke-Triage-leftUnchanged, smoke-Triage-readyForAgent, smoke-Triage-leftWithoutOutcome-3, smoke-Triage-leftUnchanged-2, smoke-Triage-listed-2, smoke-Triage-leftUnchanged-3, smoke-Triage-leftUnchanged-4, smoke-Triage-needsTriage, smoke-Triage-readyForAgent-2, smoke-Triage-needsInfo, smoke-Triage-wontfix, smoke-Triage-needsTriage-2, smoke-Triage-leftWithoutOutcome-4, smoke-Triage-leftWithoutOutcome-5, smoke-Triage-leftWithoutOutcome-6, smoke-Triage-readyForAgent-3, smoke-Triage-leftWithoutOutcome-7, smoke-Triage-readyForAgent-4, smoke-Triage-leftWithoutOutcome-8, smoke-Triage-readyForAgent-5
  NEEDED      Triage: var query (InterpretRequest → ListItems, PickItem): no path checks it where it is used
  NEEDED      Triage: var target (InterpretRequest → RouteItem, ConfirmMove): no path checks it where it is used
  NEEDED      Triage: var question (InterpretRequest, ReadItem → ClarifyRequest): no path checks it where it is used
  NEEDED      Triage: var clarification (ClarifyRequest → InterpretRequest): no path checks it where it is used
  NEEDED      Triage: var items (ListItems → PickItem): no path checks it where it is used
  NEEDED      Triage: var prsInScope (ListItems → PickItem): no path checks it where it is used
  NEEDED      Triage: var category (ConfirmMove, GiveDirection, DecideOutcome → WriteComment, ApplyRole, ApplyOutcome): no path checks it where it is used
  NEEDED      Triage: var stateRole (ConfirmMove, GiveDirection, DecideOutcome → CheckTransition, ConfirmUnusual, WriteComment, ApplyRole, ApplyOutcome): no path checks it where it is used
  NEEDED      Triage: var wontfixReason (ConfirmMove, GiveDirection, DecideOutcome → WriteComment): no path checks it where it is used
  NEEDED      Triage: var note (ConfirmMove, GiveDirection, DecideOutcome → WriteComment): no path checks it where it is used
  NEEDED      Triage: var verdict (VerifyClaim → DecideOutcome): no path checks it where it is used
  NEEDED      Triage: var questions (AskRound → AnswerRound): no path checks it where it is used
PASS       smoke-Triage-leftUnchanged-2 (leftUnchanged)
REFUSED    smoke-Triage-leftUnchanged-3 (refused: invalid: value.role must be one of "needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix": an answer breaks the form's schema)
PASS       smoke-Triage-leftUnchanged-4 (leftUnchanged)
PASS       smoke-Triage-leftUnchanged (leftUnchanged)
REFUSED    smoke-Triage-leftWithoutOutcome-2 (refused: invalid: value.decision must be one of "approve", "reject": an answer breaks the form's schema)
PASS       smoke-Triage-leftWithoutOutcome-3 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome-4 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome-5 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome-6 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome-7 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome-8 (leftWithoutOutcome)
PASS       smoke-Triage-leftWithoutOutcome (leftWithoutOutcome)
PASS       smoke-Triage-listed-2 (listed)
PASS       smoke-Triage-listed (listed)
PASS       smoke-Triage-needsInfo (needsInfo)
PASS       smoke-Triage-needsTriage-2 (needsTriage)
FAIL       smoke-Triage-needsTriage (route WriteComment:nothingToAdd: not found after ConfirmMove;route ApplyRole:needsTriage: not found after ConfirmMove;route !ApplyOutcome: entered)
PASS       smoke-Triage-readyForAgent-2 (readyForAgent)
PASS       smoke-Triage-readyForAgent-3 (readyForAgent)
NOT ENDED  smoke-Triage-readyForAgent-4 (expected readyForAgent; it waits on a form: form unusual (root/ConfirmUnusual/unusual) is open and the path has no answer left for it)
PASS       smoke-Triage-readyForAgent-5 (readyForAgent)
PASS       smoke-Triage-readyForAgent (readyForAgent)
NOT ENDED  smoke-Triage-setupMissing (expected setupMissing; waits on nothing: Triage/Evaluate/GiveDirection)
PASS       smoke-Triage-wontfix (wontfix)
smoke kept: 19 path(s); unreproduced: 5 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 7
  FLOW/DATAFLOW: FLOW  DATAFLOW    Triage/Evaluate/AskRound: requires grillAdvice but some route reaches it before any state writes it (mark the input "required": false if a route may skip it, or write it earlier)
  FLOW/DATAFLOW: FLOW  DATAFLOW    Triage/Evaluate/AskRound: requires file verification.md but some route reaches it before any state writes it (mark the input "required": false if a route may skip it, or write it earlier)
  smoke: REFUSED    smoke-Triage-leftUnchanged-3 (refused: invalid: value.role must be one of "needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix": an answer breaks the form's schema) (logs/check/smoke-Triage-leftUnchanged-3.txt)
  smoke: REFUSED    smoke-Triage-leftWithoutOutcome-2 (refused: invalid: value.decision must be one of "approve", "reject": an answer breaks the form's schema) (logs/check/smoke-Triage-leftWithoutOutcome-2.txt)
  smoke: FAIL       smoke-Triage-needsTriage (route WriteComment:nothingToAdd: not found after ConfirmMove;route ApplyRole:needsTriage: not found after ConfirmMove;route !ApplyOutcome: entered) (logs/check/smoke-Triage-needsTriage.txt)
  smoke: NOT ENDED  smoke-Triage-readyForAgent-4 (expected readyForAgent; it waits on a form: form unusual (root/ConfirmUnusual/unusual) is open and the path has no answer left for it) (logs/check/smoke-Triage-readyForAgent-4.txt)
  smoke: NOT ENDED  smoke-Triage-setupMissing (expected setupMissing; waits on nothing: Triage/Evaluate/GiveDirection) (logs/check/smoke-Triage-setupMissing.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Request
  Triage->>Triage_agent: InterpretRequest (clarification, request)
  Triage_agent-->>Triage: InterpretRequest_rounds, itemRef, query, question, target
  Triage->>Triage_agent: ListItems (query)
  Triage_agent-->>Triage: ListItems_rounds, items, prsInScope
  Triage->>Triage_agent: ReadItem (item.md, itemRef)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, currentRole, item, question
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Note over Triage: again: ReadItem —itemNotFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Triage->>Person: TellSetup: asks setup
  Person-->>Triage: answers setup
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Person: ConfirmMove: asks move
  Person-->>Triage: answers move
  Triage->>Triage_agent: MarkInTriage (currentRole, item)
  Triage_agent-->>Triage: MarkInTriage_rounds, currentRole, markedLabels
  Note over Triage: Evaluate
  Triage->>Triage_agent: GatherContext (context.md, item.md, item, outOfScopeGuide)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, implementedAt, searched
  Triage->>Triage_agent: Recommend (context.md, item.md, recommendation.md, currentRole, implementedAt, item)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, proposal
  Triage->>Person: GiveDirection: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, direction, item, proposal)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, grillAdvice, proposal, verdict
  Triage->>Person: DecideOutcome: asks decide
  Person-->>Triage: answers decide
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Triage_agent: AskRound (context.md, grilling.md, item.md, verification.md, answers, direction, grillAdvice, item, proposal, questions)
  Triage_agent-->>Triage: grilling.md, AskRound_rounds, grillAdvice, proposal, questions
  Triage->>Person: AnswerRound: asks round
  Person-->>Triage: answers round
  Note over Triage: again: DecideOutcome —verifyAsked→ VerifyClaim
  Note over Triage: again: DecideOutcome —outcomeChosen→ CheckTransition
  Note over Triage: again: ConfirmUnusual —notConfirmed→ DecideOutcome
  Note over Triage: again: AskRound —shaped→ DecideOutcome
  Note over Triage: again: AnswerRound —answered→ AskRound
  Note over Triage: again: AnswerRound —grillingStopped→ DecideOutcome
  Triage->>Triage_agent: WriteComment (comment.md, item.md, out-of-scope.md, agentBriefGuide, category, item, note, outOfScopeGuide, stateRole, wontfixReason)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteComment_rounds, implementedIn, notDelegable, outOfScopePath
  Triage->>Triage_agent: ApplyRole (category, item, stateRole)
  Triage_agent-->>Triage: ApplyRole_rounds, roleLabels
  Triage->>Triage_agent: ApplyOutcome (category, item, outOfScopePath, stateRole)
  Triage_agent-->>Triage: ApplyOutcome_rounds, closed, commentUrl, labelsNow, savedOutOfScope
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: again: MarkInTriage —marked→ Evaluate
  Note over Triage: again: Evaluate —usual→ WriteComment
  Note over Triage: again: Evaluate —confirmed→ WriteComment
  Note over Triage: again: WriteComment —nothingToAdd→ ApplyRole
```

## Review

Verdict: `accepted`.

- **design** FLOW DATAFLOW on Evaluate/AskRound (grillAdvice, verification.md): contest accepted as a false positive. AskRound is entered only through grillAsked, guarded by has(vars.verdict), or from AnswerRound, and VerifyClaim writes all three together. The two finding lines still stand in the check, so an evaluator that stops on any FLOW line would play no path. Fix: If a clean check is wanted: set "required": false on AskRound's inputs grillAdvice and verification.md, and say in MAPPING.md that the grillAsked guard guarantees both. (minor)
- **design** smoke-Triage-needsTriage fails: the generated move carries a note, the stand-in writes a comment, and the path expects nothingToAdd. No smoke path plays WriteComment:nothingToAdd; only rule cases cover it. Fix: Add a WriteComment stand-in row keyed on the path Triage-needsTriage (as InterpretRequest's rows are) that returns event nothingToAdd with empty outOfScopePath, implementedIn and notDelegable. (minor)
- **design** No smoke path that was played reaches the ends setupMissing or readyForHuman. Both are proved by rule cases only; the generated setupMissing path starts with a complete labelMapping, so it never reaches TellSetup. Fix: Name both in the report as not played. If the check allows hand-written paths, add one without labelMapping (setupMissing) and one choosing ready-for-human. (minor)
- **design** processes/Triage/prompts/ListItems.md defines the unlabeled bucket as 'no triage role at all'. An open item carrying only a category label (bug or enhancement) and no state role then appears in no attention bucket. Fix: Put every open item with no state role in the unlabeled bucket, unless it has already had triage notes. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 7 advisory finding(s).
