# MAPPING: the follow-up skill

Two processes. `Followup` is the session's whole run; `Lane` is one repository's lane, spawned once per repository. The source's "you" is the role `session`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | `Followup/Collect`, first lines of its prompt | agent work (reading); each later prompt names the one it works from |
| "Start from what the human names: a root ticket … or a list of `owner/repo#n` references" | parameter `request`, `Collect` | start parameter, agent work |
| "For each issue, check three things: it is open; it has no live claim; it is not a duplicate" | `Collect` (`setAside` with a reason) | agent work, one checklist |
| "Group the issues by repository. Order the repositories by layer" | `Collect` (`lanes`, sorted by `layer`; the table checks it) | agent work |
| "bugs before features; an issue that another one builds on before that other one; by issue number" | `Collect` (`position`, `kind`, `buildsOn`; the table checks the first two) | agent work |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason" | the rule of `collected` | check |
| "attach it with `add_repo` and `access: \"push\"`, clone it, and register it"; "List its deferred bugs"; "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | `Followup/Prepare` (`repos`) | agent work over every repository (outside: `gh repo clone` where there is no `add_repo`) |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad"; "any per-issue notes: the risk to watch, or \"first publish needed\"" | `Followup/Brief` (`lane-brief.md`, `notes`) | agent work |
| "the session claims each issue" | `Followup/Claim` | agent work changing the trackers, returning a record |
| "Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes`, spawning `Lane` per entry of `lanes` with those parameters | per-item work, children at once |
| (engine) start of a lane's record, serving "one repository's issues strictly in sequence" | `Lane/Begin` (`begun`) | decision |
| "one repository's issues strictly in sequence"; "starts its next issue" | `Lane/Pick` (`next`, `release`, `nothingToRelease`) | decision from data: a `position` over the ordered issues |
| "tests first"; "Lanes get one branch name per repository …"; "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/Fix` (`handback`) | agent work of the lane |
| "A lane's last step hands back its repository's version pull request (\"version packages\")" | `Lane/OpenVersion` | agent work of the lane |
| "Run the gate on every handback"; "Run the gate on it like any other pull request" | `Lane/Gate`, one composite entered from `Fix` and from `OpenVersion` | shared chain |
| (engine) passes counted per pull request, serving "at most three passes" | `Lane/StartGate` (`opened`) | decision |
| "Launch one fresh reviewer … Name the risk the change carries, and ask the reviewer to try to break it"; "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached" | `Lane/Review` (`review`, `records`) | agent work of the reviewer, a new agent call each pass |
| "Judge every finding yourself, by the rubric" with its three rules | `Lane/Judge` (`verdict`, `record.md`); class d for new authority, high at least for fail open, and no merge on bypassed evidence are clauses of its table | agent work of the session |
| "Send the verdict to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the gate line; and the decision" | `verdict` and `record.md`, inputs of `Repair` and `Merge`; the decision is the event of `Judge` | data between states |
| "merge after a fix, re-verify after a critical fix" | `Lane/Repair` (lane), then `Lane/AfterRepair` | agent work, then a decision |
| (engine) the shared gate's exit by kind | `Lane/Passed` (`issuePassed`, `versionReady`) | decision |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/Merge`, then `Pick` | agent work changing the tracker, returning a record |
| "or left open with `Waiting on human` on its issue"; "with the exact steps the human must take" | `Lane/Park` (`parked`) | agent work commenting |
| "A pull request left open blocks the branch … The lane then stops for that repository and hands back" | `Lane/Blocked` (`branchNeeded`, `goOn`, `versionLeft`) | decision |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/AskBranch` | a person's form |
| (engine) the lane's result | `Lane/Finish` (`laneDone`) | composed file, `lanes/<id>.json` in shared data |
| (engine) the join's data | `Followup/Gather` (`gathered`) | composed file and variables |
| "so lower layers merge and release first"; "Release each repository" | `Followup/Release`: `StartRelease` (`started`), `PickRelease`, one repository after another in lane order | a loop over the gated version pull requests |
| "You merge it" | `Followup/MergeVersion` | agent work of the session |
| "wait for the `publish` job on the merge commit, using a background until-loop"; "Confirm the new versions with `npm view`" | `Followup/ConfirmPublish` | agent work (a wait inside it: the job is visible only to its tools) |
| "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | `PickRelease` (`firstPublish`) composes the comment, `Followup/PostWaiting` posts it | decision, agent work |
| "A 404 for a package that already exists … Comment the `npm trust github …` commands and \"re-run the failed publish job\"" | `ConfirmPublish` (`trustMissing`) composes the comment, `PostWaiting` posts it | agent work |
| (engine) a hold whose comment could not be posted | `Followup/RecordHold` (`recorded`) | decision |
| "become new issues in the project's own tracker, after a duplicate check"; "file the flake in the project's tracker" | `found` on `Fix`, `Review`, `Repair`, `ConfirmPublish`, gathered in `problems`; `Followup/FileProblems` files them | agent work of the session, once, after every lane |
| "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/ComposeProgress` (`progress.md`), `Followup/Checkpoint` posts it | composed file, agent work |
| "Write a handoff note … only when the issues can't hold what is left" | `Checkpoint` (`noteNeeded`, `noNote`), `Followup/ComposeNote` (`handoff.md`) | judgement, composed file |
| "commit it in the session's root pull request"; "comment one line on the root ticket linking the note"; "label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment … instead" | `Followup/CloseRoot` (`closing`) | agent work changing the tracker, returning a record |
| "report the same to the human, leading with what is blocked on them" | `Followup/Report` (`report.md`) | composed file |

## Required contents

| the source's list | carried by |
| --- | --- |
| the lane's prompt: repository, checkout, ordered issues, per-issue notes | the parameters of `Lane`: `repo`, `checkout`, `issues`, `notes`, and `brief` |
| the handback: repository, pull request, head SHA, ticket, green CI | `handback` (`ref`, `pullRequest`, `headSha`, `ci`), checked by `Fix`, `OpenVersion`, `Repair` |
| the verdict: findings with severity and reason, record row per fix, gate line, decision | `verdict` (`findings`, `recordRow`, `gateLine`), `record.md`, the event |
| the note: issue → pull request → release table; findings fixed; issues filed; numbered Waiting on human list | `merged`, `released`, `fixed`, `filed`, `waiting`, composed by `ComposeNote` |
| the risks a reviewer tries: identity and credentials, revocation, storage formats, published APIs, release path, production deploys | the prompts of `Brief` and `Review`; `review.risk` is checked |

## Done when, otherwise, loops

| source | rule, route |
| --- | --- |
| "Done when every lane is running and none of their issues overlap" | `collected` checks one lane per issue; `Lanes` starts them all on entry |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue" | `merged` (record URL, head, commit, issue closed), `parked` (steps, comment) |
| "at most three passes" | `maxPasses` (3): `Review` counts `passes`; at the bound `Judge` sends `needsHuman` instead of `reverify` or `reproduce` |
| "Ask the reviewer to reproduce the fix through the shipped dependencies" | `reproduce`, back to `Review`; it counts as a pass (assumed) |
| a check the output fails | `revise` back to the same state (`Fix`, `Review`, `Judge`, `Repair`, `Merge`, `Park`, `OpenVersion`, and every agent state of `Followup`); then `checkFailed` |
| the lane's work, the review or the judgement fails (`failed`, `checkFailed`) | `Park`: every issue "ends merged and closed, or waiting on human" |
| `Park` itself fails | `Blocked` writes the entry of `waiting` and takes the pull request as open, so the branch is never restarted over it |
| the human names a blank branch, or one an open pull request uses | `reask` on `AskBranch` |
| the human gives no branch | `withheld`: the rest of the lane goes to `waiting`, what is merged is still released (owner) |
| a lane crashes | `childFailed` to `Gather`, which puts its issues in `waiting` |
| a release needs a package whose own release waits | `dependencyHeld` (owner) |
| the version merge is refused, or the publish job fails otherwise | `needsHuman`, `notServed` to `PostWaiting` |
| no issue is left, or somebody else claimed them all | end `nothingToDo` |
| a document, ticket or repository cannot be reached | end `unreadable` |
| filing, the checkpoint or the closing fails | on to `Report`, which lists it under Waiting on human |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "bugs before features" and "an issue that another one builds on before that other one", for a bug that builds on a feature | the more specific wins: that feature goes before the bug; case "a bug building on a feature" in `processes/cases.json` |
| "so lower layers merge and release first" and "Start one background lane per repository, all at once" | the lanes fix and merge at once; the version pull requests merge and publish one after another in layer order, where a lower version matters |
| "Run the gate on it like any other pull request" and "Leave the version pull request that would release it open", for a brand-new package | the gate judges only whether the pull request is sound (prompt of `Judge`); `PickRelease` then holds it with the first-publish comment; case "a brand-new package" |
| "every issue ends merged and closed, or waiting on human" and "set aside with a stated reason" | an issue set aside never enters a lane; it is listed with its reason |

## Moved, narrowed, out of scope

| source | where, why |
| --- | --- |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release" | carried by the engine: each issue is an agent call of its own, so no context holds more than one; `OpenVersion` runs after the last issue. No batches |
| the gate is the session's, "because lanes have no Agent tool to launch a reviewer" | the gate sits in the child `Lane`, its states with the roles `reviewer` and `session`: each handback is gated as soon as it arrives ("Run the gate on every handback"), while a gate in the parent would wait for the join of every lane |
| "Launch one fresh reviewer in the background" | each `Review` visit is a new agent call; lanes run beside each other |
| "give each its own ports", "their own scratch clones", "stop only processes you started", "return their findings as text" | the prompts of `Brief`, `Review`; findings come back in `review` |
| "CI flakes. Re-run only the failed jobs …", "raise it on its issue" | the prompts of `Fix`, `Repair`, `ConfirmPublish`; the filing in `FileProblems` |
| "Waiting. Use a background bash until-loop" | the prompts that wait |
| "register it" | the prompt of `Prepare`: its meaning is in the workspace's documents |
| "that push is refused, the lane merges the previous pull request's squashed head instead" | the prompt of `Fix`, `previous` naming that pull request |
| the front matter (`disable-model-invocation`) | out of scope: the source's own runtime |
| what the human does with the Waiting on human list | out of scope: after the end |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the repositories, their trackers, pull requests, CI, publish job | `request`, `checkouts` (`gh`, `git`) | `fixtures/bin/gh`, bare repositories made by `fixtures/setup.sh` |
| npm | none (`npm view`) | `fixtures/bin/npm` |
| the four process documents, `docs/projects.md`, `docs/process/handoffs.md` | `workspace` | `fixtures/docs-hub/` in the workspace repository |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `skillFolder` | `fixtures/followup-skill/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `Followup`; out of run at `waitingOnHuman`) | `AskBranch` | `named`, `withheld` |
| session | `Collect`, `Prepare`, `Brief`, `Claim`, `Judge`, `Park`, `MergeVersion`, `ConfirmPublish`, `PostWaiting`, `FileProblems`, `Checkpoint`, `CloseRoot` | `collected`, `nothingToDo` (`Collect`), `unreadable` (`Collect`), `unreadable` (`Prepare`), `prepared`, `briefed`, `passed` (`Judge`), `mergeAfterFix`, `reverify` (`Judge`), `reproduce`, `needsHuman` (`Judge`), `parked`, `versionMerged`, `needsHuman` (`MergeVersion`), `served`, `trustMissing`, `notServed`, `posted`, `filed`, `noteNeeded`, `noNote` |
| lane | `Fix`, `OpenVersion`, `Repair`, `Merge` | `handedBack` (`Fix`), `handedBack` (`OpenVersion`), `noVersion`, `needsHuman` (`Fix`), `needsHuman` (`OpenVersion`), `repaired`, `needsHuman` (`Repair`), `merged`, `needsHuman` (`Merge`) |
| reviewer | `Review` | `reviewed` |
| (check) | `Claim`, `CloseRoot` | `claimed`, `nothingToDo` (`Claim`), `handedOff` |
| (decision) | `Begin`, `Pick`, `StartGate`, `AfterRepair`, `Passed`, `Blocked`, `StartRelease`, `PickRelease`, `RecordHold`, `ComposeProgress`, `Report` | `begun`, `next`, `release`, `nothingToRelease`, `opened`, `passed` (`AfterRepair`), `reverify` (`AfterRepair`), `issuePassed`, `versionReady`, `versionLeft`, `branchNeeded`, `goOn`, `started`, `dependencyHeld`, `firstPublish`, `publish`, `problemsLeft`, `allReleased`, `recorded`, `rooted`, `rootless`, `complete`, `waitingOnHuman` |
| (handler) | `Finish`, `Gather`, `ComposeNote` | `laneDone`, `gathered`, `composed` |
| (join) | `Lanes` | `joined` |

The engine sends `revise`, `reask`, `checkFailed`, `failed` and `childFailed`.

## Goals

- `Followup`'s outcome:
  - "every collected issue is merged and closed" (`complete`; at `waitingOnHuman` for those that could be): `Lanes`, through `Fix`, `Gate`, `Merge` of `Lane`;
  - "or waiting on a human with the exact steps" (`waitingOnHuman`): `Park` and `AskBranch` in `Lane`, gathered by `Gather`;
  - "or set aside with its reason" (`complete`, `waitingOnHuman`, `nothingToDo`): `Collect`, `Claim`;
  - "every version pull request that passed the gate is released and served by npm" (`complete`), "or waits on a human" (`waitingOnHuman`): `Release`;
  - "report.md tells the human" (`complete`, `waitingOnHuman`): `Report`;
  - nothing done outside the run: `nothingToDo`, `unreadable`; stopped while preparing, with what was claimed left claimed: `checkFailed`, `failed`: `Collect`, `Prepare`, `Brief`, `Claim`.
- `Release`'s outcome: "merged with its versions served" by `MergeVersion` and `ConfirmPublish`; "stands in waiting with the steps" by `PostWaiting`, `RecordHold`; the order by `PickRelease`.
- `Lane`'s outcome: "merged and closed" by `Merge`; "waiting on a human with the steps" by `Park`, `Blocked`, `AskBranch`; "the version pull request passed the gate or waits" by `OpenVersion` and `Gate`; the file by `Finish`.
- `Gate`'s outcome: "passed the gate, with record.md" by `Review`, `Judge`, `Repair`, `AfterRepair`; "needs a human, with the reason" by `Judge`, `Repair`.
- Actions assigned: the session claims each issue (`Claim`, session); launches the reviewer and judges (`Review`, `Judge`); sends the verdict (`Judge`, session); the lane posts the record, merges, closes (`Merge`, lane); the session merges the version pull request (`MergeVersion`, session); findings outside the scope become new issues (`FileProblems`, session); the session checkpoints, links, labels, reports (`Checkpoint`, `CloseRoot`, `Report`).
