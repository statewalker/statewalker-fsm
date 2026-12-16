# MAPPING — source `triage` skill → process `Triage`

One process, `Triage` (no children: nothing in the source runs per item at the same time).

## Outside resources

| resource the source assumes | how the process gets it | fake (`fixtures/`) |
| --- | --- | --- |
| the project issue tracker (issues, PRs, labels, comments, close) | parameter `tracker` (a folder); agents read and write it with `Bash`/`Read`/`Write` | `fixtures/tracker/` (`config.json`, `issues/<n>.json`), written by `setup.sh` from `processes/Triage/scripted/fixtures.json` |
| the issue-tracker config (who is external, whether PRs are a request surface) | `tracker/config.json`, read by agents | same |
| the role → label mapping ("should have been provided to you") | parameter `labels` (object of 7 canonical roles → label strings) | given in path params |
| the codebase (domain glossary `GLOSSARY.md`, ADRs `docs/adr/`, `.out-of-scope/`) | parameter `repo` (a folder) | `fixtures/repo/`, from the same JSON |
| the maintainer's request ("describes what they want in natural language") | parameter `request`, else the form `AskRequest` | path params / answers |
| skills "grilling" and "domain-modeling" (Skill tool) | not callable from the engine: the `Grill` agent does the grilling itself, one round per visit, and the maintainer answers in a form | — |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md (reference docs of the skill) | not given: their rules are summarized in the `Compose` prompt | — |

Outside actions (posting comments, applying labels, closing, writing `.out-of-scope/`) are done by the agent state `Publish` on the fake tracker / repo; what is posted is first written as output files (`comment.md`, `out-of-scope.md`) and checked.

## Stages

| # | source (quoted) | state | kind |
| --- | --- | --- | --- |
| 1 | "The mapping should have been provided to you." | `CheckSetup` | decision (data: `labels`) |
| 2 | "If not, tell the user to run `/setup-matt-pocock-skills`." | `TellSetup` | code (writes `notice.md`), end `notConfigured` |
| 3 | "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act." | `Interpret` | agent work (classifies into a mode) |
| 4 | (engine) a request the agent cannot interpret is asked again — serves "describes what they want" | `AskRequest` | a person's step, loop |
| 5 | (engine) router for the four example requests — serves "Interpret the request and act" | `Route` | decision (data: `intent.mode`) |
| 6 | "Show what needs attention: Query the issue tracker and present three buckets, oldest first … Show counts and a one-line summary per item." (+ "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`") | `Attention/Query` | agent work |
| 7 | "Let the maintainer pick." | `Attention/Pick` | a person's step (loop on an unknown pick) |
| 8 | "What's ready for agents to pick up?" | `ListReady` | agent work, end `listed` |
| 9 | "Gather context. Read the full issue or PR … Parse any prior triage notes … Explore the codebase … (a) redundancy … (b) prior rejection" ; "Resolve a bare `#42` to an issue or PR" ; "Resuming a previous session: … read them, check whether the reporter has answered" ; "`needs-info` returns to `needs-triage` once the reporter replies" | `Investigate/Gather` | agent work |
| 10 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `Investigate/ResolveConflict` | a person's step |
| 11 | "Recommend. Tell the maintainer your category and state recommendation with reasoning … Wait for direction." ; "present an updated picture before continuing" ; "flag transitions that look unusual and ask before proceeding" | `Investigate/Recommend` | a person's step (form shows `context.md`) |
| 12 | (engine) what comes next: verify, grill, or decide — serves "Before any grilling, check that the claim holds up" and "Grill (if needed)" | `Investigate/Next` | decision (data), visited again after Verify and Grill |
| 13 | "Verify the claim. … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed, failed, or insufficient detail" | `Investigate/Verify` | agent work |
| 14 | "Grill (if needed). … grill it into shape a round of questions at a time, … updating `GLOSSARY.md`/ADRs inline" | `Investigate/Grill` | agent work (one round per visit) |
| 15 | (same sentence) the maintainer answers the round | `Investigate/GrillAnswer` | a person's step, loop with 14 |
| 16 | "Apply the outcome" (choosing which of the 7 outcomes from the direction, the findings and the verification) | `Investigate/Next` (event `decided`) | decision |
| 17 | "Quick state override: If the maintainer says 'move #42 to ready-for-agent', trust them … Skip grilling." ; "flag transitions that look unusual" | `Override/PlanOverride` | agent work (reads current roles, flags unusual) |
| 18 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/AskBrief` | a person's step (choice) |
| 19 | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/ConfirmOverride` | a person's step (approval) |
| 20 | (engine) a comment is composed only when the outcome has one | `Post/PostRoute` | decision |
| 21 | "`ready-for-agent`: post an agent brief comment" ; "`ready-for-human`: same structure … note why it can't be delegated" ; "`needs-info`: post triage notes (template)" ; "Already implemented: … point to where it lives" ; "Rejected (bug): give a polite explanation" ; "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment" ; "`needs-triage`: … Optional comment if there's partial progress" ; Needs-info template, "Capture everything resolved during grilling …" | `Post/Compose` | agent work (one prompt, a section per outcome kind) |
| 22 | "Every comment or issue posted … **must** start with this disclaimer" | `Post/CheckComment` | code check, loop back to Compose (bounded: 3 attempts → `failed`) |
| 23 | "apply the role", "close the issue", "post …", "write to `.out-of-scope/`"; "Every triaged issue should carry exactly one category role and one state role" | `Post/Publish` | agent work on the tracker and repo fakes |
| 24 | "These are canonical role names. The actual label strings … may differ." | `Publish` reads `labels` | (order inside 23) |
| 25 | "oldest first", "blockers first"-like ordering sentences ("present three buckets, oldest first") | order inside `Query` | — |
| 26 | "an unlabeled issue normally goes to `needs-triage` first; from there it moves to …" | the state enum of `Recommend`, unusual flags in `Gather`/`PlanOverride` | (rules inside 9/11/17) |
| 27 | "The maintainer can override at any time" | `Recommend` lets the maintainer set any state; `Override` mode | — |
| 28 | "A confirmed verification makes a much stronger agent brief." | `Compose` input `verification` | (order inside 21) |
| 29 | what happens after triage (an AFK agent picks up the brief, a human merges) | out of scope | — |

## Ends

| end (root event) | how |
| --- | --- |
| `notConfigured` | no label mapping → notice to run `/setup-matt-pocock-skills` |
| `listed` | "What's ready for agents" answered (`ready.md`) |
| `nothing` | the attention query found no item |
| `published` | an outcome was applied to the tracker (7 kinds: `brief`, `humanBrief`, `notes`, `closeImplemented`, `closeBug`, `closeEnhancement`, `label`; plus override with / without brief) |
| `cancelled` | any form declined (AskRequest, Pick, ResolveConflict, Recommend, GrillAnswer, AskBrief, ConfirmOverride) or the override rejected at confirmation |
| `failed` | the target does not resolve (Gather fails), an agent fails, or the comment misses the disclaimer 3 times |

## Loops

| loop | states | bound |
| --- | --- | --- |
| request asked until understood | `Interpret` → `AskRequest` → `Interpret` | person-driven (decline ends) |
| pick asked until it names a listed item | `Pick` → `Pick` | person-driven |
| grilling, a round at a time | `Grill` → `GrillAnswer` → `Grill` | person-driven (`enough` or decline ends) |
| verify / grill / decide router | `Next` → `Verify` → `Next` → `Grill` … → `Next` | each sub-step once per triage |
| comment check | `Compose` → `CheckComment` → `Compose` | 3 attempts, then `failed` |

## Goals

`Triage` outcome: "The maintainer's request is answered: a list is shown, or one issue/PR carries the chosen roles and comment on the tracker, or the run says why not."
- "a list is shown" ← `Attention/Query` (`attention.md`), `ListReady` (`ready.md`).
- "one issue/PR carries the chosen roles and comment" ← `Investigate` or `Override` (decide `outcome`) then `Post` (compose, check, publish).
- "or the run says why not" ← `TellSetup` (`notice.md`), declined forms (`cancelled`), `failed`.
- `CheckSetup`, `Interpret`, `AskRequest`, `Route` serve "the maintainer's request" (understanding it).

`Attention` outcome: "The buckets are shown and the maintainer picked one item, or there is nothing to triage."
- "buckets shown" ← `Query`; "picked one item" ← `Pick`; "nothing" ← `Query` (`nothing`).

`Investigate` outcome: "The outcome (category, state, kind of comment) for the target is decided with the maintainer, after context, verification and grilling as needed."
- "context" ← `Gather`; conflicting roles cleared ← `ResolveConflict`; "decided with the maintainer" ← `Recommend`; "verification" ← `Verify`; "grilling" ← `Grill` + `GrillAnswer`; "outcome decided" ← `Next`.

`Override` outcome: "The maintainer confirmed the role change (and whether a brief is written)."
- "role change planned, unusual flagged" ← `PlanOverride`; "whether a brief" ← `AskBrief`; "confirmed" ← `ConfirmOverride`.

`Post` outcome: "The tracker shows the outcome: roles applied, the comment (starting with the disclaimer) posted, closed when wontfix, `.out-of-scope/` written for a rejected enhancement."
- "comment" ← `PostRoute` + `Compose`; "starting with the disclaimer" ← `CheckComment`; "applied on the tracker" ← `Publish`.
