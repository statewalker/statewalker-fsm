# Triage: mapping from the source to the chart

Kinds: **code** = rule with no agent; **agent** = agent step; **person** = form (the run waits for an answer); **part** = composite state.

## Stages, decisions, people, waits

| Source words | State | Kind |
|---|---|---|
| "Move issues on the project issue tracker through a small state machine of triage roles" | `Triage` | process |
| "The maintainer invokes `/triage` and describes what they want" | `Triage/Select` | part |
| "The mapping should have been provided to you" | `Triage/Select/CheckSetup` | code (decision) |
| "If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/Select/TellSetup` | person (wait) |
| "Interpret the request and act" | `Triage/Select/Interpret` | agent (decision) |
| "Resolve a bare `#42` to an issue or PR per the tracker config" | `Triage/Select/Resolve` | agent (decision) |
| "Query the issue tracker and present three buckets, oldest first" | `Triage/Select/ListRequests` | agent |
| "Let the maintainer pick" | `Triage/Select/Pick` | person (wait, decision) |
| "Triage a specific issue or PR" | `Triage/Evaluate` | part |
| "Every triaged issue should carry exactly one category role and one state role" | `Triage/Evaluate/ReadRoles` | agent |
| "If state roles conflict / trust them / an unlabeled issue normally goes to `needs-triage` first" | `Triage/Evaluate/RouteRoles` | code (decision) |
| "flag it and ask the maintainer before doing anything else" | `Triage/Evaluate/ResolveConflict` | person (wait) |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `Triage/Evaluate/MarkNeedsTriage` | agent |
| "**Gather context.** (with the redundancy and prior rejection checks)" | `Triage/Evaluate/GatherContext` | agent |
| "**Recommend.** ... Wait for direction" | `Triage/Evaluate/Recommend` | person (wait, decision) |
| "Before any grilling, check that the claim holds up / **Grill (if needed).**" | `Triage/Evaluate/NextStep` | code (decision) |
| "**Verify the claim.**" | `Triage/Evaluate/VerifyClaim` | agent |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Triage/Evaluate/ReportVerification` | person (wait, decision) |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | `Triage/Evaluate/AskRound` | agent |
| "grill it into shape a round of questions at a time" | `Triage/Evaluate/AnswerRound` | person (wait) |
| "Capture everything resolved during grilling (the state after grilling is chosen here)" | `Triage/Evaluate/ReviewGrilled` | person (wait, decision) |
| "flag transitions that look unusual / Every triaged issue should carry exactly one category role" | `Triage/Evaluate/SettleDirection` | code (decision) |
| Added: asks for a category or wontfix reason that a named state leaves open | `Triage/Evaluate/CompleteDirection` | person (wait) |
| "ask before proceeding" | `Triage/Evaluate/FlagTransition` | person (wait, decision) |
| "**Apply the outcome**" | `Triage/Apply` | part |
| "If moving to `ready-for-agent` without a grilling session" | `Triage/Apply/CheckBrief` | code (decision) |
| "ask whether they want to write an agent brief" | `Triage/Apply/AskBrief` | person (wait, decision) |
| "post an agent brief comment / post triage notes / give a polite explanation" | `Triage/Apply/Draft` | agent |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Triage/Apply/Confirm` | person (wait, decision) |
| "**Rejected (enhancement)**: write to `.out-of-scope/`" | `Triage/Apply/RecordRejection` | agent |
| "apply the role ... close the issue" | `Triage/Apply/Act` | agent |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Triage/Apply/NameAppliedEnd` | code (decision) |

Parallel groups: none; the source describes no work done in parallel. The reporter wait ("waiting on reporter for more information") is not a state: the run ends at `leftNeedsInfo` and a later run picks the request up.

## Ends

| End | What holds there |
|---|---|
| `leftNeedsTriage` | The request carries the needs-triage role and one category role; a comment is posted only if there was partial progress. |
| `leftNeedsInfo` | The request carries needs-info and one category role, and triage notes with specific questions are posted. It stays there, with no timer, until the reporter replies or the maintainer overrides; a later run picks it up. |
| `readyForAgent` | The request carries ready-for-agent and one category role, and an agent brief is posted, unless the maintainer named the state without grilling and wanted no brief. |
| `readyForHuman` | The request carries ready-for-human and one category role, and a brief saying why it cannot be delegated is posted. |
| `closedImplemented` | The request carries wontfix and one category role and is closed, with a comment pointing to where the change lives; nothing was written to the out-of-scope knowledge base. |
| `closedRejected` | The request carries wontfix and one category role and is closed with a polite explanation for a bug, or a comment linking its out-of-scope entry for an enhancement. |
| `directionDeclined` | The maintainer gave no direction that fixes a category and state; no comment, close or role change from an outcome was applied. The request may already have been put in needs-triage during the evaluation. |
| `declined` | The maintainer declined the confirmation; no role change, comment or close from the outcome was applied. |
| `listShown` | The list the maintainer asked for was shown and they picked nothing. |
| `setupMissing` | The label mapping is empty and the maintainer was told to run /setup-matt-pocock-skills. |
| `failed`, `checkFailed` | Technical ends: an agent step failed, or its result was still rejected after 3 rounds. The tracker may be partly changed if this happens in Apply. |

## Loops

| Loop | Where | Leaves when |
|---|---|---|
| Number not found, show the list | `Select`: Resolve → ListRequests → Pick | a listed request or nothing is picked |
| Unlisted number picked | `Select`: Pick → Resolve | the number resolves |
| Conflict resolved, route again | `Evaluate`: RouteRoles → ResolveConflict → RouteRoles | one state role remains |
| Verify, report, next step | `Evaluate`: NextStep → VerifyClaim → ReportVerification → NextStep | verification has run |
| Grilling rounds | `Evaluate`: AskRound → AnswerRound → AskRound | shaped, or the maintainer stops |
| Missing category or reason | `Evaluate`: SettleDirection → CompleteDirection → SettleDirection | both are known, or declined |
| Unusual transition | `Evaluate`: SettleDirection → FlagTransition → SettleDirection, Recommend, MarkNeedsTriage or GatherContext | approved, redirected or declined |
| Change the draft | `Apply`: Draft → Confirm → Draft | applied or declined |
| Unanswered or incomplete form | the `reask` self-loops in Evaluate (and the checks on Confirm) | a valid answer |
| Rejected agent result | the `revise` self-loops on agent steps (at most 3 rounds) | the result passes its rule |

## Sentences with no state of their own

| Source words | Why |
|---|---|
| "disable-model-invocation: true" | A setting of the skill host, not a process step. |
| "[AGENT-BRIEF.md](AGENT-BRIEF.md) ... [OUT-OF-SCOPE.md](OUT-OF-SCOPE.md)" | Passed in as the parameters `agentBriefGuide` and `outOfScopeGuide`; their contents were not given. |
| "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | A rule, not a step: the `disclaimer` parameter, checked on `Apply/Draft`. |
| "The actual label strings used in the issue tracker may differ" | The `roleLabels` parameter. |
| "a PR is an issue with attached code" and "Discovery surfaces only *external* PRs" | Rules inside ListRequests, Resolve, VerifyClaim and Draft, driven by `includePullRequests` and `tracker`. |
| "The maintainer can override at any time" | No state of its own; honoured only at the forms and by a new run. |

## Cast

| Role | States |
|---|---|
| maintainer (addressed by role) | TellSetup, Pick |
| maintainer (form addresses any person) | ResolveConflict, Recommend, ReportVerification, AnswerRound, ReviewGrilled, CompleteDirection, FlagTransition, AskBrief, Confirm |
| triage agent | Interpret, Resolve, ListRequests, ReadRoles, MarkNeedsTriage, GatherContext, VerifyClaim, AskRound, Draft, RecordRejection, Act |
| reporter | none; takes no part in a run |

## Goals

The six applied ends are `leftNeedsTriage`, `leftNeedsInfo`, `readyForAgent`, `readyForHuman`, `closedImplemented`, `closedRejected`.

- **Exactly one category role:** `Evaluate/SettleDirection` fixes it and `Apply/Act` applies it. Holds at the six applied ends.
- **Exactly one state role:** `Evaluate/SettleDirection` fixes it and `Apply/Act` applies it. Holds at the six applied ends.
- **Confirmed by the maintainer:** `Apply/Confirm`. Holds at the six applied ends.
- **The comment the state calls for:** `Apply/Draft` writes it and `Apply/Act` posts it. Holds at `leftNeedsInfo`, `readyForHuman`, `closedImplemented`, `closedRejected`; at `readyForAgent` unless no brief was wanted; at `leftNeedsTriage` only with partial progress.
- **Knowledge-base entry:** `Apply/RecordRejection`. Holds at `closedRejected` for an enhancement.
- **Close:** `Apply/Act`. Holds at `closedImplemented`, `closedRejected`.
- **Ended without changing the outcome:** `Select/Pick` (`listShown`), `Select/TellSetup` (`setupMissing`), the Evaluate forms (`directionDeclined`), `Apply/AskBrief` and `Apply/Confirm` (`declined`). At `directionDeclined` and `declined` the request may already be in `needs-triage`.
