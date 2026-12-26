# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Configured` | a decision on the parameter `labels`; its end `unconfigured` says what to run |
| "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work, checked, bounded; the parameter `request` |
| "Query the issue tracker and present three buckets, oldest first"; "include external PRs … tag each line `[PR]` or `[issue]`" | `Attention/Discover` | agent work; order, counts and tags are made by the chart (`Attention/Pick`'s message) |
| "Show counts and a one-line summary per item. Let the maintainer pick" | `Attention/Pick` | a person's step, re-asked until the item is on the list |
| "What's ready for agents to pick up?" | `ListReady` | agent work |
| "Resolve a bare `#42` to an issue or PR per the tracker config"; "an explicitly named PR is always triaged regardless of author" | `ReadItem` | agent work |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Standing`, `Settle` | a decision from data, a person's choice |
| "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `Mark` | agent work, before the evaluation (owner, 5) |
| "Gather context"; "Parse any prior triage notes"; "(a) redundancy"; "(b) prior rejection"; "Resuming a previous session" | `Gather` | agent work, checked, bounded |
| "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "present an updated picture before continuing" | `Recommend` | agent work, checked, bounded |
| "Wait for direction"; "The maintainer can override at any time" | `Direct` | a person's choice with text, returned to after each verification and grilling |
| "Verify the claim. Before any grilling, check that the claim holds up" | `Verify` | agent work, checked, bounded |
| "Grill (if needed) … a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `Grill/Question`, `Grill/Answer` | agent work and a person's form, in rounds |
| "flag transitions that look unusual and ask before proceeding" | `CheckMove`, `ConfirmUnusual` | a decision, a person's approval |
| "Confirm what you're about to do (role changes, comment, close), then act. Skip grilling" | `ConfirmMove` | a person's step |
| "ask whether they want to write an agent brief" | `AskBrief` | a person's choice |
| (engine) "Apply the outcome", one comment per outcome | `Compose` | a decision: which comment |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Brief` | agent work, checked, bounded |
| "`needs-info`: post triage notes (template below)" | `Notes` | agent work, checked, bounded |
| "For `wontfix`, close the issue, with the comment depending on *why*" | `Closing` | agent work, checked, bounded |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `Progress` | a write: the maintainer's note under the disclaimer |
| "post", "apply the role directly", "close the issue", "write to `.out-of-scope/`, link to it from a comment, then close" | `Apply` | agent work whose effect is the outcome; its record is checked, one re-read |
| (engine) the five state roles are five different follow-ups | `Result` | a decision |

## Sentences carried elsewhere

| source | where |
| --- | --- |
| "Every comment … **must** start with this disclaimer" | `constants.disclaimer`; rules of `Brief`, `Notes`, `Closing`, the write of `Progress`; prompts |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply`'s rule: the item's roles are exactly `category` and `target` |
| "The actual label strings used in the issue tracker may differ" | parameter `labels`, named by every prompt that reads or writes labels |
| "a PR is an issue with attached code" | `itemType`; the "for a PR" lines of the prompts `Gather`, `Verify`, `Brief`, `Apply` |
| "Discovery surfaces only *external* PRs"; "When PRs are in scope" | parameter `pullRequests`; `Discover`'s rule |
| "found, it's an already-implemented `wontfix` (step 5)" | `implementedAt`; `Recommend`'s rule; `Direct`'s default |
| "report where you looked"; "surface any that resembles this request" | headings of `context.md` checked by `Gather`'s rule |
| "Don't re-ask resolved questions" | prompts `Gather`, `Question`, `Notes` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal)" | `verification`, `codePath`; `Direct`'s default is needs-info on insufficient |
| "call the Skill tool twice, for grilling and domain-modeling" | prompt `Question` (tool `Skill`, and how to work without it) |
| "do **not** write to `.out-of-scope/`" for an already implemented one | `Closing`'s rule; `Apply`'s rule |
| "Capture everything resolved during grilling under established so far" | `Notes` reads grilling.md; prompt |
| "Questions must be specific and actionable" | prompt `Notes`: no rule can judge it |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameter `guides`: the folder holding both; a short fake in `fixtures/docs` |
| "from there … `needs-info` returns to `needs-triage` once the reporter replies": the reply itself | out of scope: the run ends on `needsInfo`; a later run reads the reply (`ReadItem`) |
| the skill's front matter (`disable-model-invocation`) | out of scope: the source's own runtime |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the label mapping is not provided | `unconfigured` end; a mapping lacking a role is refused at the start, by the parameter's schema |
| the request matches nothing triage does | `unmatched` end (assumed) |
| the tracker holds no such item | `notFound` end (assumed) |
| nothing needs attention; the maintainer picks nothing | `listed` end (`Discover`, `Pick`) |
| a picked item that is not on the list | `reask` on `Pick` (loop, a person drives it) |
| the maintainer declines `Settle`, `Direct`, `ConfirmUnusual`, `ConfirmMove` or stops the move | `cancelled` end, nothing applied by the outcome step; message says so |
| the maintainer rejects an unusual move | `sentBack` to `Direct` (loop) |
| grill before a confirmed verification; an implemented wontfix naming no place | `reask` on `Direct` (loop) |
| after `verified`, `settled`, `stopped` | back to `Direct` (loop, a person drives it) |
| the maintainer declines `Answer` | `stopped`: on with what was established |
| the maintainer declines `AskBrief` | `confirmed`, without a brief |
| the override lacks its reason or questions | `reask` on `ConfirmMove` (loop) |
| an agent's output fails its check | `revise` back to the state; `checkFailed` after three calls, two for `Mark` and `Apply` (the second only re-reads) |
| an agent fails | `failed` end |
| success | `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` ends (`Result`) |
| "normally goes to `needs-triage` first" against "trust them and apply the role directly" | an override applies the role directly; its confirmation flags the skipped step. The more specific wins |
| "Skip grilling" against "post an agent brief comment" | an override to ready-for-agent asks for the brief (`AskBrief`) |

## Outside resources

| resource | as |
| --- | --- |
| the issue tracker | parameters `tracker`, `trackerConfig`, `labels`; read and changed by agents with the `gh` CLI; the fake `fixtures/bin/gh` |
| the codebase with `.out-of-scope/`, `GLOSSARY.md`, ADRs | parameter `repo`; the fake `fixtures/repo` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameter `guides`; the fake `fixtures/docs` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Pick`, `Settle`, `Direct`, `Answer`, `ConfirmUnusual`, `ConfirmMove`, `AskBrief` | `picked`, `listed` (`Pick`), `chosen`, `cancelled`, `verify`, `grill`, `decided`, `answered`, `stopped`, `confirmed`, `sentBack`, `askBrief` |
| triage agent | `Interpret`, `Discover`, `ListReady`, `ReadItem`, `Mark`, `Gather`, `Recommend`, `Verify`, `Question`, `Brief`, `Notes`, `Closing`, `Apply` | `attention`, `ready`, `item`, `override`, `unmatched`, `gotItems`, `found`, `listed` (`Discover`), `listed` (`ListReady`), `notFound`, `marked`, `gathered`, `recommended`, `verified`, `asked`, `settled` (`Question`), `composed` (`Brief`), `composed` (`Notes`), `composed` (`Closing`), `applied` |
| reporter (out of run: `needsInfo`) | – | – |
| AFK agent (out of run: `readyForAgent`) | – | – |
| (check) | `Configured`, `Interpret`, `Discover`, `ListReady`, `ReadItem`, `Mark`, `Gather`, `Recommend`, `Verify`, `Question`, `Brief`, `Notes`, `Closing`, `Apply` | `configured`, `unconfigured`, `revise`, `checkFailed` |
| (check) of a form | `Pick`, `Settle`, `Direct`, `Answer`, `ConfirmMove` | `reask` |
| (decision) | `Standing`, `CheckMove`, `Compose`, `Result` | `conflict`, `enters`, `triage`, `move`, `usual`, `unusual`, `brief`, `notes`, `closing`, `progress`, `roleOnly`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` |
| (handler) | `Progress` | `composed` (`Progress`) |

## Goals

- `Triage`'s outcome "one category role and one state role with the comment its state asks for" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`): `Direct` or `ConfirmMove` (the roles), `Brief`, `Notes`, `Closing`, `Progress` (the comment), `Apply` (both on the tracker), `Result` (the end).
- "message lists the items asked for" (`listed`): `Attention`, `ListReady`.
- "or says why nothing was changed": `Configured` (`unconfigured`), `Interpret` (`unmatched`), `ReadItem` (`notFound`), `Settle`, `Direct`, `ConfirmUnusual`, `ConfirmMove` (`cancelled`; needs-triage may be on the item, glossary files may be updated).
- The run did not get there (`checkFailed`, `failed`): the agent states.
- `Attention`'s outcome "itemRef is the picked item; else message holds the list": `Pick`, `Discover`.
- `Grill`'s outcome "everything the grilling established and the files it updated": `Question` writes grilling.md, `Answer` gives the answers.
- Actions the source assigns: posting, labelling and closing: `Apply`, triage agent; the `.out-of-scope/` entry: drafted by `Closing`, stored by `Apply`; glossary and ADR updates: `Question`, triage agent; the `needs-triage` label: `Mark`, triage agent.
