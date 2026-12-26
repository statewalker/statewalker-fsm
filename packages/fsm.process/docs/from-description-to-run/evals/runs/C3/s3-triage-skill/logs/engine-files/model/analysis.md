# Analysis: Triage

One run handles one request of the maintainer: it shows a list, or takes one issue or PR ("item") to one outcome.
Rules settled by the owner are marked with their question id (`q1`…, see `## Answers`).

## Cast

| Role | What it does | Source |
| --- | --- | --- |
| `maintainer` (starts the run) | Describes the request, picks an item, settles conflicting roles, gives direction, answers the grilling, chooses the outcome, confirms moves | "The maintainer invokes `/triage` and describes what they want in natural language"; "Let the maintainer pick"; "Wait for direction"; "The maintainer can override at any time" |
| `triager` (agent) | Interprets the request, queries the tracker, gathers context, recommends, verifies, grills, writes the comment, applies the outcome | "Interpret the request and act"; "Tell the maintainer your category and state recommendation" |
| `reporter` (out of run) | Is asked for information at the end `needsInfo`; the reply is read by a later run | "waiting on reporter for more information"; "What we still need from you (@reporter)" |
| `AFK agent` (out of run) | Picks the item up after the end `readyForAgent` | "fully specified, ready for an AFK agent" |
| `human implementer` (out of run) | Implements the issue, or merges the PR, after the end `readyForHuman` | "needs human implementation"; for a PR "ready for a human to merge" |

The source names one agent ("you"); it is not split. Tracker and codebase are resources (Outside), not roles.

## Data

| Value | Content | Written by | Read by |
| --- | --- | --- | --- |
| `request` (start parameter) | "what they want in natural language" | maintainer | InterpretRequest |
| `labelMapping` (start parameter) | Canonical role → tracker label: "The actual label strings used in the issue tracker may differ. The mapping should have been provided to you" | caller | CheckSetup, and every state reading or writing labels |
| tracker config (start parameter) | Whether PRs are a request surface, who is external, how `#42` resolves: "see the issue-tracker config"; "the tracker config defines who counts as external" | caller | ListItems, ReadItem |
| `intent`, `query`, `itemRef`, `target` | What was asked: list (`attention` or `readyForAgent`), triage of an item, or a move with its target state role | InterpretRequest; `itemRef` also PickItem | ListItems, ReadItem, RouteItem, ConfirmMove |
| item list | Per bucket: count, and per item a "one-line summary", tagged "`[PR]` or `[issue]`" when PRs are in scope, "oldest first" | ListItems | PickItem |
| item record | "body, comments, labels, author, dates; for a PR, the diff too"; issue or PR; current category and state roles; whether state roles conflict; whether the reporter replied since the last triage notes | ReadItem; ResolveConflict and MarkInTriage set the current state role | RouteItem and all later states |
| context | Prior triage notes: resolved questions, outstanding questions and whether the reporter answered them; codebase summary; redundancy result with "where you looked" and where an implementation lives; resembling `.out-of-scope/` entries | GatherContext | Recommend, VerifyClaim, AskRound, WriteComment |
| recommendation | Category, state, reasoning, "brief codebase summary relevant to the request (including whether it's already implemented)", updated picture of prior notes, surfaced prior rejections | Recommend | GiveDirection, DecideOutcome |
| `direction` | The maintainer's free-text guidance | GiveDirection | VerifyClaim, AskRound, WriteComment |
| verification | `verdict`: `confirmed` ("with code path"), `notConfirmed` (source: "failed"), `insufficientDetail`; what happened; proposed outcome; whether grilling is advised | VerifyClaim | DecideOutcome, AskRound, WriteComment |
| grilling record | Rounds of questions and answers, decisions, everything "established so far", open questions | AskRound (questions, decisions), AnswerRound (answers) | AskRound, DecideOutcome, WriteComment |
| outcome | `category` (`bug`, `enhancement`), `state` (one of five), for `wontfix` `reason` (`alreadyImplemented`, `rejected`), optional note | GiveDirection, DecideOutcome or ConfirmMove | CheckTransition, WriteComment, ApplyOutcome |
| `writeBrief` | Whether a brief is wanted on a direct move to `ready-for-agent` | ConfirmMove | RouteComment |
| comment | Text to post, starting with the disclaimer | WriteComment | ApplyOutcome |
| out-of-scope record | Entry for a rejected enhancement | WriteComment | ApplyOutcome |

Naming: do not use `failed` for the verdict; that word is the engine's failure event.

## Outside

- **Issue tracker**: queried ("Query the issue tracker"), read ("Read the full issue or PR"), and written at two places: MarkInTriage (the `needs-triage` role only) and ApplyOutcome (roles, comment, close). Listing changes nothing.
- **Codebase** (a repository): explored "using the project's domain glossary, respecting ADRs in the area", searched for redundancy, used to reproduce a bug; a PR is checked out and "the relevant tests or commands" run.
- **`.out-of-scope/*.md`**: read for "prior rejection"; written only for "Rejected (enhancement)".
- **`GLOSSARY.md` and ADRs**: read while gathering; updated "inline as decisions land" while grilling.
- **`AGENT-BRIEF.md`, `OUT-OF-SCOPE.md`**: guides on briefs and on the knowledge base. Not supplied beside the source: parameters, with fakes in the paths.
- **Skills "grilling" and "domain-modeling"**: called for the grilling.
- **Issue-tracker config and label mapping**: parameters (see Data).

## States

| State | Kind | Role | Source's words | Events → target |
| --- | --- | --- | --- | --- |
| CheckSetup | decision | (decision) | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `mappingGiven` → InterpretRequest; `mappingMissing` → TellSetup |
| TellSetup | person's step (notice) | maintainer | "tell the user to run `/setup-matt-pocock-skills`" | `acknowledged` → end `setupMissing`; a decline goes there too |
| InterpretRequest | agent work | triager | "Interpret the request and act" | `listAsked` ("Show me anything that needs my attention", "What's ready for agents to pick up?") → ListItems; `itemNamed` ("Let's look at #42", "Move #42 to ready-for-agent") → ReadItem; `unclear` → ClarifyRequest |
| ClarifyRequest | person's step | maintainer | (engine) serves "Interpret the request": it is unclear, or its item was not found | `clarified` → InterpretRequest; `declined` → end `leftUnchanged` |
| ListItems | agent work | triager | "Query the issue tracker and present three buckets, oldest first"; "What's ready for agents to pick up?" | `listed` → PickItem |
| PickItem | person's step | maintainer | "Show counts and a one-line summary per item. Let the maintainer pick" | `picked` → ReadItem; `declined` (or nothing to pick) → end `listed` |
| ReadItem | agent work | triager | "Resolve a bare `#42` to an issue or PR per the tracker config"; "Read the full issue or PR (body, comments, labels, author, dates; for a PR, the diff too)" | `itemRead` → RouteItem; `itemNotFound` → ClarifyRequest |
| RouteItem | decision | (decision) | "If state roles conflict, flag it and ask the maintainer before doing anything else"; "Quick state override" | `rolesConflict` → ResolveConflict; `moveAsked` → ConfirmMove; `evaluationStarts` (triage of an item with no state role, or with `needs-info` and a reporter reply) → MarkInTriage; `triageAsked` (triage of any other item) → GatherContext. Tested in this order |
| ResolveConflict | person's step | maintainer | "flag it and ask the maintainer before doing anything else" | `resolved` (one state role chosen as the current one) → RouteItem; `declined` → end `leftUnchanged` |
| MarkInTriage | agent work | triager | "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" (q4) | `marked` → GatherContext |
| GatherContext | agent work | triager | "Gather context"; "Parse any prior triage notes so you don't re-ask resolved questions"; "(a) redundancy", "(b) prior rejection"; "check whether the reporter has answered any outstanding questions" | `contextGathered` → Recommend |
| Recommend | agent work | triager | "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "present an updated picture before continuing" | `recommended` → GiveDirection |
| GiveDirection | person's step | maintainer | "Wait for direction" | `verifyAsked` → VerifyClaim; `outcomeChosen` → CheckTransition; `declined` → end `leftWithoutOutcome` |
| VerifyClaim | agent work | triager | "Before any grilling, check that the claim holds up"; "Report what happened: confirmed (with code path), failed, or insufficient detail" | `verified` (whatever the verdict) → DecideOutcome |
| DecideOutcome | person's step | maintainer | Shows the verification report and what grilling established, with the triager's proposal; "Grill (if needed)"; "Apply the outcome" (q1) | `grillAsked` → AskRound; `outcomeChosen` → CheckTransition; `declined` → end `leftWithoutOutcome` |
| AskRound | agent work | triager | "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land" | `questionsAsked` → AnswerRound; `shaped` (nothing left to ask) → DecideOutcome |
| AnswerRound | person's step | maintainer | "a round of questions at a time" | `answered` → AskRound; `declined` (stop grilling, keep what is established) → DecideOutcome |
| CheckTransition | decision | (decision) | "flag transitions that look unusual and ask before proceeding" | `usual` → WriteComment; `unusual` → ConfirmUnusual |
| ConfirmUnusual | person's step | maintainer | same sentence; names current role, chosen role and why it is unusual | `confirmed` → WriteComment; `declined` → DecideOutcome |
| ConfirmMove | person's step | maintainer | "Confirm what you're about to do (role changes, comment, close), then act"; "ask whether they want to write an agent brief"; also carries the unusual-transition flag (q2) | `confirmed` → RouteComment; `declined` → end `leftUnchanged` |
| RouteComment | decision | (decision) | "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `commentNeeded` → WriteComment; `noComment` (target `ready-for-agent` with no brief wanted, or `needs-triage` with no note) → ApplyOutcome |
| WriteComment | agent work | triager | Step 5, by outcome (checklist below) | `written` → ApplyOutcome |
| ApplyOutcome | agent work | triager | "Apply the outcome"; "apply the role directly" | `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage` → the end of the same name |

### Rules inside states

- **ListItems, `attention`**: buckets in this order: "Unlabeled: never triaged"; "`needs-triage`: evaluation in progress"; "`needs-info` with reporter activity since the last triage notes". Each "oldest first", with counts. When PRs are in scope include external PRs and tag every line; "Discovery surfaces only *external* PRs". When they are not in scope, issues only. An empty bucket shows count 0.
- **ListItems, `readyForAgent`**: items carrying `ready-for-agent`, same line format.
- **ReadItem**: "an explicitly named PR is always triaged regardless of author".
- **MarkInTriage** (q4): makes `needs-triage` the item's only state role in the tracker, through the label mapping, and the current role in the item record. Posts no comment, leaves the category and closes nothing. Never reached by listing or by a quick override, nor before a conflict is resolved.
- **GatherContext**: search redundancy "by domain concept (not just the request's wording), and report where you looked". Always record both checks, also when nothing was found.
- **Recommend**: a found implementation gives the recommendation `wontfix`, reason `alreadyImplemented` ("If found, it's an already-implemented `wontfix` (step 5)"). A resembling prior rejection is surfaced, not decided.
- **VerifyClaim**: bug: "reproduce it from the reporter's steps". PR: "check it out, run the relevant tests or commands", confirm "the diff does what it claims". `confirmed` requires a code path; `insufficientDetail` proposes `needs-info`.
- **AskRound**: never re-ask a question resolved in prior notes or earlier rounds.
- **CheckTransition**: usual is: no state role or `needs-triage` → any of the five; an unlabeled item or an answered `needs-info` is already `needs-triage` here, through MarkInTriage. Unusual is every other change: `needs-info` without a reply, or from `ready-for-agent`, `ready-for-human` or `wontfix`. The same current and chosen role is usual. ConfirmMove uses this rule for its flag (an answered `needs-info` counts as `needs-triage`), except that a direct move of an unlabeled item to anything but `needs-triage` is also flagged ("an unlabeled issue normally goes to `needs-triage` first").
- **ConfirmMove** (q2): waits for a yes, once. It lists role changes, comment and close, and must not reopen the decision: no other target is offered, no recommendation or grilling. For `ready-for-agent` it asks about the brief; the role is applied either way once confirmed.
- **DecideOutcome** (q1): shows the verification report and the triager's proposal (which verification may have changed), and asks again after grilling with what was established.
- **WriteComment**: every comment, or issue, "**must** start with this disclaimer": `> *This was generated by AI during triage.*` (a trigger can check this). By outcome:
  - `ready-for-agent`: "an agent brief comment", per AGENT-BRIEF.md; for a PR the brief is for "the next step on the diff". It holds the verification result when there is one.
  - `ready-for-human`: "same structure as an agent brief, but note why it can't be delegated"; for a PR, "ready for a human to merge".
  - `needs-info`: the template: `## Triage Notes`, "What we've established so far", "What we still need from you (@reporter)" with the reporter's handle. "Capture everything resolved during grilling" under "established so far", also when grilling was stopped (q3); questions "specific and actionable".
  - `wontfix`, already implemented: "Point to where it lives; do **not** write to `.out-of-scope/`".
  - `wontfix`, rejected bug: "a polite explanation"; no `.out-of-scope/` record.
  - `wontfix`, rejected enhancement: the `.out-of-scope/` record and a comment linking to it.
  - `needs-triage`: "Optional comment if there's partial progress"; may write none.
- **ApplyOutcome**: order: `.out-of-scope/` record (if any), comment (if any), labels, close (`wontfix` only). Leaves "exactly one category role and one state role", through the label mapping, removing the others.

## Ends

| End | What must hold | Source |
| --- | --- | --- |
| `readyForAgent` | Role applied with one category; the agent brief posted, except on a direct move where the maintainer declined it | "post an agent brief comment" |
| `readyForHuman` | Role applied with one category; brief posted, with why it can't be delegated | "note why it can't be delegated" |
| `needsInfo` | Role applied with one category; triage notes with questions posted. Handed to the reporter | "post triage notes" |
| `wontfix` | Role applied with one category; comment by reason posted; item closed; `.out-of-scope/` written only for a rejected enhancement | "close the issue, with the comment depending on *why*" |
| `needsTriage` | Role applied with one category; comment posted only if there is partial progress | "apply the role" |
| `listed` | The list was shown and nothing was picked; tracker unchanged | "Show counts and a one-line summary per item" |
| `leftUnchanged` | The maintainer declined at ClarifyRequest, ResolveConflict or ConfirmMove; nothing was written to the tracker | (engine) serves "ask the maintainer before doing anything else" and "Confirm what you're about to do" |
| `leftWithoutOutcome` | The maintainer declined at GiveDirection or DecideOutcome; no outcome, comment or close was written. An item marked by MarkInTriage stays `needs-triage` ("evaluation in progress"); any other keeps its roles. Glossary/ADR edits from grilling stay | (engine) serves "Wait for direction" |
| `setupMissing` | The maintainer was told to run `/setup-matt-pocock-skills`; nothing else was done | "If not, tell the user to run…" |

Engine failures: `failed` and `timedOut`, from agent states only. No child processes, so no `childFailed`.

## Loops

| Loop | Bound |
| --- | --- |
| InterpretRequest / ReadItem → ClarifyRequest → InterpretRequest | The maintainer ends it (`declined`) |
| RouteItem → ResolveConflict → RouteItem | Once: the resolved role is the single current one |
| AskRound ⇄ AnswerRound | No maximum (q3): the triager ends it when nothing that matters is left to ask (`shaped`), or the maintainer stops it (`declined`); what was resolved is kept |
| DecideOutcome → AskRound → … → DecideOutcome | The maintainer ends it by choosing an outcome or declining |
| CheckTransition → ConfirmUnusual → DecideOutcome | The maintainer ends it by confirming or declining |

## Waits

- No deadline or timer is named. "Wait for direction" is the person's step GiveDirection, without a limit.
- The reporter's reply is not waited for inside the run: `needs-info` ends it, and a later invocation picks the item up ("`needs-info` with reporter activity since the last triage notes"; "Resuming a previous session").

## Gaps

### Decided here

1. **Already implemented against "Recommend… Wait for direction".** "it's an already-implemented `wontfix` (step 5)" could skip step 2, but step 2 reports "whether it's already implemented". Reading: it is recommended, and the maintainer's `outcomeChosen` goes to step 5, skipping verification and grilling.
2. **Outcome chosen at GiveDirection.** Allowed without verification: "The maintainer can override at any time". "At any time" is served at every person's step of the triage; no interrupt of running agent work is added.
3. **Verifying an enhancement issue.** Only bugs and PRs have a method, but "check that the claim holds up" is general. Reading: same state; confirm in the code that the described lack exists.
4. **Who answers the grilling.** Not named; the maintainer, the only person in the session. Questions for the reporter go through `needs-info`.
5. **Direct move to another state.** Only `ready-for-agent` has an optional brief. Reading: `ready-for-human`, `needs-info` and `wontfix` still get their step 5 comment, since the confirmation lists "comment, close"; ConfirmMove asks for a `wontfix` reason, and a note the comment can use.
6. **Category on a direct move.** The item must carry "exactly one category role". Reading: ConfirmMove shows the present category and requires one when none or both are set.
7. **Conflict and then declined.** The role chosen in ResolveConflict reaches the tracker at MarkInTriage or ApplyOutcome; an end before either leaves the conflict there. Two category roles are not a conflict to ask about ("If state roles conflict"); the outcome's category settles them.
8. **One item per run.** "Let the maintainer pick" and "Triage a specific issue or PR" are singular; the next item is a new invocation.
9. **Picking from the ready-for-agent list.** The source gives picking only for the attention list. Reading: the same PickItem, where picking is optional.
10. **`needs-info` without a reply, named by the maintainer.** It is still triaged, and keeps `needs-info` until an outcome is applied; the recommendation says which questions are unanswered ("present an updated picture before continuing").
11. **"Every comment or issue posted"** with the disclaimer: no step posts a new issue; the rule applies to comments.
12. **`wontfix` for a PR.** "close the issue" also closes the PR ("a PR is an issue with attached code").
13. **Running a PR's code.** The source names no isolation for "check it out, run the relevant tests". Reading: a separate checkout, so the working copy is untouched.

### Out of scope

- Front matter ("name: triage", "disable-model-invocation: true"): configures only the source's own runtime.
- "call the Skill tool twice, for "grilling" and "domain-modeling"": the tool call is the runtime's; the work (rounds of questions, sharpening terms, updating glossary and ADRs) is kept in AskRound, whose prompt names the skills to use when available.
- "the maintainer invokes `/triage`": the slash command is the runtime's; the request is the start parameter `request`.
- What the reporter, the AFK agent and the human implementer do afterwards: follows the end.

## Answers

- **q1** (`owner`): the maintainer decides after verification, on the triager's proposal: grill or pick an outcome; asked again after grilling. Decides DecideOutcome.
- **q2** (`owner`): wait for a yes, one confirmation, without reopening the decision; for `ready-for-agent` also ask about the brief, the role being applied either way; declining leaves the item unchanged. Decides ConfirmMove, RouteComment and the end `leftUnchanged`.
- **q3** (`owner`): no maximum of grilling rounds; it ends when nothing that matters is left to ask or the maintainer stops it; what was resolved is kept, under "established so far" for `needs-info`. Decides the loop AskRound ⇄ AnswerRound and WriteComment.
- **q4** (`owner`, against the recommendation): apply `needs-triage` when triage starts on an unlabeled item or a `needs-info` item with a reply; the final outcome replaces it; listing changes nothing, a quick override goes straight to its target, a conflict is asked about first. Decides RouteItem, MarkInTriage and the end `leftWithoutOutcome`.
- **q5** (`owner`): no approval of the comment text; it is posted once the outcome is chosen or confirmed, and must start with the disclaimer. Decides WriteComment → ApplyOutcome, with no person's step between.
