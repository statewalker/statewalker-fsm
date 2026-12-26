# MAPPING

Source: `source.md`, the `/triage` agent skill. One process, `Triage`; one run serves one request of the maintainer.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | a decision on the parameter `labels`; the message is `status` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` | agent work: a router (`attention`, `query`, `item`, `override`, `unmatched`) |
| "Query the issue tracker" | `Discover` / `Survey` | agent work, read only |
| "present three buckets, oldest first", "Show counts and a one-line summary per item", "tag each line `[PR]` or `[issue]`" | `List` | code: a `write` that groups, counts, sorts by date and tags |
| "Let the maintainer pick." | `Pick` | a person's step, re-asked until the item is listed |
| "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)"; "Resolve a bare `#42` to an issue or PR per the tracker config" | `ReadItem` | agent work, read only |
| "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Conflict` | a person's step; every route with an item passes `ReadItem` first, the quick override included |
| (engine) the branch between "Triage a specific issue or PR" and "Quick state override" | `Start` | a decision from data |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `OpenTriage` | agent work on the tracker: labels only; the other state labels go too, those of a settled conflict included |
| "**Gather context.**" and "**Recommend.**" (category, state, reasoning, codebase summary, already implemented) | `Evaluate` / `Gather` | agent work |
| "Tell the maintainer your category and state recommendation"; "Wait for direction."; "Report what happened" | `Direct` | a person's step, showing the assessment, then the verification, then what grilling settled |
| "**Verify the claim.** Before any grilling" | `Verify` | agent work |
| "**Grill (if needed).**" "a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Grill`, `Answer` | agent work and a person's step, a loop |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `OfferBrief` | a person's step |
| the comments of "**Apply the outcome**", the needs-info template | `Draft` | agent work: writes the comment and the knowledge-base text, posts nothing |
| "flag transitions that look unusual and ask before proceeding" | `Gate`, `Confirm` | a decision from data (`constants.usual`), a person's approval |
| "Confirm what you're about to do (role changes, comment, close), then act." | `Confirm` | the same approval, on every quick override |
| "post", "close the issue", "write to `.out-of-scope/`, link to it from a comment, then close", "apply the role" | `Apply` | agent work on the tracker and in the checkout |
| (engine) one end per state an item is left in | `Outcome` | a decision from data |

`Discover` groups the states sharing `items`, `prsInScope` and `listing.md`. `Evaluate` groups those sharing the recommendation, the verdict, the questions and the answers. The other states share cells across the whole run, so they stay at the root.

## Rules and sentences

| source | where |
| --- | --- |
| "Every comment ... **must** start with this disclaimer" | `Draft`: `comment.md` starts with `constants.disclaimer`, checked; `Apply` posts it as it is |
| "Every ... issue posted" | left out: no step of the source posts a new issue |
| "a PR is an issue with attached code ... same roles, same states, and same machine" | one chart for both; `kind` carries the deltas to `Verify` and `Draft` |
| "For a PR, the same states read against the attached code" | the prompts of `Gather` (the outcomes) and `Draft` (the next step on the diff; what a human checks before merging) |
| "exactly one category role and one state role" | `Apply`'s check on `labelsNow`, the labels read back |
| "The actual label strings used in the issue tracker may differ" | the parameter `labels`, used by every agent that reads or sets labels and by the checks |
| "`needs-info` with reporter activity since the last triage notes" | `Survey`'s third bucket; `reporterReplied` of `ReadItem` |
| "Discovery surfaces only *external* PRs"; "an explicitly named PR is always triaged regardless of author" | the prompts of `Survey` and `ReadItem`; the config (`trackerConfig`) defines external |
| "What's ready for agents to pick up?" | `query`: `Survey` with the states asked for, `List`, end `answered` |
| "Parse any prior triage notes so you don't re-ask resolved questions" and "Resuming a previous session" | `ReadItem` (`priorNotes`, `reporterReplied`), `Gather` (a section `Since the last triage notes`, checked), shown by `Direct`; the prompts of `Grill` and `Draft` |
| "Explore the codebase using the project's domain glossary, respecting ADRs" | the prompt of `Gather` |
| "(a) **redundancy** ... report where you looked" | `Gather`: `searched` and the section `Redundancy`, checked |
| "If found, it's an already-implemented `wontfix` (step 5)" | `Gather`'s check: `implementedAt` given makes the recommendation `wontfix-implemented`; `Direct` sends it on without `Verify` |
| "(b) **prior rejection**: read `.out-of-scope/*.md` and surface any that resembles this request" | `Gather`: the section `Prior rejections`, checked, shown by `Direct` |
| "reproduce it from the reporter's steps"; "check it out, run the relevant tests or commands" | the prompt of `Verify`; `checks` lists what was run |
| "confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `Verify`: `confirmed` (needs `codePath`), `refuted`, `insufficient`; the new recommendation |
| "A confirmed verification makes a much stronger agent brief" | the prompt of `Draft`: names the confirmed code path |
| "call the Skill tool twice, for \"grilling\" and \"domain-modeling\"" | the prompt of `Grill`, with what to do without them |
| "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Draft`: `whyHuman`, repeated in the comment, checked |
| "`needs-info`: post triage notes (template below)" | `Draft`: the heading, both bold lines, the reporter named, checked |
| "Capture everything resolved during grilling"; "Questions must be specific and actionable" | `decisions.md`; the prompt of `Draft` (not checkable by a rule) |
| "Point to where it lives; do **not** write to `.out-of-scope/`" | `Draft`: `livesAt`, repeated in the comment, checked; `Apply`: `kbWritten` must be empty |
| "**Rejected (bug)**: give a polite explanation, then close" | `Draft`, `Apply` (`closed`) |
| "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close" | `Draft`: `out-of-scope.md`, `kbFile`, linked in the comment, checked; `Apply`: that order, `kbWritten` |
| "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Draft`: `noComment` |
| "trust them and apply the role directly ... Skip grilling" | `override` skips `OpenTriage` and `Evaluate` |
| "The maintainer can override at any time" | `Direct` offers every outcome each time it opens; `Answer` can be declined to return to it; a quick override is a run of its own |
| "Reference docs" | the parameters `agentBriefGuide` and `outOfScopeGuide`, read by `Draft` |
| the front matter (`disable-model-invocation`) | out of scope: the source's own runtime |

## One case, two sentences

| case | sentences | chosen |
| --- | --- | --- |
| a quick override to an unusual state | "trust them and apply the role directly"; "flag transitions that look unusual and ask before proceeding" | one question serves both: `Confirm` flags the move and asks |
| a quick override of an item with conflicting roles | the same "trust them"; "ask the maintainer before doing anything else" | the conflict first ("before doing anything else" is the more specific) |
| an unlabeled item moved by quick override | "normally goes to `needs-triage` first"; "apply the role directly" | applied directly, flagged by `Confirm` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a label mapping that is missing or lacks a role | `unconfigured` end |
| a request that is none of the acts, or names several items | `unmatched` end (assumed) |
| no such item on the tracker | `unmatched` end (assumed) |
| nothing needs attention | `answered` (`List`), the listing showing zero counts |
| the maintainer picks nothing | `answered` (`Pick`): they have what they asked for |
| the conflict left open, no direction given, a move not confirmed | `cancelled` end, `status` naming which |
| an unusual move refused for a triaged item | `rethink`, back to `Direct` with the reason (loop) |
| a direction resting on an unverified claim (needs-info, either ready state, any grilling) | `verify`, then `Direct` again |
| grilling rounds | `asked`, `replied`, until `shaped`; `stopped` keeps what is settled (loop, a person's) |
| a form answered with something not usable | asked again by the engine (`Pick`, `Conflict`, `Answer`) |
| the item already is as directed | `Apply` changes nothing and returns `changes` empty; `Outcome` says nothing needed changing |
| what the maintainer adds, over several directions | `guidance`: `Direct` reopens with it filled in, so it lasts until the maintainer changes it |
| an agent's output failing its check | `revise`, three calls in all; two for `OpenTriage` and `Apply`, the second to read the item again and finish what is missing, never a second comment; then `checkFailed` |
| "`needs-info`: waiting on reporter" | `needsInfo` is an end: the reply starts triage anew, through the third bucket |

## Outside resources

| resource | parameter | who touches it |
| --- | --- | --- |
| the issue tracker | `repo`, `trackerConfig`, `labels` | read: `Survey`, `ReadItem`; written: `OpenTriage`, `Apply` |
| the checkout | `codebase` | read: `Gather`, `Verify` (in a copy), `Draft`; written: `Grill` (`GLOSSARY.md`, ADRs), `Apply` (`.out-of-scope/`) |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `agentBriefGuide`, `outOfScopeGuide` | `Draft` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Interpret`, `Pick`, `Conflict`, `Direct`, `Answer`, `OfferBrief`, `Confirm` | `attention`, `query`, `item`, `override`, `unmatched` (`Interpret`), `picked`, `answered` (`Pick`), `settled`, `cancelled`, `verify`, `grill`, `directed`, `replied`, `stopped`, `wanted`, `unwanted`, `confirmed` (`Confirm`), `rethink` |
| triager (the agent) | `Survey`, `ReadItem`, `OpenTriage`, `Gather`, `Verify`, `Grill`, `Draft`, `Apply` | `surveyed`, `read`, `unmatched` (`ReadItem`), `opened`, `assessed`, `confirmed` (`Verify`), `refuted`, `insufficient`, `asked`, `shaped`, `drafted`, `noComment`, `applied` |
| reporter (out of run: `needsInfo`) | - | - |
| implementing agent (out of run: `readyForAgent`) | - | - |
| human implementer (out of run: `readyForHuman`) | - | - |
| (decision) | `Setup`, `List`, `Start`, `Gate`, `Outcome` | `configured`, `unconfigured`, `listed`, `answered` (`List`), `overrideAgent`, `overrideOther`, `fresh`, `underway`, `clear`, `confirm`, `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected` |
| (check) | `Interpret`, `Survey`, `ReadItem`, `OpenTriage`, `Gather`, `Verify`, `Grill`, `Draft`, `Apply` | `conflicting`, `revise`, `checkFailed` |

## Goals

- "The item carries exactly one category role and the state role directed" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `alreadyImplemented`, `rejected`): `Direct` or `Interpret` (the direction), `Apply` (the labels, read back), `Outcome` (the end).
- "with that role's comment posted": `Draft` writes it, `Apply` posts it; not at `needsTriage` without partial progress, nor at `readyForAgent` when `OfferBrief` was answered no.
- "and is closed when that is wontfix" (`alreadyImplemented`, `rejected`): `Apply`.
- "listing.md holds the listing they asked for" (`answered`): `Survey`, `List` in `Discover`.
- "status says ... why nothing was applied" (`unconfigured`: `Setup`; `unmatched`: `Interpret`, `ReadItem`; `cancelled`: `Conflict`, `Direct`, `Confirm`).
- `Evaluate`: "category and target hold the direction": `Direct`; "what was found and settled": `Gather`, `Verify`, `Grill` with `Answer`.
- `Discover`: "listing.md": `Survey`, `List`; "number": `Pick`.
- The run could not go on: `checkFailed` (an agent's output still failing its check), `failed` (an agent could not work). After `Apply`, `changes` holds what the tracker already has.
- Actions: "Tell the maintainer your recommendation": `Gather` (triager), shown by `Direct`; "Report what happened": `Verify` (triager), shown by `Direct`; "updating `GLOSSARY.md`/ADRs": `Grill` (triager); "close the issue", "post": `Apply` (triager).
