# RESULT

The agent skill `triage` as one process, `Triage`: 29 leaf states in the root and four composites (`Listing`, `Evaluation` with `Grilling` inside it, `Outcome`), 13 of them agent states, every leaf an events table, no trigger or handler code. `MAPPING.md` maps the source to the chart; `processes/Triage/` is the library.

## How a run goes

1. `Setup` checks the label mapping; `Interpret` reads the maintainer's request.
2. `Listing`: a request for a list shows it (`ShowAttention`, `ShowRole`) and lets the maintainer pick (`Pick`).
3. A named or picked item is read first (`Look`); conflicting state roles go to the maintainer before anything else (`ResolveConflict`).
4. `Evaluation`: a triage gathers, recommends and waits for direction (`Direct`), verifies the claim, reports what it found, and grills when asked. The verification, whatever its verdict, and the grilling both come back to `Direct`, which shows their result before anything goes on.
5. A quick override skips all of that.
6. Both ways meet at `Transition`, which flags an unusual move, then at `Outcome`, which drafts the comment, confirms an override, and changes the tracker. `Settle` ends the run on the state the item is left in.

Ends: `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`, `shown`, `unconfigured`, `cancelled`, and the engine's `checkFailed`, `failed`.

## Checks

| what | result |
| --- | --- |
| `validate --strict` | clean: no error, no warning |
| `check.sh --mapping` | `MAPPING.md: ok` |
| `check.sh --static` | `static: ok`, 34/34 states (the root and the composites counted) and 11 ends reached, 4 warnings, explained below |
| trial paths, `.scratch/paths/`, scripted stand-ins | 28 of 28 pass, none ambiguous; together they reach all 11 ends and take every form answer, decline and decision branch |
| `real-grill-to-brief`, scripted dry run | takes the whole route to `readyForAgent`; fails only on the checks of the tracker's log and of the project's glossary, which only a real agent changes. The log checks were tried against calls made by hand |
| generated paths (`--static --paths`, run as three independent parts in copies) | 25 generated, 25 pass (the parts repeat some branches); 48 not generated, see below |
| the real agent | not run: the shell runs `real-grill-to-brief` after the review |

Validate runs by hand: 4 (2 on each turn). Check runs: see `LOG.md`.

### The 4 static warnings

`READ BEFORE WRITE` (`Direct` recommendation.md and `grill`, `Verify` and `Grill` findings.md). The route it gives takes `Route:quickOverride` and then `ConfirmUnusual:reconsider`. No run can: `quickOverride` needs `mode` `override`, `reconsider` needs `mode` `triage`, and nothing changes `mode` between them. The analysis does not relate the two rules.

### Paths the generator did not make

Not generated: the ends `readyForAgent`, `readyForHuman`, `needsInfo`, `needsTriage`, `alreadyImplemented`, `rejected`, and 42 loops and branches. All but one give the same reason, `Triage/Route: the simulated data takes triage, not quickOverride`. This is the generator, not the library: it tries the shortest route on the chart's keys, "look at #N" followed by the override branch, which no run can take, and does not find its way to the longer real one. The chart was not changed for it. The other, `Pick:reask`, cannot happen: `Pick` accepts every answer its form allows.

The trial paths cover each of these ends and each loop through the maintainer that can happen (the clarification, the four ways back to `Direct`, a refused unusual move, both ways out of a grilling round, a second grilling, the comment sent back to each of the four writers, the re-asked forms). `ConfirmChange:commentSentBack` followed by `Kind:noComment` cannot happen: once the maintainer has asked for a change, `Kind` always chooses a writer.

`--static --smoke` generates nothing either: it reads start parameters from `paths/` only, not from `fixtures/smoke-params.json`.

## Review, round 1

| finding | what was done |
| --- | --- |
| C6: outputs the rules check were required, so a forgotten write failed the visit | fixed: every output a rule checks is optional and guarded in the rule; only the claim `event` stays required. A comment that comes back unchanged is refused too. Shown by `rejected-enhancement` (findings.md forgotten), `pr-for-human` (verification.md forgotten) and `unchanged-comment` |
| C4: a flat root over phases that share cells | fixed: composites `Listing` and `Evaluation`, each with its cells and outputs |
| C3: a confirmed verification was never reported | fixed: `confirmed` goes to `Direct` like the other verdicts, showing the verdict, the code path and verification.md. Shown by `confirmed-reported` and `grill-to-brief` |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker (GitHub through `gh`) | `repo` | `fixtures/bin/gh`, state and log in `fixtures/.server/`: nine issues and pull requests, one per case |
| the project's checkout, with its glossary, ADRs, `.out-of-scope/` | `project` | `fixtures/repos/shop`, made a git repository by `fixtures/setup.sh`, with the two pull requests' branches |
| the issue-tracker config | `trackerConfig` | in the shop, `docs/agents/issue-tracker.md` |
| the label mapping | `labels` | `fixtures/smoke-params.json` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/`: **written here** from what the source says of them; give the real files to a real run |

## Decisions and ambiguities

| point | decision |
| --- | --- |
| what "unusual" means | a move the source's transitions do not name: usual are no change, unlabeled to `needs-triage`, `needs-triage` to any other, `needs-info` to `needs-triage` |
| an unlabeled item triaged straight to a final state | usual: the triage run is itself the `needs-triage` evaluation; the same for `needs-info` once the reporter replied. The same move as an override is flagged |
| who decides after the verification and after the grilling | the maintainer, in `Direct`: the source says "Report what happened" for every verdict, so a confirmed claim is shown too, with its code path, before the grilling or the outcome. Preset to `needs-info` when detail is missing |
| what is verified | bugs and every PR, as the source describes a check for these two only; an enhancement issue has none. An already implemented item goes to step 5 at once |
| whether grilling is needed | recommended by the agent, decided by the maintainer in `Direct` |
| ending the grilling | the agent, when it is clear; the maintainer, any time (`enough`, or a decline), the last visit writing down what is settled |
| an override without an answer on the brief | no brief |
| an override to `wontfix` without a reason | asked (`AskWhy`), as "the comment depends on why" |
| an override's comment for `ready-for-human`, `needs-info`, `wontfix` | written as step 5 says and shown before it is posted; only `ready-for-agent` has the brief as a choice |
| "partial progress" for `needs-triage` | a verification or a grilling took place; else no comment |
| a declined form the source gives no route | the added end `cancelled`; nothing was changed on the tracker |
| the item left in `needs-info` | an end, not a wait: the reporter's reply starts a new run |
| a rejected PR | closed like an issue, with an entry in `.out-of-scope/` when it is an enhancement |
| retries of an agent's output | three in all, two for `Apply`; the source gives no number. An output that is missing or fails its rule is asked for again; only a call without its `event`, or one that breaks down, ends on `failed` |
| a comment sent back that comes out unchanged | refused by the writer's rule and written again |
| `Apply` failing for good | `checkFailed` or `failed`; the tracker may then hold part of the change, which `itemLabels`, `commentUrl`, `itemState` and `savedEntry` name |

Names not in the source: the role "human implementer", the states marked `(engine)` in `MAPPING.md`.

## Narrowings and departures

- **One tracker**: GitHub through `gh`. The source names no tracker; another one needs another config and CLI, not another chart.
- **One item per run**: after an item is done, the next one is a new run.
- **Not judged by a rule**: whether the reporter's questions are "specific and actionable", whether a rejection is polite, whether an entry follows the linked guide. The prompts ask for it.
- **`GLOSSARY.md` and ADRs are changed in the project itself**, by `Grill`, as the source says "inline"; a run cancelled later leaves those edits there.
- **Events tables only**: nothing the source asks needed code.

## Not run

- `failed` from states other than `Look`, and `checkFailed` from states other than `Gather`: same routes, proved statically.
- `ShowAttention`'s reading of the tracker by a real agent (external PRs only, the reporter's activity): the stand-in returns a list written by hand.
- A PR that needs an agent's next step (`ready-for-agent` on a PR): same states as `pr-for-human`, another `target`.

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor role_maintainer as maintainer
  Triage->>Triage_agent: Interpret (clarification, request)
  Triage_agent-->>Triage: Interpret_rounds, because, item, mode, number, problem, role, target, unclearPart, whyClosed
  Note over Triage: Listing
  Triage->>Triage_agent: ShowRole (target)
  Triage_agent-->>Triage: ShowRole_rounds, buckets, prsInScope
  Triage->>Triage_agent: ShowAttention
  Triage_agent-->>Triage: ShowAttention_rounds, buckets, prsInScope
  Triage->>role_maintainer: Pick: asks pick
  role_maintainer-->>Triage: answers pick
  Note over Triage: again: ShowAttention —attentionListed→ Pick
  Triage->>Triage_agent: Look (item)
  Triage_agent-->>Triage: Look_rounds, author, category, categoryRole, currentRole, foundRoles, itemKind, itemTitle, kind, missingPart, problem, replied, reporter, reporterReplied, stateRoles, title
  Triage->>role_maintainer: Clarify: asks clarify
  role_maintainer-->>Triage: answers clarify
  Triage->>role_maintainer: ResolveConflict: asks conflict
  role_maintainer-->>Triage: answers conflict
  Note over Triage: Evaluation
  Triage->>role_maintainer: Direct: asks direction
  role_maintainer-->>Triage: answers direction
  Triage->>Triage_agent: Gather (findings.md, category, item, itemKind, title)
  Triage_agent-->>Triage: findings.md, Gather_rounds, existing, implementedAt, priorRejections, rejections, searched
  Triage->>Triage_agent: Recommend (findings.md, recommendation.md, category, currentRole, implementedAt, item, itemKind, priorRejections, title)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, grill, recCategory, recGrill, recState, recWhy, target, whyClosed
  Triage->>Triage_agent: Verify (findings.md, verification.md, category, item, itemKind, title)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, commands, confirmedAt, target, verdict, whyClosed
  Note over Triage: Grilling
  Triage->>Triage_agent: Grill (decisions.md, findings.md, answers, category, enough, grillRounds, item, itemKind, questions, title)
  Triage_agent-->>Triage: decisions.md, Grill_rounds, enough, grill, grillRounds, nextQuestions, projectFiles, questions
  Triage->>role_maintainer: Answer: asks grilling
  role_maintainer-->>Triage: answers grilling
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —grillingStopped→ Grill
  Note over Triage: again: Recommend —recommended→ Direct
  Note over Triage: again: Verify —confirmed→ Direct
  Note over Triage: again: Verify —notConfirmed→ Direct
  Note over Triage: again: Verify —insufficientDetail→ Direct
  Note over Triage: again: Grilling —settled→ Direct
  Note over Triage: Outcome
  Triage->>role_maintainer: AskWhy: asks why
  role_maintainer-->>Triage: answers why
  Triage->>role_maintainer: AskBrief: asks brief
  role_maintainer-->>Triage: answers brief
  Triage->>Triage_agent: WriteBrief (comment.md, category, feedback, item, itemKind, refusedComment, target, title)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds, briefTitle, withComment
  Triage->>Triage_agent: WriteNotes (comment.md, category, feedback, item, itemKind, refusedComment, reporter, target, title)
  Triage_agent-->>Triage: comment.md, WriteNotes_rounds, openPoints, withComment
  Triage->>Triage_agent: WriteClosing (comment.md, category, feedback, implementedAt, item, itemKind, refusedComment, target, title, whyClosed)
  Triage_agent-->>Triage: comment.md, WriteClosing_rounds, pointsTo, withComment
  Triage->>Triage_agent: WriteRejection (comment.md, out-of-scope.md, category, feedback, item, itemKind, refusedComment, target, title)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteRejection_rounds, entryPath, kbPath, withComment
  Triage->>role_maintainer: ConfirmChange: asks change
  role_maintainer-->>Triage: answers change
  Triage->>Triage_agent: Apply (category, item, itemKind, kbPath, target, title, whyClosed, withComment)
  Triage_agent-->>Triage: Apply_rounds, commentUrl, itemLabels, itemState, savedEntry
  Note over Triage: again: AskWhy —reasonGiven→ Kind
  Note over Triage: again: AskBrief —briefChosen→ Kind
  Note over Triage: again: WriteBrief —briefDrafted→ Confirmation
  Note over Triage: again: WriteNotes —notesDrafted→ Confirmation
  Note over Triage: again: WriteClosing —closingDrafted→ Confirmation
  Note over Triage: again: WriteRejection —rejectionDrafted→ Confirmation
  Note over Triage: again: ConfirmChange —changeApproved→ Apply
  Note over Triage: again: ConfirmChange —commentSentBack→ Kind
  Triage->>role_maintainer: ConfirmUnusual: asks unusual
  role_maintainer-->>Triage: answers unusual
  Note over Triage: again: Interpret —roleListing→ Listing
  Note over Triage: again: Interpret —overrideAsked→ Look
  Note over Triage: again: Listing —picked→ Look
  Note over Triage: again: Look —notFound→ Clarify
  Note over Triage: again: Clarify —clarified→ Interpret
  Note over Triage: again: ResolveConflict —conflictResolved→ Route
  Note over Triage: again: Evaluation —apply→ Transition
  Note over Triage: again: ConfirmUnusual —unusualConfirmed→ Outcome
  Note over Triage: again: ConfirmUnusual —reconsider→ Evaluation
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 4 warning(s) (1 processes, 34/34 states reached, 11 ends witnessed; 29 table leaves, 32705 cases; 136 reads checked)
  time: validate 51 ms, reach 5 ms, triggers 1957 ms, dataflow 68 ms; total 2112 ms (engine load 31 ms)
  warnings: 4 DATA READ BEFORE WRITE
warn  DATA  READ BEFORE WRITE Triage/Direct file:/recommendation.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Interpret:itemNamed Look:itemRead Route:quickOverride Transition:unusual ConfirmUnusual:reconsider)
warn  DATA  READ BEFORE WRITE Triage/Direct grill: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Interpret:itemNamed Look:itemRead Route:quickOverride Transition:unusual ConfirmUnusual:reconsider)
warn  DATA  READ BEFORE WRITE Triage/Verify file:/findings.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Interpret:itemNamed Look:itemRead Route:quickOverride Transition:unusual ConfirmUnusual:reconsider Direct:directed NextStep:verify)
warn  DATA  READ BEFORE WRITE Triage/Grill file:/findings.md: only conditional writes (a required: false output, another event's rule) come before it, and the read is unguarded (route: Setup:configured Interpret:itemNamed Look:itemRead Route:quickOverride Transition:unusual ConfirmUnusual:reconsider Direct:directed NextStep:grill)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-grill-to-brief

## the design session's trial paths (.scratch/paths)
kept 28 of 28
PASS       already-implemented (alreadyImplemented)
PASS       change-declined (cancelled)
PASS       clarified-listing (shown)
PASS       confirmed-reported (readyForAgent)
PASS       conflict-declined (cancelled)
PASS       direction-declined (cancelled)
PASS       gather-bound (checkFailed)
PASS       grill-to-brief (readyForAgent)
PASS       grilled-twice (readyForAgent)
PASS       grilling-declined (needsTriage)
PASS       no-mapping (unconfigured)
PASS       no-such-item (cancelled)
PASS       not-confirmed (rejected)
PASS       override-closing-changed (alreadyImplemented)
PASS       override-comment-changed (readyForHuman)
PASS       override-no-brief (readyForAgent)
PASS       override-notes-changed (needsInfo)
PASS       override-rejection-changed (rejected)
PASS       override-to-triage (needsTriage)
PASS       override-why (alreadyImplemented)
PASS       pr-for-human (readyForHuman)
PASS       rejected-enhancement (rejected)
PASS       thin-report-notes (needsInfo)
PASS       tracker-missing (failed)
PASS       two-listings (shown)
PASS       unchanged-comment (alreadyImplemented)
PASS       unusual-refused (cancelled)
PASS       why-declined (cancelled)

## generated paths (check.sh --static --paths)
time: validate 49 ms, reach 5 ms, triggers 2089 ms, dataflow 64 ms, paths 564641 ms; total 566875 ms (engine load 27 ms)
  warnings: 4 DATA READ BEFORE WRITE
paths: 18 generated for Triage (18 pass, 0 fail), 48 not generated; ends 3/9, decision branches 31/55; rows written to 1 stand-in file(s)
  PASS paths/gen-unconfigured.json  end unconfigured (unconfigured, 1 steps, 0 answers)
  PASS paths/gen-cancelled-1.json  end cancelled (cancelled, 3 steps, 1 answers)
  PASS paths/gen-shown-1.json  end shown (shown, 9 steps, 3 answers)
  PASS paths/gen-cancelled-2.json  loop AskWhy:reasonGiven Kind:askWhy (cancelled, 8 steps, 1 answers)
  PASS paths/gen-shown-2.json  loop ShowRole:roleListed Pick:picked Look:notFound Clarify:clarified Interpret:roleListing (shown, 9 steps, 3 answers)
  PASS paths/gen-shown-3.json  loop Clarify:clarified Interpret:unclear (shown, 6 steps, 2 answers)
  PASS paths/gen-shown-4.json  loop Look:notFound Clarify:clarified Interpret:itemNamed (shown, 7 steps, 2 answers)
  PASS paths/gen-shown-5.json  loop Interpret:overrideAsked Look:notFound Clarify:clarified (shown, 7 steps, 2 answers)
  PASS paths/gen-shown-6.json  loop Clarify:reask (shown, 7 steps, 3 answers)
  PASS paths/gen-cancelled-3.json  branch Look:conflicting (cancelled, 4 steps, 1 answers)
  PASS paths/gen-cancelled-4.json  branch Route:triage (cancelled, 7 steps, 1 answers)
  PASS paths/gen-cancelled-5.json  branch ConfirmUnusual:unusualConfirmed (cancelled, 8 steps, 2 answers)
  PASS paths/gen-cancelled-6.json  branch ConfirmUnusual:cancelled (cancelled, 6 steps, 1 answers)
  PASS paths/gen-cancelled-7.json  branch Kind:noComment (cancelled, 8 steps, 1 answers)
  PASS paths/gen-cancelled-8.json  branch Kind:brief (cancelled, 9 steps, 1 answers)
  PASS paths/gen-cancelled-9.json  branch Kind:notes (cancelled, 9 steps, 1 answers)
  PASS paths/gen-cancelled-10.json  branch Kind:closing (cancelled, 9 steps, 1 answers)
  PASS paths/gen-cancelled-11.json  branch Kind:rejection (cancelled, 9 steps, 1 answers)
  not generated end readyForAgent (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated end readyForHuman (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated end needsInfo (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated end needsTriage (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated end alreadyImplemented (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated end rejected (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop WriteRejection:rejectionDrafted Confirmation:confirm ConfirmChange:commentSentBack Kind:rejection (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop WriteClosing:closingDrafted Confirmation:confirm ConfirmChange:commentSentBack Kind:closing (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop WriteNotes:notesDrafted Confirmation:confirm ConfirmChange:commentSentBack Kind:notes (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop WriteBrief:briefDrafted Confirmation:confirm ConfirmChange:commentSentBack Kind:brief (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop ConfirmChange:commentSentBack Kind:noComment Confirmation:confirm (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop AskBrief:briefChosen Kind:askBrief (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Answer:answered Grill:asked (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Answer:grillingStopped Grill:asked (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Grill:settled Direct:directed NextStep:grill (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Verify:confirmed Direct:directed NextStep:verify (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Verify:notConfirmed Direct:directed NextStep:verify (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Verify:insufficientDetail Direct:directed NextStep:verify (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop NextStep:apply Transition:unusual ConfirmUnusual:reconsider Direct:directed (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Pick:reask (Triage/Pick: no answer its form schema allows takes reask)
  not generated loop ConfirmUnusual:reask (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Direct:reask (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop ConfirmChange:reask (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated loop Answer:reask (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch ResolveConflict:conflictResolved (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Direct:directed (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch NextStep:apply (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch NextStep:verify (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch NextStep:grill (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Verify:confirmed (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Verify:notConfirmed (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Verify:insufficientDetail (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Grill:asked (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Grill:settled (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Answer:grillingStopped (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Answer:answered (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch ConfirmUnusual:reconsider (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch Kind:askBrief (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))
  not generated branch AskWhy:reasonGiven (Triage/Route: the simulated data takes triage, not quickOverride (the route's earlier inputs decide it))

## full check (check.sh <work>, every path, scripted)
46 PASS
AMBIGUOUS  why-declined: its checks also pass on gen-cancelled-2, gen-cancelled-5 (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)
```

### Review

Verdict: pass.

### Contested

none

### Trial (one path with the real agent)

```
Trial: real-grill-to-brief with the real agent (check.sh <copy> claude real-grill-to-brief)
PASS       real-grill-to-brief (readyForAgent)

│ Tool calls: 2 · inputTokens 4, outputTokens 21, cacheReadTokens 9370, cacheWriteTokens 10788
└─
── run fa249ab2-51e0-49ed-8924-3fb4488991dc ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/Apply/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Bash
│ > tool Bash
│ > tool submit_outputs
│ 
│ Tool calls: 3 · inputTokens 6, outputTokens 54, cacheReadTokens 20158, cacheWriteTokens 12081
└─
── run fa249ab2-51e0-49ed-8924-3fb4488991dc ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/Apply/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Bash
│ > tool Bash
│ > tool submit_outputs
│ > tool StructuredOutput
│ 
│ Tool calls: 4 · inputTokens 8, outputTokens 79, cacheReadTokens 32239, cacheWriteTokens 12278
└─
── run fa249ab2-51e0-49ed-8924-3fb4488991dc ──
Run control: running, held: 0  [pause | continue | step]

── run fa249ab2-51e0-49ed-8924-3fb4488991dc ──
Run control: not live  [pause | continue | step]

run fa249ab2-51e0-49ed-8924-3fb4488991dc: ended (readyForAgent)
route: Triage > Setup -configured-> Interpret -itemNamed-> Look -itemRead-> Route -triage-> Evaluation > Gather -gathered-> Recommend -recommended-> Direct -directed-> NextStep -verify-> Verify -confirmed-> Direct -directed-> NextStep -grill-> Grilling > Grill -asked-> Answer -grillingStopped-> Grill -settled-> Direct -directed-> NextStep -apply-> Transition -usual-> Outcome > Kind -brief-> WriteBrief -briefDrafted-> Confirmation -act-> Apply -applied-> Settle -readyForAgent-> (end)
visits: {"Triage":1,"Setup":1,"Interpret":1,"Look":1,"Route":1,"Evaluation":1,"Gather":1,"Recommend":1,"Direct":3,"NextStep":3,"Verify":1,"Grilling":1,"Grill":2,"Answer":1,"Transition":1,"Outcome":1,"Kind":1,"WriteBrief":1,"Confirmation":1,"Apply":1,"Settle":1} children: {}
vars: {"request":"Let's look at #42","repo":"acme/shop","project":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s3-triage-skill/b/trial-1798317465866/.home/real-grill-to-brief/world/repos/shop","trackerConfig":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s3-triage-skill/b/trial-1798317465866/.home/real-grill-to-brief/world/repos/shop/docs/agents/issue-tracker.md","labels":{"bug":"bug","enhancement":"feature","needs-triage":"triage","needs-info":"waiting-on-reporter","ready-for-agent":"agent-ready","ready-for-human":"human-ready","wontfix":"wontfix"},"agentBriefGuide":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s3-triage-skill/b/trial-1798317465866/.home/real-grill-to-brief/world/docs/AGENT-BRIEF.md","outOfScopeGuide":"/tmp/claude-0/s/447329204693/scratchpad/runs/B3/s3-triage-skill/b/trial-1798317465866/.home/real-grill-to-brief/world/docs/OUT-OF-SCOPE.md","event":"applied","number":42,"mode":"triage","item":42,"target":"ready-for-agent","whyClosed":"","kind":"issue","itemTitle":"Bulk discount missing for exactly ten pieces","author":"lena-r","stateRoles":[],"categoryRole":"bug","replied":false,"itemKind":"issue","title":"Bulk discount missing for exactly ten pieces","reporter":"lena-r","category":"bug","reporterReplied":false,"currentRole":"none","searched":["src/cart.js (lineTotal, cartTotal)","test/cart.test.js","git history of all branches (main, tidy-orders, vat-rounding) for src/cart.js","git grep over all revisions: bulk, discount, BULK_, >= 10, quantity","diffs of open PRs #48 and #49","titles of issues and PRs on acme/shop (all states)"],"existing":"","rejections":[],"implementedAt":"","priorRejections":[],"recCategory":"bug","recState":"ready-for-agent","recGrill":false,"grill":false,"commands":["git clone -q <project> scratch/shop","node -e \"import('./src/cart.js').then(m => console.log(m.cartTotal([{ sku: 'mug', price: 100, quantity: 10 }])))\"","node -e \"import('./src/cart.js').then(m => console.log(m.cartTotal([{ sku: 'mug', price: 100, quantity: 11 }])))\"","node -e \"import('./src/cart.js').then(m => console.log(m.cartTotal([{ sku: 'mug', price: 100, quantity: 9 }])))\"","npm test"],"codePath":"src/cart.js, lineTotal","verdict":"confirmed","confirmedAt":"src/cart.js, lineTotal","nextQuestions":[],"projectFiles":["GLOSSARY.md"],"questions":["The glossary has no word for this discount. Shall we call it \"Bulk discount\" and define it as \"10% off a cart line of ten or more pieces\"? My suggestion: yes. The README already uses that name, and \"ten or more\" can't be misread the way \"from ten\" or \"more than ten\" can.","If the same product ends up on two cart lines (say 4 mugs and 6 mugs), should they count together towards the ten pieces? Today the code looks at each line separately. My suggestion: no, keep it per line. The glossary defines a cart line as one product with its quantity, so merging duplicate lines would be a separate request.","Should this issue cover only carts priced from now on, or also customers who already paid full price for exactly ten pieces? My suggestion: only from now on. The issue would then be the comparison in `lineTotal` plus a test at exactly ten pieces, and any refunds for past orders would be handled separately."],"answers":"Count the quantity per cart line; ten pieces of one product get 10% off that line. Update the glossary with the term bulk discount.","enough":false,"grillRounds":0,"briefTitle":"Apply the 10% bulk discount to a cart line of exactly ten pieces, not only from eleven.","withComment":true,"itemLabels":["bug","agent-ready"],"commentUrl":"https://github.com/acme/shop/issues/42#issuecomment-421","itemState":"open","savedEntry":""}
form direction#1: Your direction for issue #42, "Bulk discount missing for exactly ten pieces". ## Recommendation **Category: `bug`. State: `ready-for-agent`.** No grilling neede
form direction#2: Your direction for issue #42, "Bulk discount missing for exactly ten pieces". ## Recommendation **Category: `bug`. State: `ready-for-agent`.** No grilling neede
form grilling#1: Questions on issue #42, "Bulk discount missing for exactly ten pieces": - The glossary has no word for this discount. Shall we call it "Bulk discount" and defin
form direction#3: Your direction for issue #42, "Bulk discount missing for exactly ten pieces". ## Recommendation **Category: `bug`. State: `ready-for-agent`.** No grilling neede
```

Verified: yes
