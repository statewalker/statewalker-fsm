# MAPPING

Source: `evals/scenarios/s3-triage-skill/source.md` (the agent skill "Triage"). One process, `IssueTriage`; one run handles one request.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Setup` | a decision on the parameter `labels`; the notice is the output `message` |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work, checked, bounded; the words are the parameter `request` |
| "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `List` | agent work; the counts, the order and the `[PR]` tags are made by its rule's `set` |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `Pick` | a person's step, asked until it is on the list |
| "Read the full issue or PR … Parse any prior triage notes"; "check whether the reporter has answered any outstanding questions" | `ReadItem` | agent work, checked, bounded |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Sort`, `AskRole` | a decision, a person's step; before the codebase is explored |
| (engine) evaluation or quick override | `Sort` | a decision on `mode` |
| "Explore the codebase … Run two checks: (a) redundancy … (b) prior rejection" | `Explore` | agent work, checked, bounded |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Recommend` (writes it), `Decide` (shows it) | agent work, a person's step |
| "Wait for direction" | `Decide` | a person's choice: verify, grill, apply |
| "Verify the claim. Before any grilling, check that the claim holds up … Report what happened" | `Verify`, reported in `Decide` | agent work, checked, bounded |
| "Grill (if needed) … a round of questions at a time, sharpening domain terms and updating GLOSSARY.md/ADRs inline" | `Grill`, `Answer` | agent work and a person's step, in a loop |
| "flag transitions that look unusual and ask before proceeding" | `Judge`, `Confirm` | a decision after every setter of `targetState` (`Interpret`, `Decide`), a person's step |
| "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling" | `Judge`, `Confirm` | the same form, always asked for a direct move |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `OfferBrief` | a person's step |
| (engine) which comment the state asks for | `Choose` | a decision |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure … but note why it can't be delegated" | `Brief` | agent work: the draft, checked before it is posted |
| "`needs-info`: post triage notes (template below)"; "Optional comment if there's partial progress" | `Notes` | agent work: the draft |
| "`wontfix`, close the issue, with the comment depending on why" | `Closing` | agent work: the draft, one rule per reason |
| "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `KeepRejection` | a write |
| "Apply the outcome: post … close … apply the role" | `Post` | agent work on the tracker, its record checked |
| (engine) the state the item is left in | `Landed` | a decision, one end per state |

## Sentences moved, or left out

| source | where |
| --- | --- |
| "a PR is an issue with attached code, using the same roles, same states" | one chart for both; the kind is in `item.md`; the deltas in the prompts of `ReadItem` (diff), `Verify` (check it out), `Recommend`, `Brief` |
| "Resolve a bare #42 to an issue or PR per the tracker config" | `ReadItem`'s prompt: its number is one or the other |
| "Every comment … must start with this disclaimer" | the root's constant `disclaimer`, checked in `Brief`, `Notes`, `Closing` |
| "Every triaged issue should carry exactly one category role and one state role" | `Post`'s rule: two roles, the chosen ones |
| "The actual label strings used in the issue tracker may differ" | the parameter `labels`, read by the agents that touch the tracker |
| "tag each line `[PR]` or `[issue]`"; "only external PRs" | `List`: parameters `prsInScope`, `externalRule`; path `attention-pick` `forms` |
| "an explicitly named PR is always triaged regardless of author" | `ReadItem`'s prompt |
| "report where you looked" | `Explore`: `lookedAt` and a section |
| "using the project's domain glossary, respecting ADRs in the area" | `Explore`'s prompt |
| "If found, it's an already-implemented wontfix (step 5)" | `Recommend`'s rule |
| "insufficient detail (a strong needs-info signal)" | `Decide`'s default state |
| "Don't re-ask resolved questions" | `established` shown to `Recommend`, `Grill`, `Notes`, said in their prompts |
| "present an updated picture before continuing" | `Decide` shows `established` and `openQuestions`; path `conflict-notes` `forms` |
| "call the Skill tool twice, for grilling and domain-modeling" | `Grill`'s prompt and tools |
| "Capture everything resolved during grilling under established so far" | `Notes`' rule: every statement of `established` |
| "Questions must be specific and actionable, not 'please provide more info'" | `Notes`' rule refuses the phrase; the rest is its prompt's |
| "do not write to `.out-of-scope/`" (already implemented) | only `rejectionToKeep` leads to `KeepRejection` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | out of run: the reply starts another run, whose list shows the item (`List`, the third bucket) |
| "disable-model-invocation: true" | out of scope: only the source's runtime needs it |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no label mapping | `unconfigured` end |
| the request is no triage work | `unmatched` end (assumed) |
| a role query, an empty list, or nothing picked | `shown` end |
| no such item | `notFound` end (assumed) |
| the maintainer declines `AskRole`, `Decide` or `Confirm`, or stops a direct move | `cancelled` end, nothing changed (assumed; owner's answer 4) |
| the maintainer stops an unusual transition of an evaluation | `reconsider` back to `Decide` (owner's answer 4); path `unusual-reconsider` `route` |
| the maintainer declines a round of questions | `grilled`: on to `Decide` with what is established |
| the maintainer declines `OfferBrief` | `goAhead` without a brief |
| "Before any grilling" against "maintainer can override at any time" | the order chosen: applying is offered before verification, grilling is not (owner's answer 3); path `evaluate-grill` `visits` |
| "trust them and apply the role directly" against "Confirm what you're about to do" | the order chosen: one confirmation, no evaluation; path `move-no-brief` `route` |
| an answer that fits no rule | `reask` to the same form (`Pick`, `AskRole`, `Decide`, `Answer`, `Confirm`; unbounded: the maintainer may decline) |
| an agent's output fails its check | `revise` to the same state, `checkFailed` on the third (`Post`: the second, re-reading only) |
| an agent fails | `failed` end |
| loops | `Decide` with `Verify`; `Decide` with `Grill` and `Answer`; `Confirm` back to `Decide`; `AskRole` back to `Sort` |

## Outside resources

| resource | in the run |
| --- | --- |
| the issue tracker | parameter `tracker`, through `gh`; fake `fixtures/bin/gh` |
| the project's code, `GLOSSARY.md`, ADRs, `.out-of-scope/` | parameter `codebase`, read only; what the process writes are outputs at the same relative paths; fake `fixtures/codebase` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (not given) | parameters `agentBriefDoc`, `outOfScopeDoc`; short fakes in `fixtures/docs` |
| the issue-tracker config | parameters `labels`, `prsInScope`, `externalRule` |
| the skills "grilling" and "domain-modeling" | named in `Grill`'s prompt, which works without them |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Pick`, `AskRole`, `Decide`, `Answer`, `Confirm`, `OfferBrief` | `picked`, `shown` (`Pick`), `roleChosen`, `cancelled`, `verify`, `grill`, `directed`, `answered`, `grilled` (`Answer`), `askBrief`, `goAhead` (`Confirm`, `OfferBrief`), `reconsider` |
| triager | `Interpret`, `List`, `ReadItem`, `Explore`, `Recommend`, `Verify`, `Grill`, `Brief`, `Notes`, `Closing`, `Post` | `listAsked`, `itemNamed`, `moveAsked`, `unmatched`, `listed`, `shown` (`List`), `itemRead`, `notFound`, `explored`, `recommended`, `verified`, `asking`, `grilled` (`Grill`), `briefed`, `noted`, `explained`, `rejectionToKeep`, `posted` |
| reporter (out of run: `needsInfo`) | – | – |
| AFK agent (out of run: `readyForAgent`) | – | – |
| human implementer (out of run: `readyForHuman`) | – | – |
| (decision) | `Setup`, `Sort`, `Judge`, `Choose`, `Landed` | `configured`, `unconfigured`, `conflict`, `evaluate`, `move`, `direct`, `unusual`, `goAhead` (`Judge`), `noComment`, `toBrief`, `toNotes`, `toClosing`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` |
| (handler) | `KeepRejection` | `kept` |
| (check) | `Interpret`, `List`, `ReadItem`, `Explore`, `Recommend`, `Verify`, `Grill`, `Brief`, `Notes`, `Closing`, `Post` | `revise`, `checkFailed` |

## Goals

- "the list is shown" (`shown`): `List`, `Pick`.
- "the item carries one category role and one state role" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`): `Decide` or `Confirm` (the roles), `Post` (the tracker), `Landed` (the end).
- "with the comment its state asks for": `Brief` (`readyForAgent`, `readyForHuman`), `Notes` (`needsInfo`, `needsTriage` with partial progress), `Closing` and `KeepRejection` (`wontfix`), posted by `Post`.
- Nothing changed: `unconfigured` (`Setup`), `unmatched` (`Interpret`), `notFound` (`ReadItem`), `cancelled` (`AskRole`, `Decide`, `Confirm`).
- The work failed: `failed`, `checkFailed` (any triager state; after `Post`, the tracker may hold part of the work).
- "updating GLOSSARY.md/ADRs": `Grill`, triager. "flag transitions that look unusual": `Judge`, `Confirm`.
