# MAPPING

Source: `source/source.md`, the skill `triage`. One process, `Triage`. Its phases are composites, each declaring what its states share: `ShowAttention` ("Show what needs attention"), `IdentifyItem` (which item, and its state role when roles conflict), `Evaluate` (steps 1 to 4) and `ApplyOutcome` (step 5, the quick override).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CheckSetup` | a decision on the parameter `labels`; incomplete: `setup.md` tells the maintainer, end `unconfigured` |
| "describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work: `attention`, `question`, `itemNamed`, `moveNamed`, `unclear` |
| (engine) serves "Interpret the request": a request that cannot be read, an item the tracker lacks | `Clarify` | a person's step, asked until usable |
| "Query the issue tracker and present three buckets, oldest first" (**Unlabeled**, **`needs-triage`**, **`needs-info` with reporter activity since the last triage notes**) | `ShowAttention` / `Survey` | agent work: the items with their bucket |
| "Show counts and a one-line summary per item. Let the maintainer pick"; "oldest first"; "tag each line `[PR]` or `[issue]`" | `ShowAttention` / `PickItem` | a person's choice; the form text is composed by the chart (counts, order, tags) |
| "What's ready for agents to pick up?" | `AnswerQuestion` | agent work: `answer.md`, end `answered` |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; the labels of step 1 | `IdentifyItem` / `ReadItem` | agent work, read first because a conflict comes "before doing anything else" |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `IdentifyItem` / `ResolveConflict` | a person's choice, on both modes |
| (engine) serves "Let's look at #42" against "Move #42 to ready-for-agent" | `ByMode` | a decision on `mode` |
| step 1 "Gather context … Run two checks" and step 2 "Recommend … category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate` / `Assess` | agent work: `assessment.md` |
| step 2 "Tell the maintainer … Wait for direction" | `Direct` | a person's choice, shown `assessment.md` |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `CheckQueued`, `MarkNeedsTriage` | a decision on `fromState` and the reply; agent work changing the label once the maintainer sends the evaluation on |
| step 3 "Verify the claim. Before any grilling" | `Verify` | agent work: `verification.md` |
| step 4 "Grill (if needed) … a round of questions at a time … updating `GLOSSARY.md`/ADRs inline as decisions land" | `Grill`, `AnswerRound` | agent work and a person's answers, a loop |
| step 3 "Report what happened"; "Apply the outcome" needs one | `Settle` | a person's choice (assumed: the source never says who settles the outcome after the grilling; the maintainer directs) |
| "The maintainer can override at any time" | `Direct`, `AnswerRound`, `Settle`, `ConfirmUnusual` | each step of the maintainer in the evaluation takes any outcome, or leads to the form that does |
| "flag transitions that look unusual and ask before proceeding" | `ApplyOutcome` / `CheckMove`, `ConfirmUnusual` | a decision on the state machine, a person's choice |
| "For `wontfix` … the comment depending on *why*" | `AskWhy` | a person's choice, when a direct move names no reason |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `AskBrief` | a person's choice |
| step 5, the comment of each outcome; the needs-info template | `Draft` | agent work: `comment.md`, `out-of-scope.md`, checked before anything is posted |
| (engine) serves "Confirm what you're about to do", said of the override only | `NeedsConfirm` | a decision on `mode` |
| "Confirm what you're about to do (role changes, comment, close), then act" | `ConfirmMove` | a person's choice, shown all three |
| "Apply the outcome": post, apply the role, close, write to `.out-of-scope/` | `Post` | agent work whose work is the effect, read back |
| (engine) the end is the state the item is left in | `Finish` | a decision on `outcome` |

## Sentences carried by a prompt, a rule or a form

| source | carried by |
| --- | --- |
| "a PR is an issue with attached code … same machine" | one route for both; `item.kind`; the PR sentences of `Assess`, `Verify`, `Draft` |
| "must start with this disclaimer" | the `Draft` rules test the first line; `Draft` prompt; `Post` posts the file unchanged. No other state posts a comment |
| "Discovery surfaces only *external* PRs … discovery-only; an explicitly named PR is always triaged regardless of author" | `Survey` prompt (external only, when in scope), a `Survey` rule (no PR when out of scope); `ReadItem` prompt (whoever its author is) |
| "For a PR … `ready-for-agent` means a brief is attached …; `ready-for-human` means it's ready for a human to merge" | `Assess` prompt (`recommendedOutcome`), `Draft` prompt |
| "exactly one category role and one state role" | the `Post` rule on `rolesNow`; `MarkNeedsTriage`'s on the state role |
| "The actual label strings … may differ" | the parameter `labels`, shown to every agent; agents return canonical names |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `Assess` prompt, 1; `## Request` |
| "Parse any prior triage notes so you don't re-ask resolved questions"; "Resuming a previous session" | `Assess` prompt, 2; `## Since the last triage notes`, checked, shown in `Direct`; `Grill` and `Draft` prompts ask nothing settled |
| "using the project's domain glossary, respecting ADRs" | `Assess` prompt, 3 |
| (a) redundancy "report where you looked" | `Assess` prompt, 4; `searched` not empty, `## Already implemented` |
| "If found, it's an already-implemented `wontfix`" | an `Assess` rule: `implementedAt` if and only if `wontfix-implemented`; the maintainer still decides in `Direct` |
| (b) prior rejection "surface any that resembles this request" | `Assess` prompt, 5; `## Prior rejections`, shown in `Direct` |
| "For a bug, reproduce it …"; "For a PR … check it out, run the relevant tests" | `Verify` prompt |
| "confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Verify` events `confirmed`, `needsGrilling` (both confirmed, `codePath` checked), `notConfirmed`, `insufficientDetail`; the signal is in its prompt |
| "A confirmed verification makes a much stronger agent brief" | `Draft` reads `verification.md`, its prompt asks for it |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\"" | `Grill` prompt, tool `Skill`, with how to go on without them |
| "same structure as an agent brief, but note why it can't be delegated (judgment calls, …)" | `Draft` prompt and rule (`## Human Brief`, `## Why this cannot be delegated`) |
| the needs-info template, "Capture everything resolved during grilling", "specific and actionable" | `Draft` prompt (the template) and rule (the heading, both parts, the reporter's login, a question) |
| "Already implemented: … Point to where it lives; do **not** write to `.out-of-scope/`" | `Draft` rule (`pointsTo` in the comment); the `Post` rule: an entry for a rejected enhancement only |
| "Rejected (bug): give a polite explanation, then close" | `Draft` rule and prompt; `Post` closes |
| "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Draft` rule (`outOfScopeFile` named in the comment, `out-of-scope.md` written), `Post` prompt in that order |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `CheckMove`: `roleOnly`, or `commentNeeded` when the claim was checked |
| "If the maintainer says \"move #42 …\", trust them … Skip grilling" | `ByMode`: `moveOnly` skips `Evaluate` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| nothing in the three buckets | `nothingWaiting` end |
| the maintainer picks none | `PickItem` `listed` end (they saw what they asked for) |
| an item not on the list, spaces | asked again (`reask`): `PickItem`, `Clarify`, `AnswerRound`; `ConfirmUnusual`, `ConfirmMove`, `Direct` when the needed field is missing |
| an item the tracker lacks | `ReadItem` `notFound` to `Clarify`, then `Interpret` (loop through a person) |
| the maintainer declines or stops | `stopped` end, nothing further changed (`Clarify`, `ResolveConflict`, `Direct`, `Settle`, `ConfirmUnusual`, `AskWhy`, `ConfirmMove`) |
| declines `AskBrief` | goes on without a brief (`briefDeclined`) |
| declines a round | `grillingEnded` to `Settle`, with what is settled |
| another look | `Direct` `lookAgain` to `Assess`, the note in `direction` (loop through a person) |
| more grilling | `Settle` `grillMore` to `Grill` (loop through a person) |
| another draft | `ConfirmMove` `redraft` to `Draft` (loop through a person) |
| an agent's output fails its check | `revise` back to the same state, `checkFailed` on the third (`Post`: on the second, after one re-read) |
| an agent cannot work | `failed` end |
| the reporter replies | the item is left in `needsInfo`; the reply starts the work anew, in a later run: `Survey`'s third bucket, or the item named again (`## Resuming a previous session`) |

## Sentences deciding one case differently

| case | order chosen |
| --- | --- |
| "trust them and apply the role directly" / "flag transitions that look unusual and ask before proceeding" | both: the direct move is trusted (no evaluation), and an unusual one is flagged first (`CheckMove` before `ConfirmMove`) |
| "an unlabeled issue normally goes to `needs-triage` first" / an evaluation ending in another role | an evaluation in this run stands for that stage, so only a direct move past it is unusual |
| "Verify the claim" for every item / "If found, it's an already-implemented `wontfix` (step 5)" | the more specific: `Direct` can apply at once |

## Left out

| source | why |
| --- | --- |
| "Every comment **or issue** posted" | the triage posts no issue |
| `disable-model-invocation`, the frontmatter | out of scope: the source's own runtime |
| `[AGENT-BRIEF.md]`, `[OUT-OF-SCOPE.md]` | linked documents not given: start parameters `agentBriefGuide`, `outOfScopeGuide`, short fakes in `fixtures/docs/` |

## Outside resources

| resource | parameter | who acts |
| --- | --- | --- |
| the issue tracker, as its config says | `trackerConfig`, `labels` | read by `Survey`, `AnswerQuestion`, `ReadItem`, `Assess`, `Verify`, `Draft`; changed by `MarkNeedsTriage` and `Post` |
| the project's repository | `repo` | read by `Assess`, `Verify`, `Draft`; `GLOSSARY.md` and ADRs changed by `Grill`, `.out-of-scope/` by `Post` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Clarify`, `PickItem`, `ResolveConflict`, `Direct`, `AnswerRound`, `Settle`, `ConfirmUnusual`, `AskWhy`, `AskBrief`, `ConfirmMove` | `restated`, `picked`, `listed`, `resolved`, `lookAgain`, `verifyAgreed`, `outcomeChosen`, `roundAnswered`, `grillingEnded`, `grillMore`, `changed`, `proceed`, `whyGiven`, `briefWanted`, `briefDeclined`, `redraft`, `moveAgreed`, `stopped` |
| triage agent | `Interpret`, `Survey`, `AnswerQuestion`, `ReadItem`, `Assess`, `MarkNeedsTriage`, `Verify`, `Grill`, `Draft`, `Post` | `attention`, `question`, `itemNamed`, `moveNamed`, `unclear`, `surveyed`, `nothingWaiting`, `answered`, `itemRead`, `stateConflict`, `notFound`, `assessed`, `needsTriageMarked`, `confirmed`, `needsGrilling`, `notConfirmed`, `insufficientDetail`, `asked`, `shaped`, `drafted`, `posted`, `failed` (engine) |
| reporter (out of run) | the end `needsInfo` waits for them | |
| (check) | `Interpret`, `Survey`, `AnswerQuestion`, `ReadItem`, `Assess`, `MarkNeedsTriage`, `Verify`, `Grill`, `Draft`, `Post` | `revise`, `checkFailed` |
| (decision) | `CheckSetup`, `ByMode`, `CheckQueued`, `CheckMove`, `NeedsConfirm`, `Finish` | `configured`, `unconfigured`, `evaluate`, `moveOnly`, `unmarked`, `marked`, `unusual`, `whyUnknown`, `briefOpen`, `roleOnly`, `commentNeeded`, `confirmFirst`, `actNow`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |

## Goals

`Triage`'s outcome:

- "the items needing attention are shown": `Survey` (the items), `PickItem` (the list) at `listed`; none at `nothingWaiting`; on the way to every other end when the maintainer picks one.
- "a question about the tracker is answered in answer.md": `AnswerQuestion`, at `answered`.
- "one item carries one category role and the state role the maintainer chose": `Evaluate` or `Interpret` (the choice), `Post` (the labels, read back), `Finish`, at `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`.
- "with the comment": `Draft`, `Post`, triage agent; at the same ends when the outcome has one (not a bare `needsTriage`, nor a `readyForAgent` whose brief the maintainer declined).
- "the knowledge-base entry": `Draft` (its text), `Post` (in the repository), at `rejected` when the item is an enhancement.
- "the closing that role asks for": `Post`, at `alreadyImplemented` and `rejected`.
- The outcome does not hold at `unconfigured` (`setup.md` says what to run), `stopped` (the maintainer ended it), `checkFailed` and `failed` (an agent's work never passed or could not be done; after `Post` the reason says what the record lacked).

`ShowAttention`'s outcome: "seen the items waiting", "nothing is waiting": `Survey`, `PickItem`; "ref is the one they picked", "picked none": `PickItem`.

`IdentifyItem`'s outcome: "item, category and fromState describe the item", "the tracker has no such item": `ReadItem`; "the maintainer's word when its state roles conflicted", "the maintainer stopped": `ResolveConflict`.

`Evaluate`'s outcome: "the maintainer's choice": `Direct`, `Settle`; "resting on assessment.md": `Assess`; "verification.md": `Verify`; "grilling.md": `Grill`, with `AnswerRound`.

`ApplyOutcome`'s outcome: "exactly its category role and the state role", "closed when it is wontfix": `Post`; "with the comment and the knowledge-base entry": `Draft`, `Post`; "the maintainer stopped the move": `ConfirmUnusual`, `AskWhy`, `ConfirmMove`; an unusual move is asked about: `CheckMove`, `ConfirmUnusual`; a brief is asked about: `AskBrief`.

Actions the source assigns: labels changed (`Post`, `MarkNeedsTriage`, triage agent); comment posted (`Post`, triage agent); item closed (`Post`, triage agent); `.out-of-scope/` written (`Post`, triage agent); `GLOSSARY.md` and ADRs updated (`Grill`, triage agent).
