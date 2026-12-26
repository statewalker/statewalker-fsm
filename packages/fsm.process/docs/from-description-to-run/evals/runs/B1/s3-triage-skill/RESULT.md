# RESULT

`processes/Triage/` holds one process, 20 leaf states, every one an events table. It has no trigger or handler code. Its nine agent states have a prompt and stand-in rows.

- `validate --strict`: clean. `check.sh --routes --cases`: `routes: ok`, `cases: ok`. `check.sh --mapping`: ok.
- The real agent has **not** run (see Next step). What is proved is the routes, the rules, and scripted runs with stand-ins.
- No path is written by hand (`paths/smoke.json` is the shell's), so the `NEEDED` lines of `--paths-needed` are expected. To check the runs all the same, 21 throwaway paths (the shell's generated smoke path among them) ran in a scratch copy of this folder: all 21 PASS. Their summary is `logs/trial-summary.txt`; its `AMBIGUOUS` lines are about those throwaway files only.

## How it runs

- `Setup` ends on `unconfigured` when the label mapping is missing. `Interpret` reads the request.
- **A listing**: `Discover` surveys the tracker and composes `listing.md`. For "what needs my attention" the maintainer then picks an item.
- **One item**: `ReadItem`, `Conflict` when state roles conflict, `OpenTriage` when it enters `needs-triage`, then `Evaluate`: `Gather`, `Direct` (the maintainer), `Verify`, `Direct` again, and `Grill` with `Answer` for as long as needed.
- **A quick override**: `ReadItem`, then `OfferBrief` (ready-for-agent only) or `Draft`, then always `Confirm`.
- `Draft` writes the comment, `Gate` and `Confirm` hold back an unusual move, `Apply` changes the tracker, `Outcome` ends on the state the item was left in.

## Decisions on what the source leaves open

No question was put to the owner: none of these changes who decides, and each keeps the maintainer in charge.

| point | decision |
| --- | --- |
| who decides after verification | the maintainer again: `Direct` reopens with the report, filled in with the updated recommendation. Every item heading for `needs-info` or a ready state is therefore directed twice |
| who judges that grilling is needed | the agent recommends it, the maintainer decides in `Direct` |
| is a rejection verified first | no: an already-implemented item goes "to step 5" in the source, and a rejection is the maintainer's word. `needs-triage` is not verified either |
| which transitions are unusual | every one the source's "State transitions" does not name; keeping the same state is usual (`constants.usual`) |
| the unlabeled item that "goes to `needs-triage` first" | the label is set when evaluation starts, before the recommendation, without asking. The same when a `needs-info` reporter replied |
| a quick override | one confirmation shows the roles, the comment and the closing, and flags an unusual move. Its comment is drafted from the item, not from a full evaluation |
| "move #42 to wontfix" without a why | read as rejected; as already implemented only when the maintainer says so. `Confirm` shows the comment first |
| category on a quick override | the item's category label, else the one its text fits; `Confirm` shows it |
| `needs-info` | the run ends (`needsInfo`); the reply brings the item back through the third bucket of a later run |
| not posting the comment for approval in a full triage | the source asks to confirm only for quick overrides and unusual moves, so a usual move is posted at once |
| the maintainer picks nothing from the listing | `answered`: they have the listing they asked for |
| what the maintainer adds to a direction | kept for the whole run: `Direct` reopens with it filled in, to extend or change, a refused move included |
| an item that already is as directed | the same end as a move, `status` saying that nothing needed changing |
| where the maintainer stops | one `cancelled` end, `status` naming the place. Labels set by `OpenTriage` and glossary changes made while grilling stay |

**Assumed**: the ends `unmatched`, `cancelled` and `answered`; the role name `triager`. The two sentences that decide one case differently are in `MAPPING.md`, "One case, two sentences".

**Narrowed**: one item per run; a request naming several ends on `unmatched`.

**Limits to know**:

- `Apply` failing its check twice ends on `checkFailed`, and the tracker may already hold part of the outcome: `changes` lists what the agent reported.
- The shell's data-flow advice lists seven reads as unwritten on some routes. No run takes those routes: `Confirm` sends `rethink` only for an item that went through `Gather`, and `Direct` sends `grill` only once `Verify` has run.
- The source says nothing about reopening a closed item, or about committing the files written to the checkout. The process does neither.

## Departures from the source or from the tables

- `Verify` works in a copy of the checkout, so that a PR's diff never lands in the maintainer's working tree.
- No rule checks that questions to the reporter are "specific and actionable", or that `Survey` found every item. The prompts ask for both.
- The brief's structure is checked only where the source itself fixes it (disclaimer, triage-notes template, the why of `ready-for-human`, links). `AGENT-BRIEF.md` and `OUT-OF-SCOPE.md` were not given, so their contents bind the agent through the prompt, not the check.
- When their check sends them back, `OpenTriage` and `Apply` may finish a label change, a closing or the knowledge-base file still missing, where the skill allows only the record to be corrected. Those can be repeated safely; the comment cannot, so it is never posted twice.
- The first stand-in record of a ready-for-agent move without a comment is wrong on purpose: it takes the re-read loop of `Apply` once on the smoke route.

## Outside resources and their fakes

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker | `repo` | `fixtures/bin/gh` (eight items: a bug, a request with a reply, one whose reporter is silent, conflicting roles, conflicting roles with a reply, an external PR, a collaborator's PR, one ready for agents) |
| issue-tracker config | `trackerConfig` | `fixtures/docs/issue-tracker.md` |
| label mapping | `labels` | in `fixtures/smoke-params.json`, with strings that differ from the role names |
| checkout, with glossary, ADR and `.out-of-scope/` | `codebase` | `fixtures/notes/`, a git repository made by `fixtures/setup.sh` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `agentBriefGuide`, `outOfScopeGuide` | `fixtures/docs/`, short texts of our own |

The fake CLI was tried by hand (list, view, diff, comment, edit, close, an unknown item, a missing `-R`). So were the two claims agents verify: the search for "cafe" finds nothing, and the PR counts one word in an empty note.

## Next step: the real agent (step 5b)

Two paths would cover every agent state but `Survey`:

- `real-grill`: "Let's look at #45", grilled, two rounds or more, to `readyForHuman`. It covers `Interpret`, `ReadItem`, `Gather`, `Verify`, `Grill`, `Draft`, `Apply`. The word count of an empty note is a real flaw for `Verify` to find.
- `real-bug`: "Let's look at #42" to `readyForAgent`. It adds `OpenTriage`.

`Survey` needs a third, `real-attention`: "Show me anything that needs my attention", then #43 to `rejected`. It also covers the write to `.out-of-scope/`.

## Counts

All turns: validate runs by hand 11, runs of the layers 9, runs of the scratch paths 6 (one stopped at the layers), runs of the real agent 0.

## Review, round 1

| finding | answer |
| --- | --- |
| `Apply` refuses an honest record when nothing had to change, and ends on `checkFailed` | fixed: the rule no longer asks for a change; the labels, comment, closing and file read back are the proof. `Outcome` says that nothing needed changing. A case and a scratch path check it |
| a blank "Anything to add" erases what the maintainer said before | fixed: `Direct` reopens with the earlier words filled in, and an answer without the field keeps them. They are filled in rather than only appended to, so the maintainer can also correct them. Two scratch paths check it |

## Review, round 2

| finding | answer |
| --- | --- |
| `OpenTriage` cannot open an item whose conflict was settled as `needs-info` with a reply: its prompt leaves the other label, its check refuses it | fixed: the prompt removes every other state role's label, and a send-back may finish the removal. `Apply` had the same trap in its send-back and got the same change. The fake tracker, the stand-ins, three cases and a scratch path hold the case |

## Sequence

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (request)
  Triage_agent-->>Triage: Interpret_rounds, asked, mode, namedItem, namedTarget, number, status, target
  Note over Triage: Discover
  Triage->>Triage_agent: Survey (asked, mode)
  Triage_agent-->>Triage: Survey_rounds, items, prsInScope
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: ReadItem (item.md, number)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, category, current, fittingCategory, kind, priorNotes, reporter, reporterReplied, stateRoles, status, title
  Triage->>Person: Conflict: asks conflict
  Person-->>Triage: answers conflict
  Triage->>Person: OfferBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Triage_agent: Draft (comment.md, item.md, out-of-scope.md, agentBriefGuide, category, guidance, kind, number, outOfScopeGuide, reporter, request, target)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, Draft_rounds, hasComment, kbFile, livesAt, whyHuman
  Triage->>Triage_agent: OpenTriage (kind, number)
  Triage_agent-->>Triage: OpenTriage_rounds, current, openedLabels
  Note over Triage: Evaluate
  Triage->>Triage_agent: Gather (assessment.md, item.md, priorNotes)
  Triage_agent-->>Triage: assessment.md, Gather_rounds, guidance, implementedAt, recommendedCategory, recommendedGrill, recommendedState, searched, verdict
  Triage->>Person: Direct: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: Verify (assessment.md, item.md, verification.md, category, grill, guidance, kind, target)
  Triage_agent-->>Triage: verification.md, Verify_rounds, checks, codePath, recommendedCategory, recommendedGrill, recommendedState, verdict
  Triage->>Triage_agent: Grill (assessment.md, decisions.md, item.md, verification.md, answers, category, guidance, questions, target)
  Triage_agent-->>Triage: decisions.md, Grill_rounds, docsUpdated, questions, recommendedGrill, recommendedState
  Triage->>Person: Answer: asks round
  Person-->>Triage: answers round
  Note over Triage: again: Gather —assessed→ Direct
  Note over Triage: again: Verify —confirmed→ Direct
  Note over Triage: again: Verify —refuted→ Direct
  Note over Triage: again: Verify —insufficient→ Direct
  Note over Triage: again: Grill —shaped→ Direct
  Note over Triage: again: Answer —replied→ Grill
  Note over Triage: again: Answer —stopped→ Direct
  Triage->>Person: Confirm: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Apply (category, hasComment, kbFile, kind, number, target)
  Triage_agent-->>Triage: Apply_rounds, changes, closed, commentUrl, kbWritten, labelsNow
  Note over Triage: again: Interpret —query→ Discover
  Note over Triage: again: Interpret —item→ ReadItem
  Note over Triage: again: Discover —picked→ ReadItem
  Note over Triage: again: Conflict —settled→ Start
  Note over Triage: again: OfferBrief —wanted→ Draft
  Note over Triage: again: Draft —noComment→ Gate
  Note over Triage: again: OpenTriage —opened→ Evaluate
  Note over Triage: again: Evaluate —directed→ Draft
  Note over Triage: again: Confirm —rethink→ Evaluate
  Note over Triage: again: Gate —confirm→ Confirm
  Note over Triage: again: Gate —clear→ Apply
```

## Shell (hybrid B)

Rounds: 2 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: Triage

## layers (check.sh --routes --cases --paths-needed)
routes: ok (Triage 83 pairs, 37 covering routes; 1 traces replayed; 13 ms)
  unproved  Triage: 74 pair(s) no path's trace takes (on the covering routes): Setup:unconfigured, Interpret:attention, Interpret:query, Interpret:item, Interpret:unmatched, Interpret:revise, Interpret:failed, Discover/Survey:surveyed, Discover/Survey:revise, Discover/Survey:failed, ReadItem:conflicting, ReadItem:unmatched …
cases: ok (20 table leaves, 11800 cases, 53 from cases.json; 1321 ms)
  paths-needed: 33 crossings, 0 covered, 33 no path checks; keep 1 of 1 paths: smoke
  NEEDED      Triage: var mode (Interpret → Survey, List, Start, Gate, Confirm): no path checks it where it is used
  NEEDED      Triage: var number (Interpret, Pick → ReadItem, Conflict, OpenTriage, Direct, Answer, OfferBrief, Draft, Confirm, Apply, Outcome): no path checks it where it is used
  NEEDED      Triage: var target (Interpret, Direct → Start, Verify, Grill, Draft, Gate, Confirm, Apply, Outcome): no path checks it where it is used
  NEEDED      Triage: var asked (Interpret → Survey, List): no path checks it where it is used
  NEEDED      Triage: var items (Survey → List, Pick): no path checks it where it is used
  NEEDED      Triage: var prsInScope (Survey → List): no path checks it where it is used
  NEEDED      Triage: var category (ReadItem, Direct → Verify, Grill, Draft, Confirm, Apply): no path checks it where it is used
  NEEDED      Triage: var current (ReadItem, Conflict, OpenTriage → Start, Gate, Confirm): no path checks it where it is used
  NEEDED      Triage: var kind (ReadItem → OpenTriage, Verify, Draft, Apply): no path checks it where it is used
  NEEDED      Triage: var title (ReadItem → Conflict, Direct, Answer, OfferBrief, Confirm): no path checks it where it is used
  NEEDED      Triage: var reporter (ReadItem → Draft): no path checks it where it is used
  NEEDED      Triage: var stateRoles (ReadItem → Conflict): no path checks it where it is used
  NEEDED      Triage: var priorNotes (ReadItem → Gather): no path checks it where it is used
  NEEDED      Triage: var reporterReplied (ReadItem → Start): no path checks it where it is used
  NEEDED      Triage: var verdict (Gather, Verify → Direct): no path checks it where it is used
  NEEDED      Triage: var guidance (Gather, Direct → Direct, Verify, Grill, Draft): no path checks it where it is used
  NEEDED      Triage: var recommendedCategory (Gather, Verify → Direct): no path checks it where it is used
  NEEDED      Triage: var recommendedState (Gather, Verify, Grill → Direct): no path checks it where it is used
  NEEDED      Triage: var recommendedGrill (Gather, Verify, Grill, Answer → Direct): no path checks it where it is used
  NEEDED      Triage: var grill (Direct → Verify): no path checks it where it is used
  NEEDED      Triage: var answers (Direct, Answer → Grill): no path checks it where it is used
  NEEDED      Triage: var questions (Grill → Answer): no path checks it where it is used
  NEEDED      Triage: var docsUpdated (Grill → Direct): no path checks it where it is used
  NEEDED      Triage: var hasComment (OfferBrief, Draft → Confirm, Apply): no path checks it where it is used
  NEEDED      Triage: var kbFile (Draft → Confirm, Apply): no path checks it where it is used
  NEEDED      Triage: var changes (Apply → Outcome): no path checks it where it is used
  NEEDED      Triage: file listing.md (List → Pick): no path checks it where it is used
  NEEDED      Triage: file item.md (ReadItem → Gather, Verify, Grill, Draft): no path checks it where it is used
  NEEDED      Triage: file assessment.md (Gather → Direct, Verify, Grill, Draft): no path checks it where it is used
  NEEDED      Triage: file verification.md (Verify → Direct): no path checks it where it is used
  NEEDED      Triage: file decisions.md (Grill → Direct): no path checks it where it is used
  NEEDED      Triage: file comment.md (Draft → Confirm, Apply): no path checks it where it is used
  NEEDED      Triage: file out-of-scope.md (Draft → Apply): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
FLOW Triage/Direct reads variable recommendedCategory unwritten on 4 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Direct reads variable recommendedState unwritten on 4 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Direct reads variable recommendedGrill unwritten on 4 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Direct reads variable verdict unwritten on 4 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Direct reads variable guidance unwritten on 3 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Direct reads file assessment.md unwritten on 4 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:overrideAgent OfferBrief:unwanted Confirm:rethink Evaluate/Direct:cancelled
FLOW Triage/Grill reads file verification.md unwritten on 46 route(s), e.g. Setup:configured Interpret:override ReadItem:read Start:underway Evaluate/Gather:assessed Evaluate/Direct:grill Evaluate/Grill:failed
flow: 7 finding(s) (123 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: Triage, 9 steps to readyForAgent, 2 answers (fixtures/smoke-params.json)
PASS       smoke (readyForAgent)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes
