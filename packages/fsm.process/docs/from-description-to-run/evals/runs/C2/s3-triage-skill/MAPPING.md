# MAPPING

Source: the `triage` agent skill. One process, `Triage`; one agent role, the triager. There was no analyst model and no owner's answer: every reading below marked "decided" is the designer's.

## Stages

| source | state | kind |
| --- | --- | --- |
| "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `Configured` | a decision on `labels`; missing: `setup.md`, end `unconfigured` |
| "describes what they want in natural language. Interpret the request and act" | `Interpret` | agent work: classifies `request` |
| "What's ready for agents to pick up?" | `Lookup` | agent work: `listing.md` |
| "Query the issue tracker and present three buckets, oldest first" | `Survey` (in `Attention`) | agent work: three lists, order and reporter activity checked |
| "Show counts and a one-line summary per item"; "tag each line `[PR]` or `[issue]`" | `Show` (in `Attention`) | composed from the lists: `attention.md` |
| "Let the maintainer pick" | `Pick` (in `Attention`) | a person's step |
| "Read the full issue or PR"; "Resolve a bare `#42` to an issue or PR per the tracker config" | `ReadItem`, `Gather` | agent work: first the labels and dates (what a conflict or an override needs), then the whole |
| (engine) serves "Triage a specific issue" and "Quick state override" | `RouteItem` | a decision |
| "If state roles conflict, flag it and ask the maintainer before doing anything else" | `ResolveRoles` | a person's step, before evaluating or overriding |
| "Gather context", "redundancy", "prior rejection", "Parse any prior triage notes" | `Gather` | agent work: `context.md` with a heading for each |
| "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary" | `Recommend` | agent work: `recommendation.md` |
| "Wait for direction" | `Direct` | a person's step: the state, the category, and whether to verify or apply |
| "Verify the claim. Before any grilling, check that the claim holds up" | `Verify` | agent work: `verification.md`, `result` |
| "Report what happened: confirmed (with code path), failed, or insufficient detail" | `Settle` | a person's step showing the report; the choice of grilling or applying |
| "Grill (if needed)", "a round of questions at a time" | `Grill`, `Answer` | agent work and a person's step, in a loop |
| "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `Grill` | agent work in the repository; `docsUpdated` records the files |
| "ask whether they want to write an agent brief" | `OfferBrief` | a person's step, on an override to `ready-for-agent` |
| "with the comment depending on *why*", on an override that gives no reason | `AskReason` | a person's step |
| "flag transitions that look unusual and ask before proceeding" | `CheckTransition`, `ConfirmUnusual`; `ConfirmMove` for an override | a decision, a person's step |
| "Confirm what you're about to do (role changes, comment, close), then act" | `ConfirmMove` | a person's step on every override |
| (engine) serves "Apply the outcome" | `ChooseComment` | a decision by outcome |
| "`ready-for-agent`: post an agent brief comment"; "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `WriteBrief` | agent work, checked before posting |
| "`needs-info`: post triage notes"; "`needs-triage`: apply the role. Optional comment if there's partial progress" | `WriteNotes` | agent work, checked before posting |
| "Already implemented", "Rejected (bug)", "Rejected (enhancement)" | `WriteClosing` | agent work, checked before posting |
| "Apply the outcome": post, label, write to `.out-of-scope/`, close | `Apply` | agent work whose effect is outside; returns a record |
| (engine) one end per state role | `Finish` | a decision |

## Sentences carried by a prompt, a check, or left out

| source | where |
| --- | --- |
| "Every comment or issue posted ... must start with this disclaimer" | the root's constant `disclaimer`; `WriteBrief`, `WriteNotes`, `WriteClosing` check that `comment.md` starts with it |
| "Every triaged issue should carry exactly one category role and one state role" | `Apply` prompt (removes every other) and its check; the category is chosen in `Direct`, `Settle` or `ConfirmMove` |
| "The actual label strings used in the issue tracker may differ" | parameter `labels` |
| "a PR is an issue with attached code" | `kind`, in the prompts of `Gather`, `Verify`, `Recommend`, `WriteBrief` |
| "`ready-for-human` means it's ready for a human to merge" | `Recommend` and `WriteBrief` prompts |
| "include external PRs in these buckets"; "Discovery surfaces only *external* PRs" | `Survey` prompt, by the tracker config |
| "an explicitly named PR is always triaged regardless of author" | `ReadItem` prompt; `Pick` takes any number |
| "search ... by domain concept", "report where you looked" | `Gather` prompt; `searched` must not be empty; `recommendation.md` |
| "using the project's domain glossary, respecting ADRs in the area" | `Gather` prompt |
| "call the Skill tool twice, for "grilling" and "domain-modeling"" | `Grill` prompt, `Skill` in its tools |
| "do **not** write to `.out-of-scope/`" (already implemented) | `WriteClosing` check: `outOfScopePath` is empty; `Apply` check: `filed` equals it |
| "write to `.out-of-scope/`, link to it from a comment, then close" | `WriteClosing` check; the order in the `Apply` prompt |
| the needs-info template; "Questions must be specific and actionable" | `WriteNotes` prompt; its check finds both parts and each question |
| "Capture everything resolved during grilling under "established so far"" | `grilling.md`, an input of `WriteNotes`; its prompt |
| "check whether the reporter has answered any outstanding questions, and present an updated picture before continuing. Don't re-ask resolved questions" | `replied`, `priorNotes`; `Gather`; `recommendation.md` "Since the last triage notes" (checked), shown by `Direct`; `Grill` and `WriteNotes` prompts |
| "an unlabeled issue normally goes to `needs-triage` first" | decided: the evaluation is that stage, so an evaluated unlabeled item may go to any state; an override skipping it is flagged by `ConfirmMove` |
| "`needs-info` returns to `needs-triage` once the reporter replies" | `CheckTransition` and `ConfirmMove`: usual when `replied`; the reply itself is `out of scope`: the run ends at `needsInfo` and the maintainer invokes triage again |
| "Skip grilling" (override) | `RouteItem` sends an override past `Gather` to `Settle`, to `ConfirmMove` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | parameters `briefGuide`, `outOfScopeGuide`; the texts were not given: fakes in `fixtures/docs` |
| "describes what they want in natural language", the words beyond the item and the state | `direction`: `Interpret` returns it, `Direct` and `AskReason` show it to be changed, `ConfirmMove` shows it, the three writers follow it (their prompts); a rejection named by the request needs its reason there (checked) |
| "Resuming a previous session", on an override | `priorSummary` from `ReadItem`, shown by `ConfirmMove` |

## Two sentences on one case

| sentences | order chosen |
| --- | --- |
| "trust them and apply the role directly" / "Confirm what you're about to do ... then act" / "flag transitions that look unusual and ask" | every override has one confirmation, `ConfirmMove`, which carries the flag when unusual; no evaluation |
| "Verify the claim" (step 3) / "If found, it's an already-implemented `wontfix` (step 5)" | decided: the maintainer directs, `Direct` proposing verify, or apply for a wontfix; a grilling is only reached through `Verify` |
| "insufficient detail (a strong `needs-info` signal)" / the maintainer's direction | `Verify` proposes needs-info in `Settle`; the maintainer settles it |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| mapping missing or incomplete | `unconfigured` end |
| the request, or the number named, is nothing triage can act on | `unmatched` end (assumed) |
| nothing needs attention, nothing picked, or a question answered | `listed` end |
| the item is left in a state | ends `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` |
| the maintainer declines a form | `cancelled` end (assumed; nothing posted or labelled); `Pick`: `listed`; `OfferBrief`: on without a brief; `Answer`: grilling stops, back to `Settle` |
| the maintainer refuses an unusual move | `ConfirmUnusual`: `chooseAgain` to `Direct` with the reason (loop); a refused override: `cancelled` |
| grilling rounds | `Grill`, `Answer` (loop, unbounded: the maintainer may stop); `Settle` may ask for another grilling (loop) |
| an agent's output fails its check | `revise` to the same state, `checkFailed` end on the third (`Apply`: the second, re-reading only) |
| an agent cannot work | `failed` end |
| "comment" on an override | needs-triage, or ready-for-agent without a wanted brief: none; the others as step 5 says |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the repository, its `GLOSSARY.md`, ADRs and `.out-of-scope/` | `repo` | `fixtures/repos/shop` |
| the issue tracker | `trackerConfig` (in `repo`) | `fixtures/bin/gh` |
| the linked guides | `briefGuide`, `outOfScopeGuide` | `fixtures/docs` |

## Cast

| role | states | sends |
| --- | --- | --- |
| maintainer (starts the run) | `Pick`, `ResolveRoles`, `Direct`, `Settle`, `Answer`, `OfferBrief`, `AskReason`, `ConfirmUnusual`, `ConfirmMove` | `picked`, `listed` (`Pick`), `resolved`, `verify`, `settled`, `grill`, `answered`, `stopped`, `wanted`, `skipped`, `explained`, `confirmed`, `chooseAgain`, `cancelled` |
| triager | `Interpret`, `Attention`, `Survey`, `Lookup`, `ReadItem`, `Gather`, `Recommend`, `Verify`, `Grill`, `WriteBrief`, `WriteNotes`, `WriteClosing`, `Apply` | `attention`, `lookup`, `named`, `unmatched`, `surveyed`, `listed` (`Lookup`), `read`, `conflict`, `gathered`, `recommended`, `verified`, `ask`, `shaped`, `written`, `applied` |
| reporter (out of run: `needsInfo`) | | |
| (decision) | `Configured`, `Show`, `RouteItem`, `CheckTransition`, `ChooseComment`, `Finish` | `configured`, `unconfigured`, `waiting`, `listed` (`Show`), `evaluate`, `noBrief`, `noReason`, `override`, `unusual`, `usual`, `brief`, `notes`, `closing`, `noComment`, `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` |
| (check) | every agent state | `revise`, `checkFailed` |

## Goals

- `Triage`'s outcome "exactly one category role and one state role" (`needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix`): `Apply`, whose record is checked, and `Finish`.
- `Triage`'s outcome "the comment that state calls for" (same ends): `ChooseComment`, then `WriteBrief`, `WriteNotes` or `WriteClosing`, posted by `Apply`.
- `Triage`'s outcome "the maintainer has the listing asked for" (`listed`): `Show` or `Lookup`.
- `Triage`'s outcome "nothing was applied, the end saying why" (`unconfigured`, `unmatched`, `cancelled`, `failed`, `checkFailed`): `Configured`, `Interpret`, `ReadItem`, the maintainer's forms, the agent states; `checkFailed` or `failed` of `Apply` may leave a part applied.
- `Attention`'s outcome "attention.md lists the three buckets with counts": `Survey`, `Show`; "item is the item the maintainer picked": `Pick`.
- Action "write to `.out-of-scope/`": the triager in `Apply`; action "updating `GLOSSARY.md`/ADRs": the triager in `Grill`; action "close": the triager in `Apply`.

## For RESULT.md

- Decided without an owner: the six readings marked "decided" or "assumed" above; `needs-info` ends the run rather than waiting; `ready-for-agent` on an override always asks about a brief, since the run cannot know of a grilling in an earlier session.
- Verification may be skipped: `Direct` proposes `verify` for every state but wontfix, yet the maintainer may answer `apply`, so an item can reach `ready-for-agent` or `ready-for-human` with its claim unverified, on their direction.
- Not reached by any run: the `readyForAgent` and `unconfigured` ends (the generated smoke paths cannot; the routes and rule cases cover them).
- Nearest reading of a table: "sharpening domain terms" and "search by domain concept" are asked by prompts; the checks see only `docsUpdated`, `searched` and the headings.
- Partial effects: a run ended by `cancelled` posts nothing, but a grilling before it may have changed `GLOSSARY.md` or an ADR; `checkFailed` or `failed` of `Apply` may leave a comment posted or a label set.
- Stand-in rows keyed on `path`: `Interpret` (one start request serves every smoke path, so no input tells the requests apart) and one row of `Survey` (an empty tracker). Rows keyed on `request` come after them for the same requests in the source's words.
- Fakes: `fixtures/bin/gh` with its data in `fixtures/.server`, the repository `fixtures/repos/shop` (its ADR, glossary, tracker config, `.out-of-scope/`), and AGENT-BRIEF.md and OUT-OF-SCOPE.md in `fixtures/docs`, written from what the source says of them.
