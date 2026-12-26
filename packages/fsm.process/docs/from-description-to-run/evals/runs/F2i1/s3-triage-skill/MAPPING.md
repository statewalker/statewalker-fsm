# MAPPING: the triage skill

Source: `evals/scenarios/s3-triage-skill/source.md`, an agent skill. One process, `Triage`. Owner's answers: `questions.json`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Triage/Setup` | a decision on the `labels` parameter |
| "describes what they want in natural language. Interpret the request and act" | `Triage/Interpret` | agent work |
| (engine) a request that names neither a list nor an item, or an item the tracker lacks; serves "Interpret the request" | `Triage/Clarify` | a person's step, back to `Interpret` |
| "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `Triage/Show/Survey` | agent work, reading the tracker |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `Triage/Show/Pick` | a person's choice from the list |
| "Read the full issue or PR… Parse any prior triage notes"; "Resolve a bare `#42` to an issue or PR per the tracker config" | `Triage/Inspect` | agent work, reading the tracker |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Triage/Roles`, `Resolve` | a decision, a person's step |
| "Explore the codebase… (a) redundancy… (b) prior rejection" | `Triage/Research` | agent work |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "present an updated picture before continuing" | `Triage/Recommend` | agent work |
| "Wait for direction" | `Triage/Direct` | a person's step |
| "Verify the claim. Before any grilling, check that the claim holds up" | `Triage/Verify` | agent work |
| "Grill (if needed)": who decides, and the outcome | `Triage/Settle` | a person's step (owner, question 2) |
| "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline" | `Triage/Question`, `Answer` | agent work, a person's step, a loop |
| "with the comment depending on *why*" | `Triage/Weigh`, `AskWhy` | a decision, a person's step (owner, question 5) |
| "ask whether they want to write an agent brief" | `Triage/Weigh`, `AskBrief` | a decision, a person's step |
| "Apply the outcome": the comment per state | `Triage/Draft` | agent work, checked before anything is posted |
| "flag transitions that look unusual and ask before proceeding"; "Confirm what you're about to do (role changes, comment, close), then act" | `Triage/Gate`, `Judge`, `Confirm` | two decisions (ordered; unusual), a person's approval |
| "post an agent brief comment", "close the issue", "write to `.out-of-scope/`", "apply the role" | `Triage/Post` | agent work, the effect on the tracker |
| (engine) one end per state the item is left in; serves "Apply the outcome" | `Triage/Finish` | a decision |

## Sentences moved or left out

| source | where, why |
| --- | --- |
| "a PR is an issue with attached code… same machine, with a few deltas" | one chart; `kind` tells the prompts of `Verify`, `Recommend` and `Draft` the deltas |
| "including PRs in these buckets and tag each line `[PR]` or `[issue]`"; "only *external* PRs" | `Survey`'s prompt and rule, by the parameter `prsInScope` |
| "This filter is discovery-only; an explicitly named PR is always triaged" | `Inspect`'s prompt |
| "Every comment… must start with this disclaimer" | `Draft`'s rule on `comment.md`; `Post` posts it word for word |
| "The actual label strings used in the issue tracker may differ" | the parameter `labels`; the chart uses canonical names |
| "Every triaged issue should carry exactly one category role and one state role" | `Post`'s rule on `categoryNow` and `stateNow` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | a new run: the item shows in the third bucket; `needsInfo` is an end, and `replied` makes any move from there usual (waits.md) |
| "The maintainer can override at any time" | at every form of theirs: `Settle` takes any state; an order in the request skips the evaluation |
| "Skip grilling" (override) | `Roles` sends an ordered state straight to `Weigh` |
| "Questions must be specific and actionable"; "Capture everything resolved during grilling" | `Draft`'s prompt; `grilling.md` is its input |
| "A confirmed verification makes a much stronger agent brief" | `Draft`'s prompt; `verification.md` is its input |
| "Don't re-ask resolved questions" | prompts of `Inspect`, `Recommend` and `Question` |
| "disable-model-invocation", the skill's front matter | out of scope: only the source's own runtime needs it |

## Required contents

| item | carried by |
| --- | --- |
| Agent brief (AGENT-BRIEF.md) | the parameter `agentBriefGuide`, `Draft`'s prompt, its rule on `## Agent Brief` |
| `ready-for-human`: "note why it can't be delegated" | `Draft`'s rule on `## Why a human` |
| Needs-info template | `Draft`'s prompt and rule on its heading and two lists |
| Out-of-scope entry (OUT-OF-SCOPE.md), linked from the comment | the parameter `outOfScopeGuide`, `Draft`'s rule on `kbPath` |
| "report where you looked" | `Research`'s rule on `## Where I looked` |
| Verification: "confirmed (with code path), failed, or insufficient detail" | `Verify`'s three events, `codePath` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the mapping is missing | `unconfigured` end, `notice` naming the setup |
| the request is unclear, or the item is not found | `Clarify`, back to `Interpret` (loop; the maintainer may decline) |
| nothing needs attention, a state's list was asked, or nothing is picked | `listed` end |
| conflicting state roles | `Resolve`, back to `Roles` |
| "already implemented" | `Recommend`'s rule: `wontfix`; the maintainer settles it from `Direct` without verifying |
| the maintainer sends the recommendation back | `redo` to `Recommend`, with `remark` (loop) |
| too little detail to verify | `insufficient`: `suggestedState` is `needs-info` |
| the grilling | `Question`, `Answer`, back (loop, unbounded: the maintainer may decline, which keeps what is established: `grilled`) |
| the brief is declined | `briefDeclined`: on without a comment |
| `needs-triage` without partial progress | `noComment`: the role alone |
| the maintainer declines another form, or refuses `Confirm` | `cancelled` end, nothing changed in the tracker (the source names no such end) |
| an output fails its check | `revise` back to the same state; `checkFailed` on the third (`Post`: on the second, and it re-reads the item only) |
| an agent fails | `failed` end |

Two sentences on one case: "an unlabeled issue normally goes to `needs-triage` first" and "Apply the outcome" (any state after a full triage). The run's own evaluation counts as `needs-triage`, so a full triage of an unlabeled item is usual, and an order on an unlabeled item is flagged (owner, question 1). Carried by `Gate` (orders) and `Judge` (triages), cases in `processes/cases.json`.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the repository (code, `GLOSSARY.md`, ADRs, `.out-of-scope/`) | `repo` | `fixtures/project/` |
| the issue tracker | `trackerConfig` | `fixtures/project/tracker/`, described by `docs/agents/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Interpret`, `Clarify`, `Pick`, `Resolve`, `Direct`, `Settle`, `Answer`, `AskWhy`, `AskBrief`, `Confirm` | `showAsked`, `itemNamed`, `clarified`, `cancelled`, `picked`, `listed` (`Pick`), `resolved`, `verifyAsked`, `settleAsked`, `redo`, `grillAsked`, `settled`, `answered`, `grilled` (`Answer`), `explained`, `briefWanted`, `briefDeclined`, `confirmed` (`Confirm`) |
| triager | `Survey`, `Inspect`, `Research`, `Recommend`, `Verify`, `Question`, `Draft`, `Post` | `unclear`, `waiting`, `listed` (`Survey`), `read`, `notFound`, `researched`, `recommended`, `confirmed` (`Verify`), `notConfirmed`, `insufficient`, `asking`, `grilled` (`Question`), `drafted`, `noComment`, `applied` |
| reporter (out of run: `needsInfo`) | – | – |
| (check) | `Setup`, `Interpret`, `Survey`, `Inspect`, `Research`, `Recommend`, `Verify`, `Question`, `Draft`, `Post` | `configured`, `unconfigured`, `revise`, `checkFailed`, `reask` |
| (decision) | `Roles`, `Weigh`, `Gate`, `Judge`, `Finish` | `conflicting`, `evaluating`, `overriding`, `whyUnknown`, `briefOffered`, `drafting`, `ordered`, `evaluated`, `unusual`, `clear`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `implemented`, `rejected` |

## Goals

- "The maintainer has the list they asked for" (`listed`): `Show`, from `Survey`'s `listing.md`.
- "the item carries the category and state role decided" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `implemented`, `rejected`): decided by the maintainer in `Settle`, or ordered through `Interpret`; applied by `Post`; told apart by `Finish`.
- "with the comment that state needs" (the same ends; none for `needsTriage` without progress, nor for `readyForAgent` with the brief declined): `Draft`, posted by `Post`.
- "else the end names why not": `unconfigured` (`Setup`: the labels were never mapped), `cancelled` (a form of the maintainer's declined), `checkFailed` (an agent's output failed its check to the bound), `failed` (an agent could not work).
- `Show`'s outcome "listing.md holds the list with its counts": `Survey`; "item is the item picked": `Pick`.
- Actions the source assigns: "post an agent brief comment", "post triage notes", "close the issue", "write to `.out-of-scope/`": the triager in `Post`; "updating `GLOSSARY.md`/ADRs inline": the triager in `Question`; "Recommend": the triager in `Recommend`; "pick": the maintainer in `Pick`.
