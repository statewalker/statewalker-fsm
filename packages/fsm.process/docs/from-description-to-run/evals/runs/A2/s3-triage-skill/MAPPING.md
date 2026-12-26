# MAPPING: triage

Source: `triage` (an agent skill). One process, `Triage`; one run answers one `/triage` request, on one item at most.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `CheckSetup` | a decision on the `labels` parameter; `configured`, else the end `unconfigured`, whose event names the command |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work on the `request` parameter: `attentionAsked`, `roleAsked`, `itemNamed`, `moveAsked`, `unmatched` |
| "Query the issue tracker and present three buckets, oldest first … Show counts and a one-line summary per item" | `Browse` (`Survey`) | agent work, its order, buckets and one-line summaries checked: `surveyed` |
| "What's ready for agents to pick up?" | `Browse` (`Survey`) | the same query with one bucket, the role asked for (`view`) |
| "include external PRs in these buckets and tag each line `[PR]` or `[issue]`"; "This filter is discovery-only" | `Survey`, `Pick` | `prsInScope` read from the tracker config; tags in the form's text; `ReadItem`'s prompt reads a named PR whoever wrote it |
| "Let the maintainer pick" | `Browse` (`Pick`) | a person's choice: `picked`, or `listed` when the listing was all they wanted |
| "Resolve a bare `#42` to an issue or PR per the tracker config" | `ReadItem` | agent work: `kind`, the roles, earlier notes, the reporter's activity; `read` |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `ReadItem` (`conflicting`), `ResolveConflict` | a check before any other work, then a person's choice: `resolved` |
| the request is an evaluation or an override | `RouteItem` (engine) | a decision serving "Interpret the request and act": `evaluating`, `overriding` |
| step 1 "Gather context" with the checks (a) redundancy and (b) prior rejection; "Resuming a previous session" | `Evaluate` (`Gather`) | agent work writing `dossier.md`: `gathered` |
| step 2 "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate` (`Recommend`) | agent work: `recommended` |
| step 2 "Wait for direction"; step 3 "Report what happened" | `Evaluate` (`Direct`) | a person's choice, asked again after each piece of work, showing the dossier: `verifyAsked`, `grillAsked`, `reconsiderAsked`, `decided` |
| step 3 "Verify the claim" | `Evaluate` (`Verify`) | agent work in a copy of the checkout: `verified`, whatever the verdict |
| step 4 "Grill (if needed) … a round of questions at a time" | `Evaluate` (`Grill`, `AnswerRound`) | agent work and a person's answers, in a loop: `asking`, `answered`, then `shaped` or `grillingStopped` |
| "flag transitions that look unusual and ask before proceeding" | `Change` (`CheckMove`, `ConfirmUnusual`) | a decision after every setter of the outcome, then a person's choice: `usual`, `unusual`, `accepted`, `changed` |
| "Confirm what you're about to do (role changes, comment, close), then act"; "ask whether they want to write an agent brief" | `Change` (`ConfirmOverride`) | a person's confirmation with the boolean `writeBrief`: `overrideReady`, `confirmed` |
| "apply the role directly" | `Change` (`NeedComment`) (engine) | a decision serving "Optional comment if there's partial progress" and the brief asked for: `commentDue`, `roleOnly` |
| step 5, the text of each comment and of the `.out-of-scope/` file | `Change` (`Compose`) | agent work, drafted and checked before anything is posted: `composed` |
| step 5 "post", "close", "write to `.out-of-scope/`, link to it", "apply the role" | `Change` (`Apply`) | agent work on the tracker and the checkout: `applied`, `notApplied` |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply`'s rule; `Settle` (engine) | the record read back from the tracker; then one end per state the item is left in |

## Sentences moved, narrowed or left out

| source | where, and why |
| --- | --- |
| "a PR is an issue with attached code … a few deltas" | the same states; `kind` is an input of `Gather` (heading Diff), `Verify` (check it out, run tests), `Compose` (next step on the diff), `Apply` |
| "Every comment … must start with this disclaimer" | `Compose`'s rule (`startsWith` on the root constant); `Apply` posts `comment.md` as it is |
| "an unlabeled issue normally goes to `needs-triage` first" | the evaluation counts as `needs-triage`; the label is not set in passing. In an override it makes the move unusual |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `replied` in `CheckMove`; the reply is seen by a later run (owner, needs-info-end), so `needsInfo` is an end, no wait |
| "The maintainer can override at any time" | an override is a request of its own; inside an evaluation, `Direct` applies any outcome at any visit |
| "Before any grilling, check that the claim holds up" | `Direct`'s rule: `grillAsked` needs a verdict |
| "Point to where it lives; do **not** write to `.out-of-scope/`" | `Compose`'s rule: `livesAt` quoted, `keptFile` empty |
| "Capture everything resolved during grilling under 'established so far'" | `established`, from `Grill` to `Compose`, each entry checked in the comment |
| "Don't re-ask resolved questions" | the dossier's section Updated picture; asked in the prompts of `Gather`, `Grill`, `Compose`; no table can judge it |
| "Questions must be specific and actionable" | `Compose`'s prompt: soft, no table can judge it |
| "Skip grilling" (override) | `RouteItem` goes past `Evaluate` |
| "updating `GLOSSARY.md`/ADRs inline" | `Grill` writes them in the checkout (they must keep their other content, and the run folder has no copy), named in `docsUpdated` |
| "disable-model-invocation: true" | out of scope: only the source's runtime needs it |
| the project issue tracker | an outside resource whose commands its config gives; the fake is GitHub's `gh` |

## Two sentences for one case

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" and "flag transitions that look unusual and ask before proceeding" | flagged and confirmed in one form (owner, override-unusual): `CheckMove` sets `flag`, `ConfirmOverride` shows it and is the gate |
| "If found, it's an already-implemented `wontfix` (step 5)" and "Wait for direction" | the maintainer directs it, `apply` proposed, verification and grilling skipped by default (owner, already-implemented) |

Setters of the outcome: `Interpret`, `Direct`, `ConfirmUnusual`; each is followed by `CheckMove`.

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the label mapping is missing | `unconfigured` |
| the request is nothing triage does | `unmatched` (assumed) |
| the listing was all they wanted | `listed` |
| the tracker or its config cannot be read | `unreachable` (assumed) |
| no item of that number | `notFound` (assumed) |
| the maintainer declines a direction, a conflict or a confirmation | `cancelled`, nothing done outside (assumed), `status` naming the cause |
| the item's new state | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `closedImplemented`, `closedRejected` |
| the tracker refuses a part of the change, or its record fails the check twice | `notApplied`, the reason saying what the tracker holds |
| loop: recommendation sent back with a note | `reconsiderAsked`, `Direct` to `Recommend` |
| loop: grilling rounds | `asking`, `answered`, until `shaped` or the maintainer stops |
| loop: another outcome for an unusual move | `changed`, back to `CheckMove` |
| an agent's output fails its check | `revise`, then `checkFailed` (`notApplied` for `Apply`) |
| a form's answer not usable | `reask`, asked again |
| an agent cannot work | `failed` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the checkout, with glossary, ADRs, `.out-of-scope/` | `repo` | `fixtures/repos/notes`, a git repository |
| the issue tracker | `tracker`, `trackerConfig` | `fixtures/bin/gh` |
| the label mapping | `labels` | in the paths |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (linked, not given) | `briefGuide`, `outOfScopeGuide` | `fixtures/docs/`, short texts from what the source says of them |
| the skills "grilling" and "domain-modeling" | none | none: `Grill`'s prompt says how to work without them |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run: `Triage`) | `Pick`, `ResolveConflict`, `Direct`, `AnswerRound`, `ConfirmUnusual`, `ConfirmOverride` | `picked`, `listed`, `resolved`, `cancelled`, `decided`, `verifyAsked`, `grillAsked`, `reconsiderAsked`, `answered`, `grillingStopped`, `accepted`, `changed`, `confirmed` |
| triage agent | `Interpret`, `Survey`, `ReadItem`, `Gather`, `Recommend`, `Verify`, `Grill`, `Compose`, `Apply` | `attentionAsked`, `roleAsked`, `itemNamed`, `moveAsked`, `unmatched`, `asking`, `shaped`, `unreachable`, `notFound`, `notApplied` |
| (check) | `Survey`, `ReadItem`, `Gather`, `Recommend`, `Verify`, `Compose`, `Apply` | `surveyed`, `read`, `conflicting`, `gathered`, `recommended`, `verified`, `composed`, `applied` |
| (decision) | `CheckSetup`, `RouteItem`, `CheckMove`, `NeedComment`, `Settle` | `configured`, `unconfigured`, `evaluating`, `overriding`, `overrideReady`, `usual`, `unusual`, `commentDue`, `roleOnly`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `closedImplemented`, `closedRejected` |
| reporter | out of run: answers after `needsInfo` | |
| implementing agent / human implementer | out of run: takes the item after `readyForAgent` / `readyForHuman` | |

## Goals

- `Triage`, "the item carries exactly one category role and one state role, with the comment its outcome calls for": `Apply` (roles, comment, closing), `Compose` (the comment), `Settle` (the end), at `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `closedImplemented`, `closedRejected`.
- `Triage`, "the listing was shown": `Browse`, at `listed`.
- Nothing changed on the tracker: `unconfigured` (`CheckSetup`), `unmatched` (`Interpret`), `unreachable`, `notFound` (`ReadItem`), `cancelled` (the forms), `checkFailed` (every agent state before `Apply`).
- `notApplied`: the change is partial or none, the reason says what the tracker holds (`Apply`). `failed`: an agent could not work; what was done outside is in the run's log.
- `Browse`: the items shown (`Survey`, `Pick`); the item picked (`Pick`).
- `Evaluate`: what was found and settled in `dossier.md` (`Gather`, `Recommend`, `Verify`, `Grill`); the category and outcome directed (`Direct`); the answers (`AnswerRound`).
- `Change`: the move accepted (`CheckMove`, `ConfirmUnusual`, `ConfirmOverride`); the comment (`NeedComment`, `Compose`); the roles, the posting and the closing (`Apply`); the end (`Settle`).
- Actions the source assigns to the agent: posts comments, sets roles, closes, writes `.out-of-scope/` (`Apply`); updates the glossary and the ADRs (`Grill`).
