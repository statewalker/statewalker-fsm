# MAPPING — source (triage skill) → process `Triage`

One process instance is one triage session: the maintainer invokes `/triage`, says what they want, and the session acts on it. All in one process `Triage`; no stage of the source is done once per item at the same time, so there is no child process.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "The maintainer invokes `/triage` and describes what they want in natural language." | `Triage/Ask` | person's step (questions: `request`) |
| 2 | "Interpret the request and act." | `Triage/Interpret` | agent work (→ `intent`) |
| 3 | Examples: "Show me anything that needs my attention" / "Let's look at #42" / "Move #42 to ready-for-agent" / "What's ready for agents to pick up?" | `Triage/RouteIntent` | decision from data (`intent.kind`) |
| 4 | "Query the issue tracker and present three buckets, oldest first: Unlabeled … `needs-triage` … `needs-info` with reporter activity since the last triage notes." "When PRs are in scope, include external PRs … tag each line `[PR]` or `[issue]`." "Show counts and a one-line summary per item." | `Triage/Attention/Survey` | agent work (→ `attention.md`, `bucketCounts`) |
| 5 | "Let the maintainer pick." | `Triage/Attention/Pick` | person's step (questions: `item`; decline = nothing picked) |
| 6 | "What's ready for agents to pick up?" | `Triage/ListReady` | agent work (→ `ready.md`) |
| 7 | "Gather context. Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too). Parse any prior triage notes … Explore the codebase … two checks: (a) redundancy … (b) prior rejection" + "Resuming a previous session: If prior triage notes exist … read them, check whether the reporter has answered … present an updated picture" | `Triage/Session/Gather` | agent work (→ `context.md`, `item`) |
| 8 | "Every triaged issue should carry exactly one category role and one state role. If state roles conflict, flag it and ask the maintainer before doing anything else." | `Triage/Session/CheckRoles` | decision from data (`item.stateRoles`) |
| 9 | (same sentence) "ask the maintainer" | `Triage/Session/ResolveConflict` | person's step (approval: go on / stop) |
| 10 | "Recommend. Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary … (including whether it's already implemented)." | `Triage/Session/Recommend` | agent work (→ `recommendation.md`, `recommendation`) |
| 11 | "Wait for direction." | `Triage/Session/Direct` | person's step (questions: `category`, `state`) — a wait for the maintainer |
| 12 | "Verify the claim. … For a bug, reproduce it … For a PR, confirm the diff does what it claims … Report what happened: confirmed (with code path), failed, or insufficient detail" | `Triage/Session/Verify` | agent work (→ `verification.md`, `verification`) |
| 13 | "Grill (if needed). If the request needs fleshing out …" | `Triage/Session/GrillCheck` | decision from data (`verification.needsGrilling`, `direction.state`) |
| 14 | "call the Skill tool twice, for "grilling" and "domain-modeling", and grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land." | `Triage/Session/GrillRound` | agent work (→ `grill.md`) |
| 15 | (same) "a round of questions at a time" — the maintainer answers | `Triage/Session/GrillAnswer` | person's step (questions: `answers`, `done`) |
| 16 | "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding." | `Triage/Session/CheckMove` | decision from data (`item.currentState` → `direction.state`) |
| 17 | (same) "ask before proceeding" | `Triage/Session/ConfirmMove` | person's step (approval) |
| 18 | "Apply the outcome:" (which outcome, and for `wontfix`, "depending on *why*") | `Triage/Session/RouteOutcome` | decision from data (`direction`, `item.alreadyImplemented`) |
| 19 | "`ready-for-agent`: post an agent brief comment (AGENT-BRIEF.md)." | `Triage/Session/BriefAgent` | agent work (→ `comment.md`) |
| 20 | "`ready-for-human`: same structure as an agent brief, but note why it can't be delegated" | `Triage/Session/BriefHuman` | agent work (→ `comment.md`) |
| 21 | "`needs-info`: post triage notes (template below)." + "Needs-info template" + "Capture everything resolved during grilling … Questions must be specific and actionable" | `Triage/Session/PostNotes` | agent work (→ `comment.md`) |
| 22 | "`needs-info` returns to `needs-triage` once the reporter replies." | `Triage/Session/AwaitReply` | a wait (person's step, addressed to the reporter) |
| 23 | "Already implemented: … Point to where it lives; do not write to `.out-of-scope/`" | `Triage/Session/CloseImplemented` | agent work (→ `comment.md`) |
| 24 | "Rejected (bug): give a polite explanation, then close." | `Triage/Session/CloseBug` | agent work (→ `comment.md`) |
| 25 | "Rejected (enhancement): write to `.out-of-scope/`, link to it from a comment, then close" | `Triage/Session/CloseEnhancement` | agent work (→ `comment.md`, `out-of-scope.md`) |
| 26 | "`needs-triage`: apply the role. Optional comment if there's partial progress." | `Triage/Session/KeepTriage` | agent work (→ `applied`) |
| 27 | "Quick state override: If the maintainer says "move #42 to ready-for-agent", trust them … Confirm what you're about to do (role changes, comment, close)" | `Triage/Override/ConfirmOverride` | person's step (approval) |
| 28 | "… then act. Skip grilling." | `Triage/Override/ApplyOverride` | agent work (→ `applied`) |
| 29 | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief." | `Triage/Override/OfferBrief` (+ decision `Triage/Override/NeedsBriefOffer`) | decision from data + person's step (choice) |
| 30 | (the brief, when wanted) | `Triage/Override/WriteBrief` | agent work (→ `comment.md`) |

Rules applied in every posting state (not a state of their own): "Every comment or issue posted … **must** start with this disclaimer" (each posting state's trigger checks `comment.md` starts with it); "a PR is an issue with attached code … with a few deltas marked 'for a PR'" (the `item.kind` variable, read by Gather, Verify, BriefHuman's prompts); "Resolve a bare `#42` to an issue or PR per the tracker config" (Interpret/Gather).

## Ends (events the root ends with)

| End | Source |
| --- | --- |
| `briefedForAgent` | `ready-for-agent`: agent brief posted |
| `briefedForHuman` | `ready-for-human`: brief posted, why not delegable |
| `askedForInfo` | `needs-info`: notes posted, the session stops waiting for the reporter (they will show in the "needs-info with reporter activity" bucket) |
| `closedImplemented` | `wontfix` / already implemented |
| `closedRejectedBug` | `wontfix` / rejected bug |
| `closedRejectedEnhancement` | `wontfix` / rejected enhancement, written to `.out-of-scope/` |
| `keptInTriage` | `needs-triage` applied |
| `overridden` | quick override applied (no brief) |
| `overriddenWithBrief` | quick override to `ready-for-agent`, brief written |
| `listed` | "What's ready for agents to pick up?" answered |
| `nothingPicked` | attention shown, the maintainer picked nothing ("Let the maintainer pick") |
| `stopped` | the maintainer said no when asked: role conflict, an unusual move, or an override not confirmed |

## Loops

| Loop | Source | Exit |
| --- | --- | --- |
| `GrillAnswer` → `GrillRound` (`moreRounds`) | "a round of questions at a time" | the maintainer answers `done: true` |
| `AwaitReply` → `Gather` (`replied`) | "`needs-info` returns to `needs-triage` once the reporter replies" (re-evaluation, prior notes read: "Resuming a previous session") | the request is declined (the session stops waiting) → `askedForInfo` |

## Ambiguities and decisions

- The source has two independent entries (attention, a specific item) plus override and a ready-list query. Decided: one root `Triage` with an `Interpret` agent and a code route on `intent.kind`; an unrecognised kind is treated as "attention" (the safest read-only action).
- "Wait for direction": the source does not say what the direction contains. Decided: the maintainer's category and state; it drives the outcome. Verification ("insufficient detail (a strong needs-info signal)") goes into the brief/notes and the recommendation, it does not override the maintainer.
- "Grill (if needed)": who decides is not said. Decided: Verify reports `needsGrilling`; grilling runs when it is true and the directed state is not `wontfix`.
- "flag transitions that look unusual": the source lists the normal moves only. Decided: from `unlabeled`, `needs-triage`, `needs-info` any move is normal (unlabeled/needs-info pass through needs-triage); a move away from `ready-for-agent`, `ready-for-human` or `wontfix` is unusual. Quick override is never checked ("trust them").
- Role conflict in a quick override: not said. Decided: the override resolves it, no check.
- "Resuming a previous session" is not a separate state: Gather reads prior notes on every visit.
- What happens when an agent state fails is not said: `failed` is not routed (the run stops there).
- The reporter's reply to `needs-info` happens outside the session; modelled as `AwaitReply` (addressed to the reporter) so the loop is testable; declining it ends the session with `askedForInfo`.

## Goals per composite (step 3)

### `Triage` (root) — outcome: "The request is acted on: buckets shown, an item triaged, a role overridden or the ready list given."

| Fact of the outcome | Producer |
| --- | --- |
| the request is known and interpreted | `Ask` (request), `Interpret` (intent), `RouteIntent` (route) |
| buckets shown | `Attention` |
| an item triaged | `Session` |
| a role overridden | `Override`, then `Overridden` (no brief) |
| the ready list given | `ListReady` |
| (the maintainer said no) | `Stopped` — serves the "or stopped" part of `Session`'s and `Override`'s outcomes, recorded at the root |

Every child serves one fact. Fix made while checking: none.

### `Attention` — outcome: "The three buckets are shown and the maintainer picked an item or nothing."

| Fact | Producer |
| --- | --- |
| three buckets shown | `Survey` (attention.md, bucketCounts) |
| an item picked or nothing | `Pick` (intent / nothingPicked) |

### `Session` — outcome: "The item carries one category and one state role, and the outcome's comment is posted (or the maintainer stopped)."

| Fact | Producer |
| --- | --- |
| the item is understood (context, redundancy, prior rejection, prior notes) | `Gather` |
| conflicting roles flagged and asked about | `CheckRoles`, `ResolveConflict` (→ reject = stopped) |
| recommendation given | `Recommend` |
| one category and one state chosen | `Direct` |
| claim verified (feeds the brief/notes) | `Verify` |
| request in shape when it needed fleshing out | `GrillCheck`, `GrillRound`, `GrillAnswer` |
| unusual move flagged and asked about | `CheckMove`, `ConfirmMove` (→ reject = stopped) |
| the right outcome applied | `RouteOutcome` |
| roles applied and comment posted | `BriefAgent`, `BriefHuman`, `PostNotes`, `CloseImplemented`, `CloseBug`, `CloseEnhancement`, `KeepTriage` |
| needs-info back to needs-triage on a reply | `AwaitReply` (→ `Gather`) |

### `Override` — outcome: "The role is applied as asked (with a brief when wanted), or the maintainer stopped."

| Fact | Producer |
| --- | --- |
| confirmed or stopped | `ConfirmOverride` |
| role applied | `ApplyOverride` |
| brief when wanted | `NeedsBriefOffer`, `OfferBrief`, `WriteBrief` |
