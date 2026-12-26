# Analysis: Triage

Source: `source.md`, an agent skill ("Move issues and external PRs through a state machine of triage roles, categorise, verify, grill if needed, and write agent-ready briefs").

One run handles one request of the maintainer: a listing, the triage of one item, or a quick override of one item. "Item" below means an issue or a PR ("**a PR is an issue with attached code**, using the same roles, same states, and same machine").

Two different things are called "state" in the source. The **state roles** (`needs-triage`, …) are labels on the item, i.e. data. The process stages in `## States` are the chart's states.

## Cast

| Role | What it does | Source |
|---|---|---|
| maintainer | **Starts the run** with a request in natural language; picks an item, directs the triage, answers grilling questions, settles conflicts, confirms overrides and unusual outcomes | "The maintainer invokes `/triage` and describes what they want in natural language"; "Let the maintainer pick"; "Wait for direction" |
| triage agent | Interprets the request, queries the tracker, gathers context, recommends, verifies, grills, writes briefs, notes and explanations, posts comments, sets roles, closes | "Interpret the request and act"; "Tell the maintainer your category and state recommendation" |
| issue tracker | Outside system: holds items, comments, labels | "Query the issue tracker" |
| reporter | **Out of run** (end `needsInfo`): replies on the tracker after the run; the reply is seen by a later run | "waiting on reporter for more information"; "once the reporter replies" |
| AFK agent | **Out of run** (end `readyForAgent`): picks the item up from its brief | "fully specified, ready for an AFK agent" |
| human implementer / merger | **Out of run** (end `readyForHuman`): implements the issue, or merges the PR | "needs human implementation"; "ready for a human to merge" |

One triage agent only: the source names no separate reviewer or verifier. "grilling" and "domain-modeling" are skills the triage agent calls, not roles.

## Data

| Entity / value | Content | Written by | Read by |
|---|---|---|---|
| `request` (start parameter) | the maintainer's words: "Show me anything that needs my attention", "Let's look at #42", "Move #42 to ready-for-agent", "What's ready for agents to pick up?" | maintainer (start), again in ClarifyRequest | InterpretRequest |
| `trackerConfig` (start parameter) | whether PRs are "a request surface", "who counts as external", how "a bare `#42`" resolves | outside the run | InterpretRequest, ListAttention, ListReady, ReadItem |
| `labelMapping` (start parameter, may be missing) | canonical role → tracker label: "The actual label strings used in the issue tracker may differ" | outside the run | CheckMapping, every state reading or setting roles |
| `mode` | `attention`, `item`, `override`, `ready` or `unclear` | InterpretRequest | the route after it, and after ReadItem / ResolveConflict |
| `itemRef` | the item named ("#42") or picked | InterpretRequest, PickItem | ReadItem and all later states |
| `targetRole` | the state role an override names ("move #42 to ready-for-agent") | InterpretRequest | PlanOverride |
| attention list | three buckets, "oldest first", "counts and a one-line summary per item", lines tagged "`[PR]` or `[issue]`" when PRs are in scope | ListAttention | PickItem |
| ready list | the `ready-for-agent` items | ListReady | the maintainer, at end `listed` |
| item record | kind (issue / PR), author, current category and state roles, the conflicting state roles if any | ReadItem | ReadItem's route, GatherContext, PlanOverride, SettleOutcome |
| `settledRole` | the state role the maintainer keeps when roles conflict | ResolveConflict | GatherContext, PlanOverride, SettleOutcome (as the current role) |
| context and recommendation | "body, comments, labels, author, dates; for a PR, the diff too"; resolved questions of prior notes, and the reporter's answers; redundancy finding and "where you looked"; `.out-of-scope/` entries that resemble it; "category and state recommendation with reasoning"; "a brief codebase summary … (including whether it's already implemented)" | GatherContext | DirectTriage and all later writers |
| direction | category (`bug` / `enhancement`), outcome (one state role), for `wontfix` the reason (`implemented` / `rejected`), a note | maintainer in DirectTriage, changed in ConfirmOutcome | VerifyClaim, GrillRequest, SettleOutcome, RouteOutcome |
| verification report | what was run and what happened: `confirmed` "(with code path)", `failed`, `insufficientDetail`; whether grilling is needed | VerifyClaim | its route, GrillRequest, DirectTriage's successors, WriteBrief |
| `proposed` outcome | the state role (and `wontfix` reason) the evidence now points to, with why | GatherContext, then VerifyClaim, then each GrillRequest round | SettleOutcome, ConfirmOutcome |
| grilling record | the current round's questions; everything resolved so far ("Capture everything resolved during grilling"); terms and decisions landed in `GLOSSARY.md` / ADRs | GrillRequest (questions, record), maintainer (answers) | AnswerQuestions, GrillRequest, WriteBrief, WriteTriageNotes |
| override plan | "role changes, comment, close"; the unusual-transition flag, if any; for `wontfix` the category and reason | PlanOverride | ConfirmOverride, RouteOutcome |
| `writeBrief` | yes / no, asked only when moving to `ready-for-agent` | maintainer in ConfirmOverride | RouteOutcome |
| `outcome` (final) | category, state role, `wontfix` reason, taken from the direction or the confirmed plan | SettleOutcome, ConfirmOutcome or ConfirmOverride | RouteOutcome, ApplyOutcome |
| comment draft | brief, triage notes, explanation or progress note, starting with the disclaimer | WriteBrief, WriteTriageNotes, WriteClosing, WriteProgress | ApplyOutcome |
| `.out-of-scope/` entry | only for a rejected enhancement | WriteClosing | ApplyOutcome (link), later runs' "prior rejection" check |
| applied record | the comment posted, the labels now on the item, closed or not | ApplyOutcome | the ends |

Rules on the data:

- **Disclaimer.** "Every comment or issue posted to the issue tracker during triage **must** start with this disclaimer": `> *This was generated by AI during triage.*`. Every comment draft, on every route, override included.
- **One of each role.** "Every triaged issue should carry exactly one category role and one state role." Checked after ApplyOutcome: the old state role is removed when the new one is set.
- **Category roles**: `bug` "something is broken"; `enhancement` "new feature or improvement". **State roles**: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
- **PR readings**: `ready-for-agent` "means a brief is attached and an agent should take the next step on the diff"; `ready-for-human` "means it's ready for a human to merge". The brief is worded accordingly.

## Outside

| Resource | What the process does with it | Source |
|---|---|---|
| issue tracker | reads items, comments, labels, dates, authors, PR diffs; posts comments; sets and removes role labels; closes items | "Query the issue tracker"; "post an agent brief comment"; "apply the role"; "close the issue" |
| issue-tracker config | read: PRs in scope?, who is external, resolving `#42` | "see the issue-tracker config"; "the tracker config defines who counts as external" |
| label mapping | read; when missing the run stops with a message | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" |
| codebase | explored, searched for an existing implementation; a PR is checked out, its tests or commands run; a bug is reproduced | "Explore the codebase"; "check it out, run the relevant tests or commands"; "reproduce it from the reporter's steps" |
| `GLOSSARY.md`, ADRs | read while exploring; updated during grilling | "using the project's domain glossary, respecting ADRs in the area"; "updating `GLOSSARY.md`/ADRs inline as decisions land" |
| `.out-of-scope/*.md` | read for prior rejections; written for a rejected enhancement only | "read `.out-of-scope/*.md` and surface any that resembles this request"; "write to `.out-of-scope/`" |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | read by WriteBrief and WriteClosing | "how to write durable agent briefs"; "how the `.out-of-scope/` knowledge base works" |
| skills "grilling", "domain-modeling" | both called by GrillRequest | "call the Skill tool twice, for \"grilling\" and \"domain-modeling\"" |

The tracker, the repository, the reference docs and the config are parameters with fakes in tests.

## States

"→ failed" on every agent state is the engine's failure route (see `## Ends`), not repeated in the table.

| State | Kind | Role | Source's words | Events → target |
|---|---|---|---|---|
| CheckMapping | decision (on `labelMapping`) | (decision) | "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`" | `mappingGiven` → InterpretRequest; `mappingMissing` → end `setupNeeded` |
| InterpretRequest | agent work | triage agent | "Interpret the request and act"; "Resolve a bare `#42` to an issue or PR per the tracker config" | `attentionAsked` → ListAttention; `itemNamed` → ReadItem; `overrideAsked` → ReadItem; `readyAsked` → ListReady; `unclear` → ClarifyRequest |
| ClarifyRequest | person's step | maintainer | (assumed) from "describes what they want in natural language": a request none of the four forms fits, or an override without item or role | `clarified` → InterpretRequest; `declined` → end `leftAsIs` |
| ListReady | agent work | triage agent | "What's ready for agents to pick up?" | `readyListed` → end `listed` |
| ListAttention | agent work | triage agent | "Query the issue tracker and present three buckets, oldest first"; "Show counts and a one-line summary per item"; tags and external-only filter for PRs | `attentionListed` → PickItem; `nothingWaiting` → end `listed` |
| PickItem | person's step | maintainer | "Let the maintainer pick" | `picked` → ReadItem; `declined` → end `listed` |
| ReadItem | agent work | triage agent | "Read the full issue or PR"; "If state roles conflict, flag it"; "an explicitly named PR is always triaged regardless of author" | `conflictFound` → ResolveConflict; `triageDue` → GatherContext (modes item, attention); `overrideDue` → PlanOverride (mode override); `itemNotFound` → ClarifyRequest |
| ResolveConflict | person's step | maintainer | "If state roles conflict, flag it and ask the maintainer before doing anything else" | `resolved` → GatherContext, or PlanOverride in mode override; `declined` → end `leftAsIs` |
| GatherContext | agent work | triage agent | Step 1 whole: "Gather context" with prior notes, codebase, "(a) **redundancy**", "(b) **prior rejection**"; the content of step 2, "Recommend"; "check whether the reporter has answered any outstanding questions, and present an updated picture before continuing"; "an unlabeled issue normally goes to `needs-triage` first"; "`needs-info` returns to `needs-triage` once the reporter replies" | `recommended` → DirectTriage |
| DirectTriage | person's step | maintainer | "Tell the maintainer your category and state recommendation with reasoning, plus a brief codebase summary"; "Wait for direction" | `verificationAsked` (carry on; the default) → VerifyClaim; `outcomeSet` (`wontfix`, `needs-triage`, or any outcome the maintainer wants applied as it is) → SettleOutcome; `declined` → end `leftAsIs` |
| VerifyClaim | agent work | triage agent | "**Verify the claim.** Before any grilling, check that the claim holds up"; "Report what happened: confirmed (with code path), failed, or insufficient detail"; "Grill (if needed)" | `grillingNeeded` → GrillRequest; `verified` (no grilling needed, whichever result) → SettleOutcome. The report is shown to the maintainer on both events (q2) |
| GrillRequest | agent work (one visit per round) | triage agent | "grill it into shape a round of questions at a time, sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land"; "Don't re-ask resolved questions" | `questionsAsked` → AnswerQuestions; `shaped` (specified well enough for its outcome) → SettleOutcome; `reporterNeeded` (what is missing can only come from the reporter; proposes `needs-info`) → SettleOutcome |
| AnswerQuestions | person's step | maintainer | "a round of questions at a time" | `answered` → GrillRequest; `grillingEnded` (declined: enough) → SettleOutcome |
| SettleOutcome | decision (on direction, `proposed`, the current role) | (decision) | "flag transitions that look unusual and ask before proceeding"; "insufficient detail (a strong `needs-info` signal)" | `settled` (proposed = directed and the transition is usual) → RouteOutcome; `confirmationNeeded` (the evidence or grilling no longer fits the direction, or the transition is unusual) → ConfirmOutcome |
| ConfirmOutcome | person's step | maintainer | "flag transitions that look unusual and ask before proceeding"; "The maintainer can override at any time" | `outcomeConfirmed` (with the outcome chosen, the proposed one preset) → RouteOutcome; `declined` → end `leftAsIs` |
| PlanOverride | agent work | triage agent | "Confirm what you're about to do (role changes, comment, close)"; "flag transitions that look unusual" | `planned` → ConfirmOverride |
| ConfirmOverride | person's step | maintainer | "Confirm what you're about to do …, then act"; "If moving to `ready-for-agent` without a grilling session, ask whether they want to write an agent brief" | `overrideConfirmed` → RouteOutcome; `declined` → end `leftAsIs` |
| RouteOutcome | decision (on `outcome`, `writeBrief`) | (decision) | "**Apply the outcome:**" with its list | `briefDue` (`ready-for-agent` unless `writeBrief` is no; `ready-for-human`) → WriteBrief; `notesDue` (`needs-info`) → WriteTriageNotes; `closingDue` (`wontfix`) → WriteClosing; `progressDue` (`needs-triage` with partial progress) → WriteProgress; `roleOnly` (`needs-triage` without progress; `ready-for-agent` with `writeBrief` no) → ApplyOutcome |
| WriteBrief | agent work | triage agent | "post an agent brief comment"; "same structure as an agent brief, but note why it can't be delegated (judgment calls, external access, design decisions, manual testing)" | `drafted` → ApplyOutcome |
| WriteTriageNotes | agent work | triage agent | "post triage notes (template below)"; "Questions must be specific and actionable, not \"please provide more info\"" | `drafted` → ApplyOutcome |
| WriteClosing | agent work | triage agent | "close the issue, with the comment depending on *why*" | `drafted` → ApplyOutcome |
| WriteProgress | agent work | triage agent | "Optional comment if there's partial progress" | `drafted` → ApplyOutcome |
| ApplyOutcome | agent work (outside action) | triage agent | "apply the role"; "post …"; "then close" | `readyForAgent`, `readyForHuman`, `needsInfo`, `closedWontfix`, `needsTriage` → the end of that name, by `outcome` |

Checklists of the larger states (each point is a demand of the source):

- **ListAttention**: the three buckets are "**Unlabeled**: never triaged", "**`needs-triage`**: evaluation in progress", "**`needs-info` with reporter activity since the last triage notes**: needs re-evaluation"; each oldest first; a count per bucket; one summary line per item; when PRs are in scope, `[PR]` / `[issue]` on each line and "only *external* PRs"; when not, no PRs.
- **GatherContext**: full item, with the diff for a PR; prior notes parsed, resolved questions and the reporter's answers listed; codebase explored with glossary and ADRs; redundancy searched "by domain concept (not just the request's wording)", with "where you looked"; an implementation found makes the recommendation `wontfix`, reason `implemented`; `.out-of-scope/*.md` read and any resembling entry surfaced; category, state role and reasoning; codebase summary; the item's label moved to `needs-triage` when it had no state role, or had `needs-info` and the reporter replied: done as evaluation starts, before direction, replacing `needs-info` so one state role remains, without a comment (q8). Never in ListAttention, on an override, or while state roles conflict.
- **VerifyClaim**: reports what happened in every case, whether or not the maintainer is asked again (q2); an enhancement issue is checked lightly: the behaviour is missing and what the request says about current behaviour is true, reusing the redundancy result of GatherContext instead of searching again (q3); a bug is reproduced "from the reporter's steps"; a PR is checked out and "the relevant tests or commands" run; `confirmed` names the code path; `insufficientDetail` proposes `needs-info`.
- **DirectTriage**: `outcomeSet` skips verification and grilling, because the maintainer has seen the recommendation and directs the outcome as it is (q6). For an already implemented request the form presets it: the redundancy check is its evidence, and it still waits for this direction before being closed.
- **ConfirmOverride**: one go-ahead for everything: role changes, comment, close, any unusual-transition flag and, for `ready-for-agent`, the brief question. It does not question the decision itself: "trust them and apply the role directly" (q7).
- **WriteBrief**: follows `AGENT-BRIEF.md`; carries the confirmed verification and what grilling resolved; for `ready-for-human` the reason it cannot be delegated; for a PR, the next step on the diff, or that it is ready to merge.
- **WriteTriageNotes**: heading "## Triage Notes", "**What we've established so far:**" with everything resolved during grilling, "**What we still need from you (@reporter):**" with specific questions; `@reporter` is the item's author.
- **WriteClosing**, by reason and category:
  - already implemented: "Point to where it lives; do **not** write to `.out-of-scope/`";
  - rejected bug: "give a polite explanation"; no `.out-of-scope/` entry;
  - rejected enhancement: "write to `.out-of-scope/`, link to it from a comment", per `OUT-OF-SCOPE.md`.
- **ApplyOutcome**: posts the draft if there is one, disclaimer first; leaves exactly one category and one state role, using the mapped label strings; for `wontfix` closes the item last ("then close").

Usual transitions, for SettleOutcome and PlanOverride: none → `needs-triage`; `needs-triage` → `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; `needs-info` → `needs-triage` after a reply; keeping the current role. Everything else is unusual, for example `wontfix` → `ready-for-agent`, or an override from no role straight to `ready-for-agent`.

## Ends

| End | What must hold | Source |
|---|---|---|
| `readyForAgent` | the item carries its category role and `ready-for-agent`; an agent brief is posted, disclaimer first, except on an override where the maintainer declined the brief | "post an agent brief comment"; "ask whether they want to write an agent brief" |
| `readyForHuman` | category role and `ready-for-human`; a brief is posted that says why it cannot be delegated | "same structure as an agent brief, but note why it can't be delegated" |
| `needsInfo` | category role and `needs-info`; triage notes posted, with what is established and specific questions; handed to the reporter (out of run); the run does not wait for the reply (q1) | "post triage notes (template below)" |
| `closedWontfix` | category role and `wontfix`; the comment for its reason posted; the item closed; an `.out-of-scope/` entry exists and is linked if and only if it is a rejected enhancement | "close the issue, with the comment depending on *why*" |
| `needsTriage` | category role and `needs-triage`; a comment only when there is partial progress | "apply the role. Optional comment if there's partial progress" |
| `listed` | the list asked for was made (attention or ready); no item was picked and no item changed | "Show counts and a one-line summary per item"; "What's ready for agents to pick up?" |
| `leftAsIs` | the maintainer declined to go on; no comment posted, nothing closed, no outcome role applied; when stopped after GatherContext, the item keeps the `needs-triage` set there (q8) | (assumed) every form can be declined |
| `setupNeeded` | no label mapping was given; the message tells the user to run `/setup-matt-pocock-skills`; the tracker was not touched | "If not, tell the user to run `/setup-matt-pocock-skills`" |
| `failed` | engine end: an agent state failed | the engine; no wording of the source |

No `timedOut` (the source gives no time limit) and no `childFailed` (no per-item or parallel work).

## Loops

| Loop | Bound |
|---|---|
| ClarifyRequest → InterpretRequest, until the request is clear; also from ReadItem when the item does not exist | the maintainer ends it by declining |
| GrillRequest ↔ AnswerQuestions, "a round of questions at a time" | no number in the source; no fixed maximum (q4): ends when the request is specified well enough for its outcome (`shaped`), when only the reporter can supply what is missing (`reporterNeeded`), or when the maintainer says enough (`grillingEnded`) |

`needs-info` ↔ `needs-triage` is a loop over the item's life, across runs and not inside one (q1). There is no loop back to the attention list: one item per run (q5). DirectTriage has no send-back: a correction by the maintainer is the direction itself.

## Waits

None with a duration; the source names no deadline or timer. The run waits only on the maintainer's forms ("Wait for direction"). The reporter's reply is waited for on the tracker, outside the run (q1).

## Answers

The owner answered all eight. "fact" and "assume" are the owner's own marks: read from the text, or assumed; the assumed ones belong in `RESULT.md`.

- **q1** (owner, fact): the run ends at `needsInfo` and does not wait for the reporter. The item comes back through the attention list ("`needs-info` with reporter activity since the last triage notes") and a later run resumes from the notes. Decides end `needsInfo`, `## Waits`.
- **q2** (owner, assume): the maintainer decides. What verification found is reported in every case; the maintainer is asked again only when the evidence or grilling no longer fits the direction or the transition is unusual; otherwise the directed outcome is applied without asking. Decides VerifyClaim, SettleOutcome, ConfirmOutcome.
- **q3** (owner, fact): enhancement issues are verified too, lightly: the behaviour is missing and the request's statements about current behaviour are true, reusing step 1's redundancy result. Decides VerifyClaim.
- **q4** (owner, fact): no fixed maximum of grilling rounds; it ends when the request is specified well enough for its outcome or the maintainer says enough; if only the reporter can supply what is missing, stop and use `needs-info`. Decides GrillRequest (`shaped`, `reporterNeeded`), AnswerQuestions (`grillingEnded`).
- **q5** (owner, assume): one item per run, no return to the list. Decides PickItem and the ends.
- **q6** (owner, assume): grilling only if needed; verification is skipped only when the maintainer, having seen the recommendation, directs an outcome to be applied as it is. An already implemented request goes straight to step 5 on its redundancy evidence, but waits for that direction before being closed. Decides DirectTriage (`outcomeSet`).
- **q7** (owner, assume): an override waits for one go-ahead that asks everything at once (role changes, comment, close, unusual-transition flag, brief question) without questioning the decision. Decides ConfirmOverride.
- **q8** (owner, assume): `needs-triage` is set when evaluation starts in a triage run, before direction; it replaces `needs-info`, needs no comment and stays if the maintainer stops. Not when listing, not on a quick override; with conflicting state roles the maintainer is asked before any label changes. Decides GatherContext, ReadItem, ResolveConflict, end `leftAsIs`.

Reading taken on q4: a `needs-info` proposed by `reporterNeeded` goes through SettleOutcome like any other, so by q2 the maintainer confirms it when they had directed something else.

## Gaps

All questions put to the owner are settled in `## Answers`; none is open.

Settled here, not asked:

- **Missing mapping** stops the run before any work, since no role can be read or set without it.
- **Conflicting state roles on an override**: "before doing anything else" wins over "apply the role directly", so ResolveConflict comes first on both routes.
- **Conflicting or missing category role**: the source flags only state roles; the category is chosen in DirectTriage or shown in the override plan.
- **Unusual transitions on an override**: "trust them" and "ask before proceeding" both hold; the flag is a line in the ConfirmOverride form, not an extra step.
- **Brief declined**: the role is applied without a comment. The question is about the brief, not the move.
- **Overrides to other roles** keep the comments of step 5 (notes, explanation, human brief), since the plan names "comment, close"; only `ready-for-agent` makes its comment a question.
- **`wontfix` on an override** needs a category and a reason (implemented / rejected); PlanOverride reads them from the item and ConfirmOverride lets the maintainer correct them.
- **Who is grilled**: not named; the maintainer, the only person in the session. What only the reporter knows goes into triage notes (`needs-info`).
- **`wontfix` for a PR**: "close the issue" reads as close the PR.
- **"What's ready for agents"**: shown, then the run ends; the source asks for no pick there.
- **`AGENT-BRIEF.md` and `OUT-OF-SCOPE.md`** are referred to but not supplied with the source. Their paths are parameters, and tests need fakes marked as such; do not present their content as the source's.
- **Named PR while PRs are out of scope**: "an explicitly named PR is always triaged regardless of author" concerns the author filter; a named PR is triaged.

Out of scope:

- `disable-model-invocation: true` and the front matter's `name`: settings of the skill's own runtime.
- The `/triage` command: replaced by starting the run with `request`.
- "call the Skill tool twice": the tool mechanics are the runtime's; the two skills are named in GrillRequest's prompt.
- What the AFK agent, the human implementer or the reporter does after the end: outside this process.
