# RESULT

The `triage` agent skill as one process with no trigger or handler code: every state's events are a table in the chart. The designer ran the check six times (four on the first visit, two after the review), each including `validate --strict`; the last had no hard finding.

## Processes

`Triage` moves the issues and external PRs of a tracker through the triage roles, as the maintainer asks. It spawns no process.

| part | states |
| --- | --- |
| Start | `Configured` (is the label mapping complete?), `Interpret` (what is asked) |
| Listings | `Attention` (`Survey`, `Show`, `Pick`): the three buckets and the maintainer's pick; `Lookup`: any other question |
| The item | `ReadItem`, `ResolveRoles` (conflicting state roles), `RouteItem` |
| Evaluation | `Gather`, `Recommend`, `Direct`, `Verify`, `Settle`, `Grill`, `Answer`, `CheckTransition`, `ConfirmUnusual` |
| Quick override | `OfferBrief`, `AskReason`, `ConfirmMove` |
| Outcome | `ChooseComment`, `WriteBrief`, `WriteNotes`, `WriteClosing`, `Apply`, `Finish` |

Ends: `needsTriage`, `needsInfo`, `readyForAgent`, `readyForHuman`, `wontfix` (the state the item is left in); `listed`; `unconfigured`; `unmatched`; `cancelled`; `checkFailed`; `failed`.

## Owner answers

None. The analyst's model (`model/analysis.md`) and its questions were never produced, so the designer worked from the source alone and no owner confirmed the decisions below.

## Ambiguities and decisions

| source | reading taken |
| --- | --- |
| "trust them and apply the role directly" / "Confirm what you're about to do" / "flag transitions that look unusual" | an override is not evaluated; it has one confirmation (`ConfirmMove`), which carries the flag when the move is unusual |
| Verification is step 3 / an implemented request goes to step 5 | the maintainer directs in `Direct`, which proposes verifying, or applying for a wontfix. **An item can therefore reach `ready-for-agent` or `ready-for-human` with its claim unverified**; the form says so. Grilling always comes after `Verify` |
| "insufficient detail (a strong `needs-info` signal)" | `Verify` proposes needs-info; the maintainer settles it in `Settle` |
| "Grill (if needed)": who decides is not said | the maintainer, in `Settle` |
| "an unlabeled issue normally goes to `needs-triage` first" | an evaluation counts as that stage, so an evaluated unlabeled item may go to any state; an override skipping it is flagged |
| "transitions that look unusual": not defined | usual: from needs-triage to any state; no change; from needs-info once the reporter replied (to needs-triage, or to any state after an evaluation); from unlabeled as in the row above. All else is unusual |
| "`needs-info` returns to `needs-triage` once the reporter replies" | the run ends at `needsInfo`; the maintainer invokes triage again after a reply |
| "without a grilling session, ask whether they want to write an agent brief" | asked on every override to `ready-for-agent`: a run cannot know of an earlier session's grilling |
| "Optional comment if there's partial progress" | posted for `needs-triage` only when the item was verified in this run |
| an override to wontfix without a reason | `AskReason` asks; a rejection needs an explanation |
| refusing or declining a step: no end is given | a new `cancelled` end that posts and labels nothing; declining `Pick` ends `listed`, declining `OfferBrief` goes on without a brief, declining `Answer` stops the grilling |
| a request or number that triage cannot act on | a new `unmatched` end |
| no limit on an agent's failed attempts | three attempts, then `checkFailed`; `Apply` two, the second only re-reading the tracker |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the issue tracker | `trackerConfig` (a path in the repository) | `fixtures/bin/gh`, a small GitHub CLI; code and data in `fixtures/.server` |
| the repository, with its glossary, ADRs and `.out-of-scope/` | `repo` | `fixtures/repos/shop` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `briefGuide`, `outOfScopeGuide` | `fixtures/docs`: the texts were not supplied, so these are invented from what the source says of them. Replace them with the real ones |
| the label mapping | `labels` | given in `processes/cases.json` |
| the skills "grilling" and "domain-modeling" | none (`Grill` calls them) | none; the prompt says how to work without them |

## Departures

- "search by domain concept" and "sharpening domain terms" cannot be judged by a table. The prompts ask for them; the checks see only that places searched are named, that changed documents are returned and that the headings exist.
- "Questions must be specific and actionable": the prompt asks for it; the check sees only that the questions are in the comment.
- `Apply` acts outside the run, so its rule checks the record the agent returns, not the tracker itself.
- Stand-in rows keyed on the smoke path's name: rows of `Interpret`, because all smoke paths share one start request, and one row of `Survey` (an empty tracker). A chart change that renumbers the smoke paths needs these keys updated.

## Findings left

The Reviewer accepted the library; what remains is minor. 16 of the 21 smoke paths pass.

- `smoke-Triage-needsInfo`, `smoke-Triage-readyForHuman`, `smoke-Triage-wontfix` fail: the generated route takes `ChooseComment:noComment`, but the source requires a comment for these states. Each run reached its right end through `WriteNotes`, `WriteBrief` or `WriteClosing`.
- `smoke-Triage-readyForAgent` does not end: the generated route gives `OfferBrief` no answer.
- `smoke-Triage-unconfigured` does not end: all smoke paths share a complete label mapping.
- 34 data crossings have no path check: smoke paths pin only the route and visits, and the designer could write no path files. To close this and the two items above, add a path for an override to `ready-for-agent` that answers `OfferBrief`, one with incomplete labels, and checks on the comment and the applied record.
- `Direct` can skip `Verify`: left to the maintainer, as decided above.

## Untested

- **Real agents:** nothing has run with one; every agent state was played by a stand-in, so the prompts are unproved.
- **Outside effects:** no run posted, labelled, closed or wrote to a repository, not even on the fakes. Of the fake `gh`, only viewing an issue, a PR's diff and the refusal of a command naming no repository were tried by hand.
- **Ends no run reached:** `readyForAgent` and `unconfigured`; the static routes and rule cases cover them. `checkFailed` and `failed` are likewise only covered statically.
- **Branches covered by rules only:** conflicting roles, the `.out-of-scope` entry of a rejected enhancement, the already-implemented comment, a PR, resuming from earlier triage notes to a posted outcome.
- **Partial effects:** `checkFailed` or `failed` in `Apply` may leave a comment posted or a label set; a run cancelled after a grilling may already have changed `GLOSSARY.md` or an ADR.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Triage 101 pairs, 47 covering routes)
cases: ok (27 table leaves, 26082 cases, 15 from cases.json)
paths-needed: 34 crossings, 34 no path checks
dataflow: ok (109 required reads checked on every route)
covering routes of Triage (47; 21 smoke paths):
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:grill → Grill:revise → Grill:ask → Answer:answered → Grill:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:brief → WriteBrief:revise → WriteBrief:written → Apply:failed
  Configured:configured → Interpret:attention → Attention/Survey:surveyed → Attention/Show:waiting → Attention/Pick:picked → ReadItem:unmatched
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:noBrief → OfferBrief:reask → OfferBrief:wanted → ConfirmMove:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:revise → Apply:applied → Finish:needsTriage
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:settled → CheckTransition:unusual → ConfirmUnusual:confirmed → ChooseComment:brief → WriteBrief:failed
  Configured:configured → Interpret:lookup → Lookup:revise → Lookup:listed
  Configured:configured → Interpret:named → ReadItem:conflict → ResolveRoles:resolved → RouteItem:evaluate → Gather:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:noReason → AskReason:reask → AskReason:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:notes → WriteNotes:revise → WriteNotes:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:closing → WriteClosing:revise → WriteClosing:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:settled → CheckTransition:unusual → ConfirmUnusual:chooseAgain → Direct:verify → Verify:verified → Settle:cancelled
  Configured:configured → Interpret:revise → Interpret:unmatched
  Configured:configured → Interpret:attention → Attention/Survey:revise → Attention/Survey:failed
  Configured:configured → Interpret:named → ReadItem:revise → ReadItem:conflict → ResolveRoles:cancelled
  Configured:configured → Interpret:attention → Attention/Survey:surveyed → Attention/Show:waiting → Attention/Pick:reask → Attention/Pick:listed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:revise → Recommend:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:revise → Gather:revise → Gather:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:reask → Direct:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:revise → Verify:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:settled → CheckTransition:unusual → ConfirmUnusual:reask → ConfirmUnusual:cancelled
  Configured:unconfigured
  Configured:configured → Interpret:attention → Attention/Survey:surveyed → Attention/Show:listed
  Configured:configured → Interpret:attention → Attention/Survey:revise → Attention/Survey:revise → Attention/Survey:checkFailed
  Configured:configured → Interpret:revise → Interpret:revise → Interpret:checkFailed
  Configured:configured → Interpret:lookup → Lookup:revise → Lookup:revise → Lookup:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:noBrief → OfferBrief:skipped → ConfirmMove:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:noReason → AskReason:explained → ConfirmMove:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:reask → ConfirmMove:cancelled
  Configured:configured → Interpret:named → ReadItem:revise → ReadItem:revise → ReadItem:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:revise → Recommend:revise → Recommend:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:notes → WriteNotes:written → Apply:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:closing → WriteClosing:written → Apply:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:revise → Apply:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:settled → CheckTransition:usual → ChooseComment:brief → WriteBrief:failed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:brief → WriteBrief:revise → WriteBrief:revise → WriteBrief:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:notes → WriteNotes:revise → WriteNotes:revise → WriteNotes:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:closing → WriteClosing:revise → WriteClosing:revise → WriteClosing:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:applied → Finish:needsInfo
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:applied → Finish:readyForAgent
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:applied → Finish:readyForHuman
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:override → ConfirmMove:confirmed → ChooseComment:noComment → Apply:applied → Finish:wontfix
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:reask → Settle:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:revise → Verify:revise → Verify:checkFailed
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:grill → Grill:shaped → Settle:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:grill → Grill:ask → Answer:stopped → Settle:cancelled
  Configured:configured → Interpret:named → ReadItem:read → RouteItem:evaluate → Gather:gathered → Recommend:recommended → Direct:verify → Verify:verified → Settle:grill → Grill:revise → Grill:revise → Grill:checkFailed
rule cases (one per leaf and event):
  Triage/Configured:configured ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Configured:unconfigured ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Interpret:attention ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Interpret:unmatched ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Interpret:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Interpret:lookup ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Interpret:named ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Survey:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Survey:surveyed ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Show:listed ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Show:waiting ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Pick:reask ← pick answered {"item":"x"}
  Triage/Pick:listed ← pick declined
  Triage/Pick:picked ← pick answered {"item":"99"}
  Triage/Lookup:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Lookup:listed ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ReadItem:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ReadItem:unmatched ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ReadItem:read ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ReadItem:conflict ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/RouteItem:evaluate ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/RouteItem:noBrief ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/RouteItem:override ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/RouteItem:noReason ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ResolveRoles:resolved ← roles answered {"state":"needs-triage"}
  Triage/ResolveRoles:cancelled ← roles declined
  Triage/Gather:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Gather:gathered ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Recommend:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Recommend:recommended ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Direct:verify ← direction answered {"next":"verify","outcome":"needs-triage","category":"bug","direction":""}
  Triage/Direct:cancelled ← direction declined
  Triage/Direct:settled ← direction answered {"next":"apply","outcome":"needs-triage","category":"bug","direction":""}
  Triage/Verify:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Verify:verified ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Settle:settled ← settle answered {"next":"apply","outcome":"needs-triage","category":"bug","direction":""}
  Triage/Settle:cancelled ← settle declined
  Triage/Settle:grill ← settle answered {"next":"grill","outcome":"needs-triage","category":"bug","direction":""}
  Triage/Grill:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Grill:ask ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Grill:shaped ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Answer:answered ← answers answered {"answers":"x"}
  Triage/Answer:stopped ← answers declined
  Triage/OfferBrief:wanted ← brief answered {"write":true}
  Triage/OfferBrief:skipped ← brief answered {"write":false}
  Triage/AskReason:explained ← why answered {"why":"wontfix-implemented","explanation":""}
  Triage/AskReason:cancelled ← why declined
  Triage/AskReason:reask ← why answered {"why":"wontfix-rejected","explanation":""}
  Triage/CheckTransition:unusual ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/CheckTransition:usual ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ConfirmUnusual:confirmed ← unusual answered {"go":"go-ahead","why":""}
  Triage/ConfirmUnusual:cancelled ← unusual declined
  Triage/ConfirmUnusual:chooseAgain ← unusual answered {"go":"choose-again","why":""}
  Triage/ConfirmMove:confirmed ← confirm answered {"go":"go-ahead","category":"bug"}
  Triage/ConfirmMove:cancelled ← confirm answered {"go":"stop","category":"bug"}
  Triage/ChooseComment:brief ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ChooseComment:noComment ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ChooseComment:notes ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/ChooseComment:closing ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteBrief:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteBrief:written ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteNotes:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteNotes:written ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteClosing:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/WriteClosing:written ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Apply:revise ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Apply:applied ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"$FIXTURES/docs/AGENT-BRIEF.md","outOfScopeGuide":"$FIXTURES/docs/OUT-OF-SCOPE.md","request":"Let's look at #42","repo":"$FIXTURES/repos/sh
  Triage/Finish:needsTriage ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Finish:wontfix ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Finish:needsInfo ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Finish:readyForAgent ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
  Triage/Finish:readyForHuman ← {"trackerConfig":"docs/agents/issue-tracker.md","briefGuide":"/tmp/claude-0/s/123476035823/scratchpad/runs/C2/s3-triage-skill/work/.home/smoke-Triage-cancelled-10/world/docs/AGENT-BRIEF.md","outOfScop
smoke: 21 path(s) generated: smoke-Triage-unmatched, smoke-Triage-cancelled, smoke-Triage-cancelled-2, smoke-Triage-cancelled-3, smoke-Triage-listed, smoke-Triage-cancelled-4, smoke-Triage-cancelled-5, smoke-Triage-unconfigured, smoke-Triage-listed-2, smoke-Triage-cancelled-6, smoke-Triage-cancelled-7, smoke-Triage-cancelled-8, smoke-Triage-needsInfo, smoke-Triage-readyForAgent, smoke-Triage-readyForHuman, smoke-Triage-wontfix, smoke-Triage-cancelled-9, smoke-Triage-cancelled-10, smoke-Triage-cancelled-11, smoke-Triage-cancelled-12, smoke-Triage-cancelled-13
  NEEDED      Triage: var target (Interpret, Pick, Direct, Settle → RouteItem, CheckTransition, ConfirmUnusual, ConfirmMove, ChooseComment, WriteBrief, WriteNotes, Apply, Finish): no path checks it where it is used
  NEEDED      Triage: var mode (Interpret, Pick → RouteItem): no path checks it where it is used
  NEEDED      Triage: var item (Interpret, Pick → ReadItem, ResolveRoles, Gather, Recommend, Direct, Verify, Settle, Grill, Answer, OfferBrief, AskReason, ConfirmUnusual, ConfirmMove, WriteBrief, WriteNotes, WriteClosing, Apply): no path checks it where it is used
  NEEDED      Triage: var outcome (Interpret, Recommend, Direct, Verify, Settle, AskReason → RouteItem, Direct, Verify, Settle, Grill, WriteClosing): no path checks it where it is used
  NEEDED      Triage: var direction (Interpret, Direct, Settle, AskReason → Direct, Verify, Settle, Grill, AskReason, ConfirmMove, WriteBrief, WriteNotes, WriteClosing): no path checks it where it is used
  NEEDED      Triage: var unlabeled (Survey → Show): no path checks it where it is used
  NEEDED      Triage: var needsTriage (Survey → Show): no path checks it where it is used
  NEEDED      Triage: var needsInfo (Survey → Show): no path checks it where it is used
  NEEDED      Triage: var current (ReadItem, ResolveRoles → CheckTransition, ConfirmUnusual, ConfirmMove): no path checks it where it is used
  NEEDED      Triage: var kind (ReadItem → Gather, Recommend, Verify, Grill, WriteBrief, WriteNotes, WriteClosing, Apply): no path checks it where it is used
  NEEDED      Triage: var title (ReadItem → ResolveRoles, Recommend, Direct, Settle, OfferBrief, AskReason, ConfirmUnusual, ConfirmMove): no path checks it where it is used
  NEEDED      Triage: var reporter (ReadItem → WriteNotes): no path checks it where it is used
PASS       smoke-Triage-cancelled-10 (cancelled)
PASS       smoke-Triage-cancelled-11 (cancelled)
PASS       smoke-Triage-cancelled-12 (cancelled)
PASS       smoke-Triage-cancelled-13 (cancelled)
PASS       smoke-Triage-cancelled-2 (cancelled)
PASS       smoke-Triage-cancelled-3 (cancelled)
PASS       smoke-Triage-cancelled-4 (cancelled)
PASS       smoke-Triage-cancelled-5 (cancelled)
PASS       smoke-Triage-cancelled-6 (cancelled)
PASS       smoke-Triage-cancelled-7 (cancelled)
PASS       smoke-Triage-cancelled-8 (cancelled)
PASS       smoke-Triage-cancelled-9 (cancelled)
PASS       smoke-Triage-cancelled (cancelled)
PASS       smoke-Triage-listed-2 (listed)
PASS       smoke-Triage-listed (listed)
FAIL       smoke-Triage-needsInfo (route ChooseComment:noComment: not found after ConfirmMove;route !WriteNotes: entered)
NOT ENDED  smoke-Triage-readyForAgent (expected readyForAgent; waits on nothing: Triage/OfferBrief)
FAIL       smoke-Triage-readyForHuman (route ChooseComment:noComment: not found after ConfirmMove;route !WriteBrief: entered)
NOT ENDED  smoke-Triage-unconfigured (expected unconfigured; waits on nothing: Triage/Direct)
PASS       smoke-Triage-unmatched (unmatched)
FAIL       smoke-Triage-wontfix (route ChooseComment:noComment: not found after ConfirmMove;route !WriteClosing: entered)
mapping: ok
hard: 0
advisory: 5
  smoke: FAIL       smoke-Triage-needsInfo (route ChooseComment:noComment: not found after ConfirmMove;route !WriteNotes: entered) (logs/check/smoke-Triage-needsInfo.txt)
  smoke: NOT ENDED  smoke-Triage-readyForAgent (expected readyForAgent; waits on nothing: Triage/OfferBrief) (logs/check/smoke-Triage-readyForAgent.txt)
  smoke: FAIL       smoke-Triage-readyForHuman (route ChooseComment:noComment: not found after ConfirmMove;route !WriteBrief: entered) (logs/check/smoke-Triage-readyForHuman.txt)
  smoke: NOT ENDED  smoke-Triage-unconfigured (expected unconfigured; waits on nothing: Triage/Direct) (logs/check/smoke-Triage-unconfigured.txt)
  smoke: FAIL       smoke-Triage-wontfix (route ChooseComment:noComment: not found after ConfirmMove;route !WriteClosing: entered) (logs/check/smoke-Triage-wontfix.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Triage->>Triage_agent: Interpret (repo, request, trackerConfig)
  Triage_agent-->>Triage: Interpret_rounds, direction, item, mode, outcome, target
  Note over Triage: Attention
  Triage->>Triage_agent: Survey (labels, repo, trackerConfig)
  Triage_agent-->>Triage: Survey_rounds, needsInfo, needsTriage, unlabeled
  Triage->>Person: Pick: asks pick
  Person-->>Triage: answers pick
  Triage->>Triage_agent: Lookup (listing.md, labels, repo, request, trackerConfig)
  Triage_agent-->>Triage: listing.md, Lookup_rounds
  Triage->>Triage_agent: ReadItem (item, labels, repo, trackerConfig)
  Triage_agent-->>Triage: ReadItem_rounds, category, current, kind, priorNotes, priorSummary, replied, reporter, stateRoles, title
  Triage->>Person: ResolveRoles: asks roles
  Person-->>Triage: answers roles
  Triage->>Triage_agent: Gather (context.md, item, kind, priorNotes, repo, trackerConfig)
  Triage_agent-->>Triage: context.md, Gather_rounds, implementedAt, priorRejections, searched
  Triage->>Person: OfferBrief: asks brief
  Person-->>Triage: answers brief
  Triage->>Person: AskReason: asks why
  Person-->>Triage: answers why
  Triage->>Person: ConfirmMove: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Triage_agent: Recommend (context.md, recommendation.md, implementedAt, item, kind, priorNotes, priorRejections, replied, searched, title)
  Triage_agent-->>Triage: recommendation.md, Recommend_rounds, category, outcome
  Triage->>Person: Direct: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: WriteBrief (comment.md, briefGuide, category, direction, item, kind, repo, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds
  Triage->>Triage_agent: WriteNotes (comment.md, direction, item, kind, repo, reporter, target, trackerConfig)
  Triage_agent-->>Triage: comment.md, WriteNotes_rounds, reporterQuestions
  Triage->>Triage_agent: WriteClosing (comment.md, out-of-scope.md, category, direction, implementedAt, item, kind, outOfScopeGuide, outcome, priorRejections, repo, trackerConfig)
  Triage_agent-->>Triage: comment.md, out-of-scope.md, WriteClosing_rounds, implementedAt, outOfScopePath
  Triage->>Triage_agent: Apply (out-of-scope.md, category, commentKind, item, kind, labels, outOfScopePath, repo, target, trackerConfig)
  Triage_agent-->>Triage: Apply_rounds, appliedCategory, appliedState, closed, commentUrl, filed
  Triage->>Triage_agent: Verify (context.md, verification.md, category, direction, item, kind, outcome, repo, trackerConfig)
  Triage_agent-->>Triage: verification.md, Verify_rounds, codePath, finding, outcome, result
  Triage->>Person: Settle: asks settle
  Person-->>Triage: answers settle
  Triage->>Person: ConfirmUnusual: asks unusual
  Person-->>Triage: answers unusual
  Triage->>Triage_agent: Grill (context.md, grilling.md, verification.md, answers, category, direction, item, kind, outcome, questions, repo)
  Triage_agent-->>Triage: grilling.md, Grill_rounds, docsUpdated, finding, questions
  Triage->>Person: Answer: asks answers
  Person-->>Triage: answers answers
  Note over Triage: again: Attention —picked→ ReadItem
  Note over Triage: again: ResolveRoles —resolved→ RouteItem
  Note over Triage: again: OfferBrief —wanted→ ConfirmMove
  Note over Triage: again: OfferBrief —skipped→ ConfirmMove
  Note over Triage: again: AskReason —explained→ ConfirmMove
  Note over Triage: again: WriteBrief —written→ Apply
  Note over Triage: again: WriteNotes —written→ Apply
  Note over Triage: again: WriteClosing —written→ Apply
  Note over Triage: again: CheckTransition —usual→ ChooseComment
  Note over Triage: again: Settle —settled→ CheckTransition
  Note over Triage: again: ConfirmUnusual —confirmed→ ChooseComment
  Note over Triage: again: ConfirmUnusual —chooseAgain→ Direct
  Note over Triage: again: Grill —shaped→ Settle
  Note over Triage: again: Answer —answered→ Grill
  Note over Triage: again: Answer —stopped→ Settle
```

## Review

Verdict: `accepted`.

- **design** No run has reached the readyForAgent or unconfigured ends. The generated smoke paths cannot: one gives OfferBrief no answer, and the shared labels in cases.json are complete. The chart routes both and rule cases cover the events, so the Designer's reasons are fair. MAPPING.md records the gap. Fix: Add one path for an override to ready-for-agent that answers OfferBrief, and one with incomplete labels. (minor)
- **design** smoke-Triage-needsInfo, readyForHuman and wontfix fail only because the generated route goes through ChooseComment:noComment, which these targets cannot take. Each run reached its right end through WriteNotes, WriteBrief or WriteClosing. These advisory findings are not faults of the library. Fix: None. (minor)
- **design** Direct with next=apply lets an item reach ready-for-agent or ready-for-human without Verify. The form now says the claim stays unverified, and MAPPING.md names it for RESULT.md. Fix: None needed; name it in RESULT.md. (minor)
- **design** 34 crossings have no path check (paths-needed): the generated smoke paths pin only route and visits, so values such as the maintainer's direction reaching comment.md are not asserted by any run. Fix: Add path checks on the comment and the applied record when path files may be written. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 5 advisory finding(s).
