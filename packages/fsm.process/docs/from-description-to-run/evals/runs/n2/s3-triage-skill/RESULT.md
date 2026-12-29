# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (3677 lines) into 117 files (27312 lines). 81 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Triage
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Triage 130 pairs, 47 covering routes; 60 ms)
cases: ok (45 table leaves, 30514 cases, 58 from cases.json; 2887 ms)
  paths-needed: 28 crossings, 28 covered, 0 no path checks; keep 6 of 82 paths: answer-replied-brief-wanted-asked-again, close-failed, doubt-doubted-comment-kind-enhancement-rejected, left-as-is, pick-left-as-is, real-as-given
  branches: 23 decision branches, 23 taken by a path
PASS       answer-left-as-is (leftAsIs)
PASS       answer-parked-sets-2 (inTriage)
PASS       answer-parked (inTriage)
PASS       answer-replied-brief-wanted-asked-again (forAgent)
PASS       answer-replied-brief-wanted (forAgent)
PASS       answered (answered)
PASS       as-given (forAgent)
PASS       buckets-check-failed (workStopped)
PASS       buckets-failed (workStopped)
PASS       close-failed (workStopped)
PASS       close-held-back (workStopped)
PASS       close-stopped (workStopped)
PASS       closed (closed)
PASS       confirm-confirmed-sets-2-brief-wanted-roles-differ (workStopped)
PASS       confirm-confirmed-sets-brief-wanted-roles-differ (workStopped)
PASS       confirm-left-as-is-2 (leftAsIs)
PASS       confirm-left-as-is (leftAsIs)
PASS       direct-directed-arm-1-notes-wanted-roles-differ (workStopped)
PASS       direct-directed-arm-2 (closed)
PASS       direct-directed-sets-2 (closed)
PASS       direct-directed-sets (closed)
PASS       direct-left-as-is (leftAsIs)
PASS       doubt-doubted-comment-kind-enhancement-rejected (workStopped)
PASS       doubt-doubted-comment-kind-notes-wanted (askedReporter)
PASS       doubt-doubted-in-triage (inTriage)
PASS       doubt-doubted-onward-carried-on (forAgent)
PASS       doubt-doubted-placed-for-human (forHuman)
PASS       doubt-doubted (closed)
PASS       doubt-info-lacking-placed-roles-differ (workStopped)
PASS       doubt-info-lacking (askedReporter)
PASS       draft-brief-failed (workStopped)
PASS       draft-brief-revised (forHuman)
PASS       draft-brief-stopped (workStopped)
PASS       draft-closing-failed (workStopped)
PASS       draft-closing-stopped (workStopped)
PASS       draft-notes-failed (workStopped)
PASS       draft-notes-revised (askedReporter)
PASS       draft-notes-stopped (workStopped)
PASS       draft-rejection-failed (workStopped)
PASS       draft-rejection-revised (workStopped)
PASS       draft-rejection-stopped (workStopped)
PASS       find-check-failed (workStopped)
PASS       find-failed (workStopped)
PASS       for-agent (forAgent)
PASS       gather-failed (workStopped)
PASS       gather-revised (closed)
PASS       gather-stopped (workStopped)
PASS       in-triage (inTriage)
PASS       interpret-check-failed (workStopped)
PASS       interpret-failed (workStopped)
PASS       interpret-revised (nothingWaiting)
PASS       item-missing (itemMissing)
PASS       left-as-is (leftAsIs)
PASS       mode-triaging-comment-kind-enhancement-rejected (workStopped)
PASS       mode-triaging-placed-for-human (forHuman)
PASS       not-triage (notTriage)
PASS       nothing-waiting (nothingWaiting)
PASS       offer-brief-agreed-sets (forAgent)
PASS       offer-brief-left-as-is (leftAsIs)
PASS       onward-carried-on (forAgent)
PASS       pick-left-as-is (leftAsIs)
PASS       pick-picked-asked-again (closed)
PASS       pick-picked (closed)
PASS       question-changed (closed)
PASS       question-stopped (workStopped)
PASS       ready-check-failed (workStopped)
PASS       ready-failed (workStopped)
PASS       ready-revised (answered)
PASS       recommend-failed (workStopped)
PASS       recommend-stopped (workStopped)
PASS       redirect-decided-arm-1-notes-wanted-roles-differ (workStopped)
PASS       redirect-decided-arm-2 (closed)
PASS       redirect-decided-sets-2 (closed)
PASS       redirect-decided-sets (closed)
PASS       redirect-left-as-is (leftAsIs)
PASS       settled-settled-comment-kind-notes-wanted (inTriage)
PASS       settled-to-verify-comment-kind-enhancement-rejected (workStopped)
PASS       setup-needed (setupNeeded)
PASS       try-failed (workStopped)
PASS       try-revised (closed)
PASS       try-stopped (workStopped)
  unproved  Triage: 13 of 130 pair(s) no path's trace takes, each on a covering route: Look/Find:prFound, Look/SettleRoles:rolesSettled, Look/SettleRoles:reask, Override/Confirm:reask, Override/OfferBrief:reask, Assess/Direct:reask, Move:heldBack, Move:revise, Move:failed, MoveStopped:moveStopped, Move:checkFailed, Reconsider/Redirect:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
COVER   Triage/Find: no generated path sends prFound (a path made for it stops: CommentKind sends briefWanted, not bare): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Triage/SettleRoles (no generated path sends rolesSettled); Triage/Move (no generated path sends heldBack); Triage/MoveStopped (no generated path sends moveStopped)
PHASE   Triage/Draft: dissolved into its parent: it shares 2 cell(s) inside while 13 cross it (a composite groups states that share cells)
PHASE   Triage/Apply: dissolved into its parent: it shares 5 cell(s) inside while 14 cross it (a composite groups states that share cells)
PHASE   Triage/Intake: its steps share no cell: drop the phase (a group shares data, not a topic)
```

## Acceptance criteria nothing proves

- `Triage/Buckets`: Each bucket is oldest first and shows its count.
- `Triage/DraftNotes`: The questions are specific and actionable.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 2 | 0 |
| 1 | results | 4 | 3 | 0 |
| 1 | words | 6 | 2 | 0 |
| 2 | bounds | 1 | 0 | 0 |
| 2 | results | 2 | 0 | 0 |
| 2 | words | 1 | 0 | 0 |

Sent to the writer:

- high `Triage/Question`: `Question` has `rounds.max` 3 with `checkFailed`, and it is entered again for every answered round of grilling and again after `Reconsider.carriedOn`, so the bound meant for refused answers also caps the grilling. A request that needs a few rounds goes to `QuestionStopped` and `workStopped`: no comment is posted, no role is set, and what was resolved in `settled.md` never reaches the item. (it says: "grill it into shape a round of questions at a time") Suggested: Count only refused answers against the bound, starting again after each accepted `asking` or `changed`, so that the number of grilling rounds has no limit.
- medium `Triage/Question`: After a failed or doubted verification (or a `changed` finding) the maintainer may still direct a ready state, but `Question` is given neither `revision` nor any mark that this was already decided. It sees `Verdict: failed` against a ready `agreedState`, can return `changed` again, and sends the maintainer back to `Redirect` on the same finding until the rounds run out and the work stops. (it says: "The maintainer can override at any time") Suggested: Give `Question` the variable `revision`, plus a note set at `Redirect.decided` that the maintainer has ruled on it, and tell it not to raise that finding again.
- medium `Triage/Close`: When `Close` has already posted and closed but its answer is refused (for example `record` lacks `State: closed`) or is lost, the next visit reads "When it was closed or merged since ..., change nothing" and meets its own close. It returns `heldBack`, and the run ends `workStopped` saying nothing was applied although the comment, labels and close are on the tracker. Suggested: Say in the `Close` prompt that an item already closed with this `comment.md` and the wontfix label is this step's own work: finish what is missing and return `shut`.
- high `Triage/Verify`: A confirmed verification is never reported to the maintainer: Try confirmed goes to Grill, the Answer message shows only the item summary and the questions, and only Redirect (failed or insufficient) shows verification.md, which is not a result of the run. On the common confirmed route the brief is posted and the run ends forAgent without the maintainer having been told what was tried or the code path. (it says: "Report what happened: confirmed (with code path), failed, or insufficient detail (a strong `needs-info` signal).") Suggested: Show the maintainer the verification result on the confirmed and infoLacking routes too, for example by declaring verification.md a result of the run and including it in the Answer message.
- medium `Triage/Assess/Recommend`: Where the existing implementation was searched for is written only to context.md. Recommend is told to say whether and where the behaviour is implemented, not where it looked, so when nothing is found the maintainer's recommendation need not report the search at all. (it says: "search for an existing implementation of the requested behavior by domain concept (not just the request's wording), and report where you looked") Suggested: Have Recommend state in recommendation.md where the implementation was looked for, whether or not it was found.
- low `Triage/Close`: If a first visit to Close closes the item but its answer fails the check (for example `record` lacks `State: closed`), the revisit finds the item closed and is told to change nothing and return heldBack. The run then ends workStopped with no record, although it posted the comment and closed the item itself. Suggested: Tell Close that an item already carrying this run's comment and wontfix was closed by an earlier call: read it back and return shut.
- low `Triage/Move`: A maintainer's override that revives a closed wontfix item only changes labels: Move never reopens it and Confirm does not mention reopening. The run ends inTriage or forAgent while the item stays closed, so the attention list and ready queries over open items never show it. (it says: "The maintainer can override at any time") Suggested: When a closed item is moved to a state other than wontfix, name the reopening in Confirm and have Move reopen it.
- high `Triage/Redirect, Triage/Answer`: `directed` and `decided` replace `directionNote` with the current form's note or "", and `parked` replaces it with the park reply or "". A note given at Direct (say, "keep the API compatible") is erased when Verify or Grill leads to Redirect and its note is left blank, or when the grilling is parked, so Question and the drafters never see it. Suggested: In Redirect's `decided` and Answer's `parked`, append the new text to `vars.directionNote`, as OfferBrief already does.
- high `Triage/Question`: The maintainer can choose a ready state at Redirect despite a failed claim or a grilling finding, but Question is given neither `revision`, `recState` nor any record of that decision, only the state, category and note. It reads `Verdict: failed` against a ready state, returns `changed` again, and the maintainer is sent back to the question just answered, possibly repeatedly. Suggested: At Redirect's `decided`, keep the finding that was decided on in a variable, and have Question read it and not raise it again.
- high `Triage/DraftNotes, Triage/DraftClosing, Triage/DraftRejection, Triage/DraftBrief`: The maintainer agrees to what recommendation.md says, but no drafter reads it. After agreeing to needs-info or a rejection with a blank note (a rejection resting on the recommendation's reasoning, or questions it named), the drafter makes up its own questions or grounds, and these are posted without the maintainer seeing them; for ready-for-human, the reason it cannot be delegated is lost the same way. (it says: "**Recommend.** Tell the maintainer your category and state recommendation with reasoning") Suggested: Give recommendation.md as an optional input to the four drafting states and tell them to carry the agreed reasoning and questions, with the maintainer's later direction taking precedence.
- medium `Triage/Try`: The note at Direct ("Anything to take into account") is not an input of Try, which runs next. A maintainer's "reproduce it with the legacy config" is ignored, so the claim can be reported failed or insufficient and needs-info recommended. Suggested: Add `directionNote` to Try's inputs and prompt.
- medium `Triage/Move`: A quick move that revives a closed wontfix item (to needs-triage or a ready state) only changes labels and never reopens the item. The confirmed move ends as `inTriage`, `forAgent` or `forHuman`, but the item stays closed and no list of open items shows it. (it says: "The maintainer can override at any time") Suggested: Have Confirm say the closed item will be reopened, and have Move reopen it when the agreed state is not wontfix, without treating that earlier close as a change that holds the move back.
- low `Triage/DraftBrief, Triage/DraftNotes, Triage/DraftRejection, Triage/DraftClosing`: The drafting prompts list `directionNote` as something to read but never say to act on it; they say to use context.md, verification.md and settled.md. A note entered as "Anything the comment should say" can be left out of the posted comment. Suggested: Add to each drafting prompt that what directionNote asks for must be carried into the comment.
- medium `Triage/Move`: The changed prompt makes Move return `heldBack` for any merged pull request, including one already merged when found, and `moved` now requires `State: open`. Confirm still shows that move with `Reopen: no`, and Direct gives no warning. After the maintainer's yes and any drafting, no role or comment is applied, and the run ends `workStopped` although nothing changed since the direction. (it says: "If the maintainer says "move #42 to ready-for-agent", trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act.") Suggested: Let Move apply the roles and comment to a pull request that was already merged when found, without reopening it and accepting `State: merged` in `record`, and hold back only when it was merged since.
- low `Triage/Move`: The new rule refuses any merged pull request, even one already merged when it was found, and the `moved` check demands `State: open`. Direct and Confirm give no warning (Confirm says `Reopen: no`), so after the maintainer's go-ahead, and after any drafting, the run ends workStopped with no label or comment, and `stopped` is asked to say what changed when nothing did. (it says: "The maintainer can override at any time") Suggested: Hold back only a pull request merged since it was found; for one already merged, apply the labels and comment without reopening and let the check accept `State: merged`.
- low `Triage/Move`: Move now reopens a closed item, but `record` is only asked for `State: open`, the number, the labels and the comment link, so the run's result need not say it reopened anything. If Move then fails, `record` is emptied and stopped.md warns only of a comment, a label or a file, so a reopened item goes unmentioned. Suggested: Have Move write in `record` that it reopened the item, and have Tell's text name a possible reopen or close among what may already be changed.
- medium `Triage/Move`: Move now refuses every merged pull request, but neither Direct, Redirect nor Confirm says so: their reopen notice covers only `closed`, and Confirm even shows `Reopen: no` before asking "Go ahead?". A maintainer who names a merged PR and directs or confirms any state but wontfix answers every question, then gets `heldBack` and workStopped with no role changed. (it says: "The maintainer can override at any time; flag transitions that look unusual and ask before proceeding.") Suggested: Have Move set the roles (and post the comment) on a merged pull request without reopening it, and let its `moved` check accept `State: merged` for one found merged.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Triage/Move`: A closed item, such as an old `wontfix`, can be moved to an open state after the unusual-move confirmation, but neither `Confirm` nor `Move` mentions reopening it. `Move` only swaps the labels, and `Placed` ends `forAgent` or `forHuman` as a success on an item that stays closed, where nobody picking up open work will find it. (it says: "`ready-for-agent`: fully specified, ready for an AFK agent") Suggested: When a closed item is directed to a state other than wontfix, name the reopening in the confirmation, have `Move` reopen it and check that it reads back open.
- low `Triage/Direct`: Only the quick-move route computes and shows `unusual`; on the triage route the maintainer can direct at `Direct` or `Redirect` a move other than the recommended one (say on an item already `ready-for-agent` or `wontfix`), and it is applied without any flag or further question. (it says: "flag transitions that look unusual and ask before proceeding") Suggested: After a direction on the triage route, run the same unusual-move test as `Mode` and, when it flags, ask the maintainer to confirm before applying.
- medium `Triage/Grill`: Question edits GLOSSARY.md and the ADRs in the repository and lists the edits only in settled.md, which is not a result; `record` names tracker changes only, and stopped.md points to .out-of-scope/ but not to these files. A run that ends forAgent, inTriage, leftAsIs (a declined Answer) or workStopped never tells the maintainer that the repository's documents were changed. (it says: "sharpening domain terms and updating `GLOSSARY.md`/ADRs inline as decisions land") Suggested: Hand the list of changed glossary and ADR files out as a result on every end after Grill, including leftAsIs and workStopped.
- medium `Triage/Close`: DraftRejection writes the .out-of-scope/ entry before Close looks at the item. When Close returns heldBack (say a new comment changes the picture), nothing removes or names the entry: stopped.md carries only what changed on the item and a generic hint, so the knowledge base records as rejected a request that was not closed. (it says: "**Rejected (enhancement)**: write to `.out-of-scope/`, link to it from a comment, then close") Suggested: Check the item for changes before the entry is written, or on heldBack put outOfScopePath into stopped and say the entry is there although the item was not closed.
- medium `Triage/DraftNotes`: DraftNotes does not read recommendation.md, which lives only inside Assess. When the maintainer agrees to needs-info or needs-triage at Direct, the reasoning and missing information they approved are not handed to the writer (`revision` is empty unless a later check raised one), so the posted questions and partial progress can differ from or omit what was agreed. (it says: "Capture everything resolved during grilling under "established so far" so the work isn't lost. Questions must be specific and actionable, not "please provide more info".") Suggested: Make recommendation.md a file of the whole process and give it to DraftNotes as an optional input.
- medium `Triage/Interpret`: Interpret keeps only the item number and state from the request, and no later triage or move state reads `request`. In "move #42 to wontfix, we will not support Windows" or "look at #42, I think it only happens behind a proxy", the reason or hint is dropped, and the closing comment or .out-of-scope/ entry is written without it unless the maintainer types it again. (it says: "The maintainer invokes `/triage` and describes what they want in natural language. Interpret the request and act.") Suggested: Have Interpret return any remark in the request as the initial `directionNote` (shown at Confirm, and appended to by later forms), or give `request` to Gather, Recommend and the drafters.
- low `Triage/Confirm, Triage/OfferBrief`: Confirm's note is asked for as "Anything the comment should say", but on a move to needs-triage, or to ready-for-agent with the brief declined, `withComment` is `without` and nobody reads the note or OfferBrief's comment. The maintainer's words vanish without their being told. (it says: "`needs-triage`: apply the role. Optional comment if there's partial progress.") Suggested: Post a comment when a note was written on a needs-triage move, and tell the maintainer at OfferBrief that declining the brief posts nothing they wrote.

## Findings

- untested `cover:Triage/Find`: no generated path sends prFound (a path made for it stops: CommentKind sends briefWanted, not bare): give the outcomes, answers and branches before it examples that lead there (a list with two items, a value a later branch tests), or drop what cannot happen. The same stops 3 more: Triage/SettleRoles (no generated path sends rolesSettled); Triage/Move (no generated path sends heldBack); Triage/MoveStopped (no generated path sends moveStopped)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `for-agent` | `forAgent` | the shortest route to the end `forAgent` |
| `in-triage` | `inTriage` | the shortest route to the end `inTriage` |
| `closed` | `closed` | the shortest route to the end `closed` |
| `nothing-waiting` | `nothingWaiting` | the shortest route to the end `nothingWaiting` |
| `answered` | `answered` | the shortest route to the end `answered` |
| `left-as-is` | `leftAsIs` | the shortest route to the end `leftAsIs` |
| `item-missing` | `itemMissing` | the shortest route to the end `itemMissing` |
| `not-triage` | `notTriage` | the shortest route to the end `notTriage` |
| `setup-needed` | `setupNeeded` | the shortest route to the end `setupNeeded` |
| `pick-picked` | `closed` | `Pick` sends `picked` back to `Find` once |
| `doubt-info-lacking` | `askedReporter` | `Doubt` sends `infoLacking` back to `CommentKind` once |
| `doubt-doubted` | `closed` | `Doubt` sends `doubted` back to `Redirect` once |
| `onward-carried-on` | `forAgent` | `Onward` sends `carriedOn` back to `Question` once |
| `answer-parked` | `inTriage` | `Answer` sends `parked` back to `CommentKind` once |
| `close-held-back` | `workStopped` | `Close` sends `heldBack` back to `Tell` once |
| `gather-stopped` | `workStopped` | `GatherStopped` sends `gatherStopped` back to `Tell` once |
| `recommend-stopped` | `workStopped` | `RecommendStopped` sends `recommendStopped` back to `Tell` once |
| `try-stopped` | `workStopped` | `TryStopped` sends `tryStopped` back to `Tell` once |
| `question-stopped` | `workStopped` | `QuestionStopped` sends `questionStopped` back to `Tell` once |
| `draft-brief-stopped` | `workStopped` | `DraftBriefStopped` sends `draftBriefStopped` back to `Tell` once |
| `draft-notes-stopped` | `workStopped` | `DraftNotesStopped` sends `draftNotesStopped` back to `Tell` once |
| `draft-rejection-stopped` | `workStopped` | `DraftRejectionStopped` sends `draftRejectionStopped` back to `Tell` once |
| `draft-closing-stopped` | `workStopped` | `DraftClosingStopped` sends `draftClosingStopped` back to `Tell` once |
| `close-stopped` | `workStopped` | `CloseStopped` sends `closeStopped` back to `Tell` once |
| `interpret-revised` | `nothingWaiting` | the check sends a malformed answer back once: `Interpret`, `Buckets` |
| `ready-revised` | `answered` | the check sends a malformed answer back once: `Ready` |
| `gather-revised` | `closed` | the check sends a malformed answer back once: `Gather`, `Recommend`, `DraftClosing`, `Close` |
| `try-revised` | `closed` | the check sends a malformed answer back once: `Try`, `Question` |
| `draft-brief-revised` | `forHuman` | the check sends a malformed answer back once: `DraftBrief` |
| `draft-notes-revised` | `askedReporter` | the check sends a malformed answer back once: `DraftNotes` |
| `draft-rejection-revised` | `workStopped` | the check sends a malformed answer back once: `DraftRejection` |
| `interpret-check-failed` | `workStopped` | `Interpret` sends `checkFailed` |
| `interpret-failed` | `workStopped` | `Interpret` sends `failed` |
| `buckets-check-failed` | `workStopped` | `Buckets` sends `checkFailed` |
| `buckets-failed` | `workStopped` | `Buckets` sends `failed` |
| `pick-left-as-is` | `leftAsIs` | `Pick` sends `leftAsIs`, declined |
| `ready-check-failed` | `workStopped` | `Ready` sends `checkFailed` |
| `ready-failed` | `workStopped` | `Ready` sends `failed` |
| `find-check-failed` | `workStopped` | `Find` sends `checkFailed` |
| `find-failed` | `workStopped` | `Find` sends `failed` |
| `gather-failed` | `workStopped` | `Gather` sends `failed` |
| `recommend-failed` | `workStopped` | `Recommend` sends `failed` |
| `direct-left-as-is` | `leftAsIs` | `Direct` sends `leftAsIs`, declined |
| `try-failed` | `workStopped` | `Try` sends `failed` |
| `redirect-left-as-is` | `leftAsIs` | `Redirect` sends `leftAsIs`, declined |
| `question-changed` | `closed` | `Question` sends `changed` |
| `answer-left-as-is` | `leftAsIs` | `Answer` sends `leftAsIs`, declined |
| `confirm-left-as-is` | `leftAsIs` | `Confirm` sends `leftAsIs` |
| `confirm-left-as-is-2` | `leftAsIs` | `Confirm` sends `leftAsIs`, declined |
| `offer-brief-left-as-is` | `leftAsIs` | `OfferBrief` sends `leftAsIs`, declined |
| `draft-brief-failed` | `workStopped` | `DraftBrief` sends `failed` |
| `draft-notes-failed` | `workStopped` | `DraftNotes` sends `failed` |
| `draft-rejection-failed` | `workStopped` | `DraftRejection` sends `failed` |
| `draft-closing-failed` | `workStopped` | `DraftClosing` sends `failed` |
| `close-failed` | `workStopped` | `Close` sends `failed` |
| `direct-directed-arm-2` | `closed` | `Direct` sends `directed` by the arm 2 of its condition: `answer.reason != "none"` |
| `direct-directed-sets` | `closed` | `Direct` sets `directionNote` where `has(answer.note)` |
| `direct-directed-sets-2` | `closed` | `Direct` sets `directionNote` where not `has(answer.note)` |
| `redirect-decided-arm-2` | `closed` | `Redirect` sends `decided` by the arm 2 of its condition: `answer.reason != "none"` |
| `redirect-decided-sets` | `closed` | `Redirect` sets `directionNote` where `has(answer.note)` |
| `redirect-decided-sets-2` | `closed` | `Redirect` sets `directionNote` where not `has(answer.note)` |
| `answer-parked-sets-2` | `inTriage` | `Answer` sets `directionNote` where not `has(answer.reply)` |
| `offer-brief-agreed-sets` | `forAgent` | `OfferBrief` sets `directionNote` where `has(answer.comment)` |
| `mode-triaging-comment-kind-enhancement-rejected` | `workStopped` | `Mode` sends `triaging`, then `CommentKind` sends `enhancementRejected` |
| `mode-triaging-placed-for-human` | `forHuman` | `Mode` sends `triaging`, then `Placed` sends `forHuman` |
| `settled-settled-comment-kind-notes-wanted` | `inTriage` | `Settled` sends `settled`, then `CommentKind` sends `notesWanted` |
| `settled-to-verify-comment-kind-enhancement-rejected` | `workStopped` | `Settled` sends `toVerify`, then `CommentKind` sends `enhancementRejected` |
| `doubt-doubted-onward-carried-on` | `forAgent` | `Doubt` sends `doubted`, then `Onward` sends `carriedOn` |
| `doubt-doubted-comment-kind-enhancement-rejected` | `workStopped` | `Doubt` sends `doubted`, then `CommentKind` sends `enhancementRejected` |
| `doubt-doubted-comment-kind-notes-wanted` | `askedReporter` | `Doubt` sends `doubted`, then `CommentKind` sends `notesWanted` |
| `doubt-info-lacking-placed-roles-differ` | `workStopped` | `Doubt` sends `infoLacking`, then `Placed` sends `rolesDiffer` |
| `doubt-doubted-placed-for-human` | `forHuman` | `Doubt` sends `doubted`, then `Placed` sends `forHuman` |
| `doubt-doubted-in-triage` | `inTriage` | `Doubt` sends `doubted`, then the end `inTriage` |
| `answer-replied-brief-wanted` | `forAgent` | `Answer` sends `replied` back to `Question` twice, the second round with the same answers; there `CommentKind` sends `briefWanted` |
| `direct-directed-arm-1-notes-wanted-roles-differ` | `workStopped` | `Direct` sends `directed` by the arm 1 of its condition: `answer.state != "wontfix"`; there `CommentKind` sends `notesWanted`; there `Placed` sends `rolesDiffer` |
| `redirect-decided-arm-1-notes-wanted-roles-differ` | `workStopped` | `Redirect` sends `decided` by the arm 1 of its condition: `answer.state != "wontfix"`; there `CommentKind` sends `notesWanted`; there `Placed` sends `rolesDiffer` |
| `confirm-confirmed-sets-brief-wanted-roles-differ` | `workStopped` | `Confirm` sets `withComment` where `vars.agreedState == "needs-triage"`, `directionNote` where `has(answer.note)`; there `CommentKind` sends `briefWanted`; there `Placed` sends `rolesDiffer` |
| `confirm-confirmed-sets-2-brief-wanted-roles-differ` | `workStopped` | `Confirm` sets `withComment` where not `vars.agreedState == "needs-triage"`, `directionNote` where not `has(answer.note)`; there `CommentKind` sends `briefWanted`; there `Placed` sends `rolesDiffer` |
| `as-given` | `forAgent` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `pick-picked-asked-again` | `closed` | `Pick` sends `picked` back to `Find` once; asked again first (a needed answer left blank): `Pick` (speculative) |
| `answer-replied-brief-wanted-asked-again` | `forAgent` | `Answer` sends `replied` back to `Question` twice, the second round with the same answers; there `CommentKind` sends `briefWanted`; asked again first (a needed answer left blank): `Answer` (speculative) |

Notes:
- no writer of withComment before it is read
- path for-human dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path asked-reporter dropped: not realizable by the generated data (CommentKind sends notesWanted, not bare)
- path work-stopped dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path settle-roles-roles-settled dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path answer-replied-once dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path placed-roles-differ dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path move-stopped dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path find-revised dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path find-pr-found dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path move-failed dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path direct-directed-arm-1 dropped: not realizable by the generated data (CommentKind sends notesWanted, not wontfixOther)
- path settled-settled-arm-1 dropped: not realizable by the generated data (CommentKind sends notesWanted, not wontfixOther)
- path redirect-decided-arm-1 dropped: not realizable by the generated data (CommentKind sends notesWanted, not wontfixOther)
- path confirm-confirmed-sets dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path confirm-confirmed-sets-2 dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path mode-triaging-placed-roles-differ dropped: not realizable by the generated data (Close sends revise, not shut)
- path settled-to-verify-placed-roles-differ dropped: not realizable by the generated data (Close sends revise, not shut)
- path doubt-doubted-comment-kind-bare dropped: not realizable by the generated data (CommentKind sends briefWanted, not bare)
- path onward-carried-on-asked-reporter dropped: not realizable by the generated data (Onward sends redirected, not carriedOn)
- path onward-carried-on-in-triage dropped: not realizable by the generated data (Onward sends redirected, not carriedOn)
- path onward-carried-on-closed dropped: not realizable by the generated data (Onward sends redirected, not carriedOn)
- path settle-roles-roles-settled-brief-wanted dropped: not realizable by the generated data (Placed sends rolesDiffer, not forAgent)
- path find-pr-found-brief-wanted dropped: not realizable by the generated data (Placed sends rolesDiffer, not forAgent)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | You agreed to the recommendation "bug, ready-for-agent" for #42. Verification and grilling then finish. Does the agent apply the outcome straight away, or come back to you for a final yes? | Accept the default. Apply the agreed outcome without asking again, unless verification or grilling points to a different category or state; then bring the revised recommendation and wait. The text says 'Wait for direction' after the recommendation and asks for no second approval. | assume | Assess/Direct leads to Verify and Apply with no second approval; Question.changed and Doubt.doubted lead to Reconsider. |
| `i2` | The agent follows the reporter's steps for #42 and the bug does not appear, or a PR's tests show the diff does not do what it claims. The report was detailed enough to check. Where does the item go? | Accept the default. Report the failed check, say what was tried and what did not match, and recommend needs-info with specific questions. The maintainer decides (needs-info, wontfix or carry on) before any grilling or brief. The text requires the report ('Report what happened: confirmed (with code path), failed, or insufficient detail') but does not say where a failed check goes. | assume | Try.claimFailed sets recState to needs-info and leads to the form Redirect; Onward carries on, or applies. |
| `i3` | While gathering context, the agent finds that the behavior requested in #42 already exists. Does it close the issue as wontfix itself, or do you decide first? | The maintainer decides first. Step 2 says to give the recommendation 'including whether it's already implemented' and then 'Wait for direction.' If they agree, skip verification and grilling, comment pointing to where the behavior lives, close as wontfix, and write nothing to .out-of-scope/. If they disagree, triage continues. | fact | Direct, then Settled.settled to Apply; DraftClosing writes nothing to .out-of-scope/. |
| `i4` | Request #42 resembles one you rejected earlier, recorded in .out-of-scope/. What happens to it? | The text says to 'surface any that resembles this request', then recommend and 'Wait for direction', so the maintainer decides. From practice, not text: if the earlier rejection still stands, go to wontfix without verification or grilling; for an enhancement, record this request in the existing .out-of-scope/ entry, link it from the comment, then close. If they want to reconsider, triage continues as normal. | fact | Gather returns basis rejectedBefore; Direct, then Settled.settled; DraftRejection adds to the existing entry. |
| `i5` | Who decides that #42 needs grilling, and who answers the grilling questions? What if you cannot answer one because only the reporter knows? | Accept the default. The agent judges whether it is needed ('If the request needs fleshing out'), and the maintainer, who is directing the session, answers. From practice: grilling ends when the request is specified well enough for a brief. If an essential answer can only come from the reporter, recommend needs-info and, once the maintainer agrees, post triage notes with what is settled ('Capture everything resolved during grilling under "established so far"'). | fact | Question judges the need and the form Answer asks the maintainer; Question.changed recommends needs-info; DraftNotes takes over settled.md. |
| `i6` | #42 is in needs-info and the reporter never replies. Does anything happen after some time? | No. This is partly practice: the text sets no time limit or auto-close, and only says '`needs-info` returns to `needs-triage` once the reporter replies.' The item stays in needs-info until the reporter replies or the maintainer moves it. The run ends after the notes are posted, and a later run picks up the reply. | fact | The end askedReporter: no timer; a later run reads the reply in Gather. |
| `i7` | You say "move #42 to ready-for-agent". Must the agent wait for your yes after it says what it is about to do, and does an unusual move, such as reviving a wontfix issue, get different treatment? | State the role changes, comment and any close, then wait for a yes. For an unusual move, say why it looks unusual in the same confirmation ('flag transitions that look unusual and ask before proceeding'). If the answer is no, change nothing. Waiting in every case is my reading of 'Confirm what you're about to do ... then act', and it is cheap insurance before posting or closing. | assume | The form Confirm shows the changes and unusual, set by Mode; a no ends leftAsIs. |
| `i8` | You move #42 straight to ready-for-agent without grilling, and when asked about an agent brief you say no. Does the item still move? | Yes, the role is applied without a brief. The text says 'trust them and apply the role directly', and the brief is only offered: 'ask whether they want to write an agent brief'. If they say yes, write and post it as part of the move. | fact | The form OfferBrief: withComment false leads through CommentKind.bare to Move. |
| `i9` | You stop partway through triaging #42, for example by not responding to the recommendation or breaking off during grilling. In what state is the item left? | Leave the item in whatever state it is in (unlabeled or needs-triage, for example). Do not change labels or post a comment without the maintainer's direction; with no response the run is simply still waiting, or ends. If the maintainer explicitly breaks off, the agent may offer to apply needs-triage with a comment recording partial progress, and does so only on a yes. An unlabeled or needs-triage item still shows up in the attention list, so nothing is lost from view. | assume | Every declined form ends leftAsIs with nothing changed; Answer.parked, or directing needs-triage, applies it with a comment. |
| `cancel-anytime:Triage.ends.leftAsIs` | the source allows leftAsIs at any point, but 1 waiting steps cannot end the run there (Triage/Pick): may it happen while they wait, and what happens to the work in progress? | Yes. While waiting for the maintainer to pick from the attention list, they may decline to pick or say stop, and the run ends as leftAsIs. No item has been chosen yet, so there is no work in progress to keep or undo: post no comment, change no labels, close nothing. This is practice, not text: the text says only "Let the maintainer pick" and "The maintainer can override at any time", and does not require a pick. | fact | Declining the form Pick ends leftAsIs, with no step that touches the tracker; the former end listed is gone, and list.md stays a result of the run. |

## Outside systems and their fakes

- tracker: The project issue tracker, reached with the gh command, and the repository with its docs. Fake: a git repository in `fixtures/repo`, made by `fixtures/setup.sh`; agents reach it through the start parameter `repo`.
- reference docs: The documents on writing agent briefs and on the out-of-scope knowledge base. No fake: the agents' outputs record what would be sent.; agents reach it through the start parameter `guides`.

## Departures (what the model cannot express)

- A reply from the reporter does not itself move needs-info to needs-triage on the tracker.: The run starts only when the maintainer invokes it, and labels change only on their direction. A replied item is listed for attention, and evaluated as if in needs-triage. (source: "`needs-info` returns to `needs-triage` once the reporter replies.")
- An unlabeled item is not first labeled needs-triage while it is evaluated.: The owner wants no label changed without direction; one left undirected stays unlabeled and in the first bucket. (source: "an unlabeled issue normally goes to `needs-triage` first")
- The rounds of grilling have a technical ceiling of 50 calls of the step Question, refused answers included.: The source sets no limit, but the model can only bound the calls of a step as a whole, not its refused answers alone; 50 is far above what a session with a person reaches. (source: "grill it into shape a round of questions at a time")

## Assumptions and ambiguities

- A rejection the maintainer directs without an earlier one like it still goes through verification.: The steps verify every claim; only an existing implementation or a standing rejection skips it. (source: "Before any grilling, check that the claim holds up.")
- An item that changed on the tracker since the direction is left alone, and the maintainer is told.: The direction was given on what the item was then. (source: "The maintainer can override at any time")

## Out of scope

- What an agent does with a ready item, and the merge of a ready pull request.: That follows the end of the triage. (source: "an agent should take the next step on the diff")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Triage/Interpret` | triager | small | low | `named`, `attentionAsked`, `queryAsked`, `notTriage` |
| `Triage/Buckets` | triager | small | low | `bucketed`, `nothingWaiting` |
| `Triage/Ready` | triager | small | low | `answered` |
| `Triage/Find` | triager | small | low | `issueFound`, `prFound`, `conflicting`, `itemMissing` |
| `Triage/Gather` | triager | normal | medium | `gathered` |
| `Triage/Recommend` | triager | normal | medium | `recommended` |
| `Triage/Try` | triager | normal | medium | `confirmed`, `claimFailed`, `insufficient` |
| `Triage/Question` | triager | big | high | `specified`, `asking`, `changed` |
| `Triage/DraftBrief` | triager | normal | medium | `drafted` |
| `Triage/DraftNotes` | triager | normal | medium | `drafted` |
| `Triage/DraftRejection` | triager | normal | medium | `closingDrafted` |
| `Triage/DraftClosing` | triager | normal | medium | `closingDrafted` |
| `Triage/Move` | triager | small | low | `moved`, `heldBack` |
| `Triage/Close` | triager | small | low | `shut`, `heldBack` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 3677 lines of JSON; 1 process(es), 45 leaves (14 agent), 54 states with composites;
- library: 117 generated files, 27312 lines; 81 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Note over Triage: Intake
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, agreedState, item
  Note over Triage: again: Interpret —failed→ InterpretStopped
  Note over Triage: Look
  Triage->>Triage_agent: Find (item, labels, repo)
  Triage_agent-->>Triage: Find_rounds, category, conflict, currentState, itemSummary, kind, missingNote, openState
  Triage->>role_maintainer: SettleRoles: asks settleRoles
  role_maintainer-->>Triage: answers settleRoles
  Note over Triage: again: Find —prFound→ Mode
  Note over Triage: again: Find —failed→ FindStopped
  Note over Triage: again: SettleRoles —rolesSettled→ Mode
  Note over Triage: Attention
  Triage->>Triage_agent: Buckets (list.md, labels, repo)
  Triage_agent-->>Triage: list.md, Buckets_rounds
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: Buckets —failed→ BucketsStopped
  Triage->>Triage_agent: Ready (answer.md, labels, repo, request)
  Triage_agent-->>Triage: answer.md, Ready_rounds
  Note over Triage: Override
  Triage->>role_maintainer: Confirm: asks confirm
  role_maintainer-->>Triage: answers confirm
  Triage->>role_maintainer: OfferBrief: asks offerBrief
  role_maintainer-->>Triage: answers offerBrief
  Note over Triage: Assess
  Triage->>Triage_agent: Gather (context.md, currentState, item, itemSummary, kind, labels, repo)
  Triage_agent-->>Triage: context.md, Gather_rounds, basis
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, basis, category, currentState, itemSummary)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, recCategory, recState
  Triage->>role_maintainer: Direct: asks direct
  role_maintainer-->>Triage: answers direct
  Note over Triage: again: Gather —failed→ GatherStopped
  Note over Triage: again: Recommend —failed→ RecommendStopped
  Note over Triage: Verify
  Triage->>Triage_agent: Try (context.md, verification.md, agreedCategory, agreedState, directionNote, item, itemSummary, kind, repo)
  Triage_agent-->>Triage: verification.md, Try_rounds, recCategory, recState, revision
  Note over Triage: again: Try —failed→ TryStopped
  Triage->>Triage_agent: DraftRejection (comment.md, context.md, recommendation.md, settled.md, verification.md, directionNote, guides, item, itemSummary, kind, repo, revision)
  Triage_agent-->>Triage: comment.md, DraftRejection_rounds, outOfScopePath
  Triage->>Triage_agent: DraftClosing (comment.md, context.md, recommendation.md, settled.md, verification.md, directionNote, item, itemSummary, kind, repo, revision, wontfixReason)
  Triage_agent-->>Triage: comment.md, DraftClosing_rounds
  Triage->>Triage_agent: Move (comment.md, agreedCategory, agreedState, item, kind, labels, openState, repo, withComment)
  Triage_agent-->>Triage: Move_rounds, appliedCategory, appliedState, record, stopped
  Triage->>Triage_agent: DraftBrief (comment.md, context.md, recommendation.md, settled.md, verification.md, agreedCategory, agreedState, directionNote, guides, item, itemSummary, kind, repo, revision)
  Triage_agent-->>Triage: comment.md, DraftBrief_rounds
  Triage->>Triage_agent: DraftNotes (comment.md, context.md, recommendation.md, settled.md, verification.md, agreedState, directionNote, item, itemSummary, kind, repo, revision)
  Triage_agent-->>Triage: comment.md, DraftNotes_rounds
  Note over Triage: Grill
  Triage->>Triage_agent: Question (context.md, settled.md, verification.md, agreedCategory, agreedState, directionNote, item, itemSummary, repo, roundQuestions, roundReply, ruledFinding)
  Triage_agent-->>Triage: settled.md, Question_rounds, recCategory, recState, revision, roundQuestions
  Triage->>role_maintainer: Answer: asks answer
  role_maintainer-->>Triage: answers answer
  Note over Triage: again: Question —failed→ QuestionStopped
  Note over Triage: again: Answer —replied→ Question
  Note over Triage: Reconsider
  Triage->>role_maintainer: Redirect: asks redirect
  role_maintainer-->>Triage: answers redirect
  Triage->>Triage_agent: Close (comment.md, agreedCategory, agreedState, item, kind, labels, openState, repo)
  Triage_agent-->>Triage: Close_rounds, appliedCategory, appliedState, record, stopped
  Note over Triage: again: Look —findStopped→ Tell
  Note over Triage: again: Attention —picked→ Look
  Note over Triage: again: Attention —bucketsStopped→ Tell
  Note over Triage: again: Ready —failed→ ReadyStopped
  Note over Triage: again: Assess —settled→ CommentKind
  Note over Triage: again: Assess —gatherStopped→ Tell
  Note over Triage: again: Assess —recommendStopped→ Tell
  Note over Triage: again: ReadyStopped —readyStopped→ Tell
  Note over Triage: again: Verify —infoLacking→ CommentKind
  Note over Triage: again: Verify —doubted→ Reconsider
  Note over Triage: again: Verify —tryStopped→ Tell
  Note over Triage: again: DraftRejection —failed→ DraftRejectionStopped
  Note over Triage: again: DraftClosing —closingDrafted→ Close
  Note over Triage: again: DraftClosing —failed→ DraftClosingStopped
  Note over Triage: again: Move —heldBack→ Tell
  Note over Triage: again: Move —failed→ MoveStopped
  Note over Triage: again: DraftBrief —drafted→ Move
  Note over Triage: again: DraftBrief —failed→ DraftBriefStopped
  Note over Triage: again: DraftNotes —drafted→ Move
  Note over Triage: again: DraftNotes —failed→ DraftNotesStopped
  Note over Triage: again: Grill —specified→ CommentKind
  Note over Triage: again: Grill —changed→ Reconsider
  Note over Triage: again: Grill —parked→ CommentKind
  Note over Triage: again: Grill —questionStopped→ Tell
  Note over Triage: again: Reconsider —carriedOn→ Grill
  Note over Triage: again: Reconsider —redirected→ CommentKind
  Note over Triage: again: Close —shut→ Placed
  Note over Triage: again: Close —heldBack→ Tell
  Note over Triage: again: Close —failed→ CloseStopped
  Note over Triage: again: DraftRejectionStopped —draftRejectionStopped→ Tell
  Note over Triage: again: DraftClosingStopped —draftClosingStopped→ Tell
  Note over Triage: again: Placed —rolesDiffer→ Tell
  Note over Triage: again: MoveStopped —moveStopped→ Tell
  Note over Triage: again: DraftBriefStopped —draftBriefStopped→ Tell
  Note over Triage: again: DraftNotesStopped —draftNotesStopped→ Tell
  Note over Triage: again: CloseStopped —closeStopped→ Tell
```

