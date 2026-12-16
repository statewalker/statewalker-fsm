# MAPPING: Triage skill → `Triage` process

Source: `evals/scenarios/s3-triage-skill/source.md` (an agent skill, `/triage`).
Library: one process, `processes/Triage` (no child processes: nothing in the source runs per item at the same time).

## Stages

| # | Source words (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "These are canonical role names. The actual label strings … may differ. The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." | `Config` | decision (data: parameter `labels`) → end `notConfigured` |
| 2 | "The maintainer invokes `/triage` and describes what they want in natural language." | `Request` | person's step (form `request`) |
| 3 | "Interpret the request and act." / examples ("Show me anything…", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents…") | `Interpret` | agent work (classify into `intent`) |
| 4 | (engine) serves "Interpret the request and act": one branch per kind of request; an unclear request is asked again | `Route` | decision (data: `intent.mode`) |
| 5 | "Query the issue tracker and present three buckets, oldest first: Unlabeled … `needs-triage` … `needs-info` with reporter activity…"; "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`"; "Discovery surfaces only *external* PRs"; "Show counts and a one-line summary per item." | `Attention/Discover` | agent work (tracker query → `attention.md`) |
| 6 | "Let the maintainer pick." | `Attention/Pick` | person's step (form `pick`: triage an item, or done) |
| 7 | "What's ready for agents to pick up?" | `ListReady` | agent work (tracker query → `ready.md`) |
| 8 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase … Run two checks: (a) redundancy … report where you looked … (b) prior rejection: read `.out-of-scope/*.md`…"; "Resolve a bare `#42` to an issue or PR per the tracker config"; "Resuming a previous session: If prior triage notes exist … check whether the reporter has answered … present an updated picture before continuing" | `TriageItem/Gather` | agent work (tracker + repo → `context.md`, `context`) |
| 9 | "If state roles conflict, flag it and ask the maintainer before doing anything else." | `TriageItem/Conflict` | decision (data: `context.roleConflict`) |
| 10 | (same sentence) the asking | `TriageItem/AskConflict` | person's step (form `conflict`: resolve or stop) |
| 11 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … Wait for direction."; "flag transitions that look unusual and ask before proceeding" | `TriageItem/Recommend` | person's step (form `direction`: proceed / wontfix-by-choice of state / stop, with category and state) |
| 12 | "Verify the claim. Before any grilling … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `TriageItem/Verify` | agent work (repo → `verify.md`, `verification`) |
| 13 | "insufficient detail (a strong `needs-info` signal)" — reporting what happened to the maintainer | `TriageItem/Decide` | person's step (form `verdict`: proceed / needs-info / stop) |
| 14 | "Grill (if needed). If the request needs fleshing out…" | `TriageItem/NeedGrill` | decision (data: `context.needsGrilling`, `direction.state`) |
| 15 | "call the Skill tool twice, for 'grilling' and 'domain-modeling', and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `TriageItem/Grill` | agent work (one round of questions → `questions.md`; decisions → `decisions.md`) |
| 16 | (same) the maintainer answers a round | `TriageItem/GrillAnswer` | person's step (form `grill`), loop back to `Grill` |
| 17 | (engine) serves step 5 "Apply the outcome": the triage paths reach it through one exit | `TriageItem/Decided` | pass-through |
| 18 | "Quick state override. If the maintainer says 'move #42 to ready-for-agent', trust them and apply the role directly. … Skip grilling." | `Override/Plan` | agent work (tracker → `plan.md`, `direction`) |
| 19 | "Confirm what you're about to do (role changes, comment, close), then act." | `Override/Confirm` | person's step (approval `confirm`) |
| 20 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Override/BriefCheck` + `Override/AskBrief` | decision (data) + person's step (choice `brief`) |
| 21 | (engine) override paths reach Apply through one exit | `Override/Confirmed` | pass-through |
| 22 | "Apply the outcome: ready-for-agent: post an agent brief … ready-for-human: same structure … note why it can't be delegated … needs-info: post triage notes … wontfix … Already implemented / Rejected (bug) / Rejected (enhancement) … needs-triage: apply the role. Optional comment" | `Apply/Outcome` | decision (data: state, category, `context.implementedAt`, `wantBrief` → `plan.kind`) |
| 23 | the comment of each outcome; "Needs-info template"; "Capture everything resolved during grilling under 'established so far'"; "Rejected (enhancement): write to `.out-of-scope/`"; "Already implemented … do **not** write to `.out-of-scope/`" | `Apply/Compose` | agent work (`comment.md`, `out-of-scope.md`) |
| 24 | "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer" | `Apply/Check` | decision (code: comment's first line), bounded loop back to `Compose` |
| 25 | "post … comment", "close the issue", "apply the role", "write to `.out-of-scope/`, link to it from a comment"; "Every triaged issue should carry exactly one category role and one state role" | `Apply/Publish` | agent work (on the tracker and the repo) |

Sentences that are background, not work: the role list, "a PR is an issue with attached code" (read by every agent prompt as context), "For a PR, the same states read against the attached code" (Compose's prompt), "State transitions: an unlabeled issue normally goes to `needs-triage` first…" (Gather's recommendation and Plan's `unusual` flag), "The maintainer can override at any time" (the `Override` branch and the `direction` form).

## Ends (root events)

| End | Reached from |
| --- | --- |
| `notConfigured` | `Config`: no label mapping given ("tell the user to run `/setup-matt-pocock-skills`") |
| `cancelled` | any declined form (`Request`, `Pick`, `AskConflict`, `Recommend`, `Decide`, `GrillAnswer`, `AskBrief`); source silent, see RESULT.md |
| `shown` | `Attention/Pick` answered "done": buckets shown, nothing picked |
| `listed` | `ListReady` |
| `stopped` | the maintainer stops after a recommendation (`Recommend`, `Decide`, `AskConflict` stop) or rejects the override plan (`Confirm` reject) |
| `applied` | `Apply/Publish`: role(s) applied, and the outcome's comment posted / issue closed / out-of-scope written. Kinds: `brief`, `humanBrief`, `notes`, `implemented`, `rejectBug`, `rejectEnhancement`, `none` (role only) |
| `failed` | an agent state fails (item not found, tracker unreadable), or the disclaimer check fails three times |

## Loops

| Loop | Shape |
| --- | --- |
| L1 request asked until usable | `Route` → `unclear` → `Request` (ask-until-given; reason shown in the next form) |
| L2 pick asked until usable | `Pick` → `unusable` (triage chosen without an item) → `Pick` |
| L3 grilling rounds | `Grill` → `asked` → `GrillAnswer` → `answered` → `Grill`, until `shaped` (agent) or `enough` (maintainer); person-driven, unbounded |
| L4 disclaimer check | `Check` → `noDisclaimer` → `Compose`, bounded: `failed` after three attempts |

## Outside resources

| Resource | How the process gets it |
| --- | --- |
| The issue tracker (issues, PRs, comments, labels, the "tracker config": PRs in scope, who is external) | start parameter `tracker` (a path or URL the agents read with `Bash`/`Read`); in tests a fake JSON file `fixtures/tracker.json` |
| The codebase (domain glossary, ADRs, `.out-of-scope/*.md`) | start parameter `repo` (a folder path); in tests `fixtures/repo/` |
| The label mapping (canonical role → label string) | start parameter `labels` (JSON text); missing → `notConfigured` |
| The "grilling" and "domain-modeling" skills | named in Grill's prompt; the agent's own tools (`Skill`), not modelled further |
| Posting comments, closing, labelling | agent work in `Apply/Publish` on `tracker`; the comment is also kept as `comment.md` |
| Updating `GLOSSARY.md`/ADRs | `Grill` writes `decisions.md`; with `repo` given and `Write`/`Edit` tools it also edits them in the repo |

## Goals

Root `Triage` outcome: "The maintainer's request is carried out: what needs attention or what is ready is shown, or one issue/PR carries one category and one state role with the matching comment, close and out-of-scope entry; or the request ended without change."

- "what needs attention is shown" → `Attention` (Discover writes `attention.md`, Pick lets the maintainer pick).
- "what is ready is shown" → `ListReady`.
- "one category and one state role are decided" → `TriageItem` (Gather, Conflict/AskConflict, Recommend, Verify, Decide, NeedGrill, Grill/GrillAnswer, Decided) or `Override` (Plan, Confirm, BriefCheck/AskBrief, Confirmed).
- "the matching comment, close and out-of-scope entry exist and the roles are applied" → `Apply` (Outcome, Compose, Check, Publish).
- "the request is understood" (precondition) → `Config`, `Request`, `Interpret`, `Route`.

`TriageItem` outcome "The item's category and state are decided, with the context, verification and grilling that back them": Gather (context), AskConflict (one state role), Recommend (direction), Verify (verification), Decide (verification's verdict), NeedGrill/Grill/GrillAnswer (shaped request), Decided (one exit).
`Override` outcome "The maintainer's override is confirmed, with or without a brief": Plan (what will change), Confirm, BriefCheck/AskBrief (brief or not), Confirmed (one exit).
`Apply` outcome "The roles are applied and the outcome's comment (starting with the disclaimer) is posted": Outcome (kind), Compose (comment), Check (disclaimer), Publish (tracker).
`Attention` outcome "The buckets are shown and the maintainer picked an item or is done": Discover, Pick.
