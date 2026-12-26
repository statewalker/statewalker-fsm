# MAPPING: the triage skill → `Triage`

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill). One process, `Triage`; no children (one item per run).

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Configure` | a decision on the `labels` parameter; `configured`, else `unconfigured` with `notice` |
| "describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work (classification): `listAsked`, `itemAsked`, `moveAsked`, `unmatched` |
| "Query the issue tracker and present three buckets"; "What's ready for agents to pick up?" | `Find/Discover` | agent work, read-only; the buckets are `constants.buckets`, or the one role asked about (`view`) |
| "oldest first", "tag each line `[PR]` or `[issue]`", "Show counts and a one-line summary per item. Let the maintainer pick" | `Find/Pick` | a person's step; the form's text sorts, counts and tags from `items`; a number outside the list is asked again |
| "Read the full issue or PR (… labels, author …)"; "Resolve a bare `#42` to an issue or PR" | `Inspect/Read` | agent work, read-only: kind, roles, reporter, activity since the last notes |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `Inspect/Conflict` | a person's step, before both an evaluation and a direct move |
| (engine) the two ways in: "Triage a specific issue or PR", "Quick state override" | `Inspect/Mode` | a decision on `mode`; `Inspect` groups the reading of where the item stands |
| "Gather context … Parse any prior triage notes … Explore the codebase … Run two checks" | `Evaluate/Gather` | agent work; one state's checklist: context.md, `resolved`, `outstanding`, `searchedIn`, `implementedAt`, `priorRejection` |
| "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Evaluate/Recommend` | agent work |
| "Wait for direction"; "present an updated picture before continuing" | `Evaluate/Direct` | a person's step showing the recommendation, both checks, what is settled and what is open |
| "Verify the claim … reproduce it … check it out, run the relevant tests" | `Evaluate/Verify` | agent work: `confirmed`, `refuted`, `insufficient` |
| "Report what happened"; "Grill (if needed)" | `Discuss/Decide` | a person's step: the report, then grill or an outcome |
| "call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time … updating `GLOSSARY.md`/ADRs inline" | `Discuss/Grill` | agent work, one call per round |
| (the maintainer's side of the grilling) | `Discuss/Answer` | a person's step; loop with `Grill` until `settled` or `stopped` |
| "The actual label strings … may differ"; "flag transitions that look unusual" | `Settle/Resolve` | (engine) a decision: role, labels, `flag` |
| "flag transitions that look unusual and ask before proceeding" | `Settle/Check` | a decision: `briefOpen`, `namedDirectly`, `unusual`, `cleared` |
| "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `Settle/AskBrief` | a person's step |
| "Confirm what you're about to do (role changes, comment, close), then act" | `Settle/Confirm` | a person's approval, showing the flag; also the gate of an unusual transition |
| "Apply the outcome" (which comment) | `Write/Dispatch` | (engine) a decision on `role` |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure … note why it can't be delegated" | `Write/Brief` | agent work, drafted before posting |
| "`needs-info`: post triage notes (template below)" | `Write/Notes` | agent work |
| "`wontfix` … with the comment depending on *why*" | `Write/Refuse` | agent work; the entry of a rejected enhancement in rejection.md |
| "`needs-triage`: apply the role. Optional comment if there's partial progress" | `Write/Progress` | a composed file (`write`) |
| "post", "apply the role", "close the issue", "write to `.out-of-scope/`" | `Post` | agent work, the one state changing the tracker |
| (engine) the state the item is left in | `Finish` | a decision on `role` |

`Find`, `Inspect`, `Evaluate`, `Discuss`, `Settle` and `Write` are phases grouping states that share data.

## Sentences moved, narrowed or left out

| source | where, why |
| --- | --- |
| "Every comment … **must** start with this disclaimer" | `constants.disclaimer`, checked by the rules of `Brief`, `Notes`, `Refuse`, `Progress`; the prompts give the exact line |
| "a PR is an issue with attached code, using the same roles, same states" | one chart; `kind` tells the prompts of `Gather` (the diff), `Verify` (check it out), `Brief` (next step on the diff, ready to merge), `Post` (`gh pr`) |
| "If this repo treats external pull requests as a request surface (see the issue-tracker config)"; "the tracker config defines who counts as external" | parameters `prsInScope`, `externalRule` |
| "This filter is discovery-only; an explicitly named PR is always triaged regardless of author" | the filter is in `Discover` only; `Read` says so |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameter `docs` (their folder), read by `Brief` and `Refuse`; short fakes in `fixtures/docs/` |
| "an unlabeled issue normally goes to `needs-triage` first" | `constants.usual`: a direct move from unlabeled elsewhere is flagged; an evaluated unlabeled item counts as in `needs-triage` (`Mode`), since the evaluation is that state. The label itself is not posted meanwhile |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `needs-info-replied` in `from`; `Mode` counts it as `needs-triage`. The reply is not waited for: the run ends at `needsInfo`, and a later invocation (the third bucket, or the item's number) takes it up |
| "The maintainer can override at any time" | each choice form offers every state; a new invocation with "move #42 to …" |
| "Every triaged issue should carry exactly one category role and one state role" | `Post`'s rule: both labels read back, none of `dropLabels` |
| "If found, it's an already-implemented `wontfix` (step 5)" | `Recommend`'s rule; `Direct` (`setAside`) goes to step 5 |
| "Capture everything resolved during grilling under "established so far"" | `Grill`'s rules add to `established`; the rule of `Notes` checks each sentence stands in the notes |
| "Don't re-ask resolved questions" | `Grill`'s and `Notes`' rules: no question in `established` |
| "Questions must be specific and actionable" | the prompts of `Notes` and `Grill`: no rule can judge it |
| "do **not** write to `.out-of-scope/`" (implemented), "Rejected (bug)" | `Refuse`'s rule: `kbPath` empty |
| "A confirmed verification makes a much stronger agent brief" | `report` and `codePath` are inputs of `Brief` |
| "disable-model-invocation", "The maintainer invokes `/triage`" | out of scope: the source's runtime; the invocation's words are the `request` parameter |
| one tracker | narrowed to a tracker with a `gh`-like CLI (`RESULT.md`) |

## Two sentences deciding one case

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" / "flag transitions that look unusual and ask before proceeding" | the override's own "Confirm what you're about to do" holds both: one form, `Confirm`, shows the flag (`cases.json` `Check`) |
| "apply the role directly" / step 5's comment per state | the comment is written after the confirmation (owner: fact); `ready-for-agent` asks first (`cases.json` `Dispatch`, `Check`) |
| "Verify the claim" before anything / "it's an already-implemented `wontfix` (step 5)" | `wontfix` and `needs-triage` go straight to step 5, unless the maintainer chooses `verify` (owner; `cases.json` `Direct`) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a list item not in the list; a blank answer | asked again (`reask`) in `Pick`, `Answer` |
| the maintainer closes the list | `shown` end |
| no such item in the tracker; a request naming nothing | `unmatched` end |
| a form of the evaluation declined | `unchanged` end; `Answer` declined: `stopped`, back to `Decide`; `AskBrief` declined: `briefSkipped` |
| `Confirm` rejected | `reconsidered`, back to `Decide`, for an evaluated item; `unchanged` for a direct move |
| an agent's output fails its check | `revise`, then `checkFailed` after three calls (two for `Post`, which corrects its record only) |
| the tracker refuses a part | `partlyApplied` end, naming what the tracker holds |
| an agent fails | `failed` end |
| loops | `Decide` → `Grill` → `Answer` → `Grill` … → `Decide`; `Confirm` → `Decide` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker, by its CLI | `tracker` | `fixtures/bin/gh` |
| the project's checkout (code, GLOSSARY.md, ADRs, `.out-of-scope/`) | `repo` | `fixtures/repos/tally` |
| the linked documents | `docs` | `fixtures/docs` |
| the skills `grilling`, `domain-modeling` | in `repo` (`.claude/skills/`) | none: the prompt says how to work without them |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Pick`, `Conflict`, `Direct`, `Decide`, `Answer`, `AskBrief`, `Confirm` | `picked`, `shown`, `resolved`, `unchanged`, `setAside`, `directed`, `grillAsked`, `decided`, `answered`, `stopped`, `briefAccepted`, `briefSkipped`, `confirmed` (`Confirm`), `reconsidered` |
| triage agent | `Interpret`, `Discover`, `Read`, `Gather`, `Recommend`, `Verify`, `Grill`, `Brief`, `Notes`, `Refuse`, `Post` | |
| reporter (out of run: `needsInfo`) | | |
| (check) | `Interpret`, `Discover`, `Read`, `Gather`, `Recommend`, `Verify`, `Grill`, `Brief`, `Notes`, `Refuse`, `Post` | `listAsked`, `itemAsked`, `moveAsked`, `unmatched`, `discovered`, `read`, `conflicting`, `gathered`, `recommended`, `confirmed` (`Verify`), `refuted`, `insufficient`, `asked`, `settled`, `written` (`Brief`, `Notes`, `Refuse`), `applied`, `partlyApplied`, `revise`, `checkFailed` |
| (decision) | `Configure`, `Mode`, `Resolve`, `Check`, `Dispatch`, `Finish` | `configured`, `unconfigured`, `toTriage`, `toMove`, `labelled`, `briefOpen`, `namedDirectly`, `unusual`, `cleared`, `briefDue`, `notesDue`, `refusalDue`, `progressDue`, `silent`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` |
| (handler) | `Progress` | `written` (`Progress`) |

## Goals

- "it carries exactly one category label and one state label" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`): `Settle` (which labels), `Post` (applied and read back), `Finish` (the end).
- "its comment is posted when its state asks for one" (the same ends): `Write` (drafted and checked), `Post`.
- "it is closed when the state is wontfix" (`wontfix`): `Post`.
- "items holds the list" (`shown`): `Find`.
- "notice says why triage could not start" (`unconfigured`, `unmatched`): `Configure`, `Interpret`, `Inspect`.
- the tracker is as it was, by the maintainer's word (`unchanged`): `Inspect`, `Evaluate`, `Discuss`, `Settle`.
- a part was refused, its reason naming what the tracker holds (`partlyApplied`): `Post`.
- an agent's work never passed its check (`checkFailed`), or failed (`failed`): any agent state.
- `Find`: "items … with its bucket" by `Discover`; "the one the maintainer picked" by `Pick`.
- `Inspect`: "kind, title, reporter and category" by `Read`; "the single state" by `Read`, by `Conflict` when the labels conflicted; "counts as needs-triage" by `Mode`.
- `Evaluate`: what the two checks and earlier notes show by `Gather`; the recommendation by `Recommend`; "category and target" by `Direct`; "verification and report" by `Verify`.
- `Discuss`: "target" by `Decide`; "established", "docsChanged" by `Grill` from the answers of `Answer`.
- `Settle`: the role and labels by `Resolve`; what must be asked by `Check`; the brief by `AskBrief`; the confirmation by `Confirm`.
- `Write`: "commented" by `Dispatch`; comment.md by `Brief`, `Notes`, `Refuse`, `Progress`; rejection.md and kbPath by `Refuse`.
- actions the source assigns: post the comment, apply the roles, close, write to `.out-of-scope/`: `Post` (triage agent); update `GLOSSARY.md` and ADRs: `Grill` (triage agent); pick, direct, decide, confirm: `Pick`, `Direct`, `Decide`, `Confirm` (maintainer).
