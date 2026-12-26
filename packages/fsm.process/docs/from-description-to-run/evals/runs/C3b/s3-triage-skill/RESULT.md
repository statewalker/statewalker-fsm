# RESULT: triage

The agent skill "triage" as one process, `Triage`. Verdict of the review: accepted, with three minor findings. The last check had no hard fault: validation, build, routes, rules and data flow are clean, and 15 of 24 smoke paths pass. The other nine are explained under "Findings left".

**Main gap:** no run took an item from a full triage (`Evaluation`) through to an applied outcome. The outcomes that did run were all reached by an override. See "Untested".

Check runs: four in the design visit (one wasted on an unchanged library, after an edit script failed), then the process's own check, which confirmed the last fix (`PickItem`'s form). Validation ran only as part of these.

## Processes

`Triage` handles one request of the maintainer per run. It spawns no process.

| part | states | purpose |
| --- | --- | --- |
| start | `CheckMapping` | stop when a role has no label |
| `Intake` | `InterpretRequest`, `ClarifyRequest`, `ListReady`, `ListAttention`, `PickItem`, `ReadItem`, `ResolveConflict`, `RouteItem` | answer a listing, or read the one item to work on |
| `Evaluation` | `GatherContext`, `DirectTriage`, `VerifyClaim`, `GrillRequest`, `AnswerQuestions`, `SettleOutcome`, `ConfirmOutcome` | recommend, take direction, verify, grill, settle the outcome |
| override | `PlanOverride`, `ConfirmOverride` | move an item to the role the maintainer names |
| application | `RouteOutcome`, `WriteBrief`, `WriteTriageNotes`, `WriteClosing`, `WriteProgress`, `ApplyOutcome` | draft the comment, then apply it on the tracker |

Ends:

- **An outcome applied:** `readyForAgent`, `readyForHuman`, `needsInfo`, `closedWontfix`, `needsTriage`
- **No outcome applied:** `listed`, `leftAsIs`, `setupNeeded`
- **Engine ends:** `failed` (an agent could not work), `checkFailed` (its output kept failing its check)

## Owner answers

"Fact" and "assumed" are the owner's own marks.

| question | answer that held | honoured by |
| --- | --- | --- |
| q1 (fact) | the run ends at `needsInfo` and does not wait for the reporter | end `needsInfo`; `ListAttention`'s third bucket brings the item back; `GatherContext` reads the earlier notes |
| q2 (assumed) | verification is always reported; the maintainer is asked again only when the evidence no longer fits or the transition is unusual | `SettleOutcome` (`settled`, `confirmationNeeded`), `ConfirmOutcome`; `verification.md` shown in `AnswerQuestions`, a summary in `ConfirmOutcome` and in `result` |
| q3 (fact) | enhancement issues are verified lightly, reusing the redundancy result | prompt of `VerifyClaim` |
| q4 (fact) | no maximum of grilling rounds | loop `GrillRequest`, `AnswerQuestions`, ended by `shaped`, `reporterNeeded` or `grillingEnded` |
| q5 (assumed) | one item per run | no route back to `PickItem` after an outcome |
| q6 (assumed) | verification is skipped only when the maintainer directs an outcome as it is; an implemented request still waits for direction | `DirectTriage`: `outcomeSet`; its form presets `apply` for an implemented request |
| q7 (assumed) | one go-ahead for the whole override | `ConfirmOverride`: plan, unusual-transition flag and brief question in one form |
| q8 (assumed) | `needs-triage` is set as evaluation starts, with no comment, and stays if the maintainer stops | first act of `GatherContext`; `ResolveConflict` comes before any label change |

## Ambiguities and decisions

| the source | reading taken |
| --- | --- |
| "ask the maintainer before doing anything else" and "trust them and apply the role directly" | conflicting state roles are settled first, on an override too |
| "trust them" and "flag transitions that look unusual and ask before proceeding" | the flag is a line in the override's one confirmation |
| "If found, it's an already-implemented `wontfix`" and "Wait for direction" | it waits for direction |
| "Optional comment if there's partial progress" | partial progress means the claim was verified in this run (assumed) |
| "without a grilling session, ask whether they want to write an agent brief" | asked on every override to `ready-for-agent`; an earlier session is not looked for |
| "transitions that look unusual" | everything outside the source's list, except keeping the current role; an unusual role chosen in `ConfirmOutcome` is not asked about twice |
| a request that fits no example, or an item that does not exist | `ClarifyRequest` asks again (assumed) |
| the maintainer declines | end `leftAsIs` (assumed); declining a grilling round means "enough"; declining to pick ends on `listed` |
| who is grilled | the maintainer; what only the reporter knows becomes triage notes |
| an override to a role other than `ready-for-agent` | keeps the comment that role asks for (none for `needs-triage`) |
| a brief declined on an override | the role is applied without a comment |
| "close the issue", for a PR | close the PR |
| a named PR while PRs are out of scope | it is triaged |

An override and a plain look at an item share the event `itemNamed`; `targetRole` tells them apart. The Analyst's model had a separate event.

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| issue tracker | `tracker` | `fixtures/bin/gh`, with its items and code in `fixtures/.server/` |
| issue-tracker config | `trackerConfig` | `fixtures/docs/issue-tracker.md` |
| label mapping | `labelMapping` | `_params` in `processes/cases.json` |
| codebase, glossary, ADRs, `.out-of-scope/` | `repository` | `fixtures/repos/notes`, made a git repository by `fixtures/setup.sh` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `briefGuide`, `scopeGuide` | `fixtures/docs/`: written for the tests, since the source names these documents without giving them |
| skills "grilling" and "domain-modeling" | none, named in `GrillRequest`'s prompt | none; the prompt says how to work without them |

## Departures

No route was changed because a table could not express it. These rules are only partly checked:

- **Effects on the tracker and repository** are checked through the record the agent returns (`roleLabels`, `commentLink`, `closed`, `entryPath`), not by reading the tracker or the repository.
- **Glossary and ADR changes** are checked only as a section of `grilling.md`.
- **Judgements** are left to the prompts: specific questions (the rule refuses only "please provide more info"), a polite explanation, a brief that follows its guide.
- **Grouping:** the override and application states are leaves of the root. A trial override group broke strict validation's data-sharing rule (D5); the application group was expected to break it too and was not tried.

## Findings left

Contested, from the check:

- **`smoke-Triage-closedWontfix`, `-closedWontfix-2`, `-needsInfo`, `-needsInfo-2`, `-readyForHuman`:** they expect `roleOnly`, but these roles always need a comment. Each run reached its expected end through the right writer.
- **`smoke-Triage-readyForAgent`, `-readyForAgent-2`, `-readyForAgent-3`:** they expect the comment step of another role before `readyForAgent`. Each run reached `readyForAgent` by `roleOnly`.
- **`smoke-Triage-setupNeeded`:** the generated path passes the full label mapping, so the run went on to `DirectTriage`.

Open, from the review (all minor):

- **No kept path ends at `readyForHuman`, `needsInfo` or `closedWontfix`.** The Reviewer asks for one hand-written path each. Not done: this process has the check generate the paths.
- **No run reached `setupNeeded`.** The Reviewer asks for a path without `labelMapping`. Not done, for the same reason; the route check and two rule cases of `CheckMapping` cover the end.
- **A `needs-triage` outcome applied as it is posts no progress comment**, although `context.md` already holds findings. Kept as the assumption above, which the Reviewer allows.

## Untested

- **A full triage through to its outcome.** All six completed runs through `Evaluation` ended on `leftAsIs`; `SettleOutcome` never sent `settled` in a run, and no outcome was confirmed in `ConfirmOutcome`. The routes and each rule are proved separately, not the data passing between them.
- **States and choices no run entered:** `ListReady`, `WriteProgress`, an agent brief for `ready-for-agent` (`WriteBrief` ran only for a human), a conflict that is resolved, and closing as implemented or as a rejected bug.
- **Agent send-backs:** no run took `revise`, `checkFailed` or an agent's own `failed`.
- **The real agent (step 5b)** has not been run, so the prompts and what agents write are unproved.
- **The fake tracker** was tried by hand for a few commands (list, view of a missing item, PR diff, comment, label edit); `close` was not tried. The stand-ins never call it. No real tracker was used.
- **Stand-ins keyed on the path name:** `InterpretRequest`, `ReadItem` (an item that vanished) and `ListAttention` (nothing waiting), because the start request is fixed in the smoke paths. A change in the chart can rename the paths and break these rows.

## Check (alternative C)

`tools/check-c.sh` on the final work folder: hard findings send work back without review; advisory ones went to the Reviewer.

```
validate --strict: 0 error(s), 0 warning(s)
build: ok
routes: ok (Triage 97 pairs, 46 covering routes)
cases: ok (24 table leaves, 28881 cases, 45 from cases.json)
paths-needed: 32 crossings, 15 no path checks
dataflow: ok (115 required reads checked on every route)
covering routes of Triage (46; 24 smoke paths):
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:grillingNeeded → Evaluation/GrillRequest:questionsAsked → Evaluation/AnswerQuestions:grillingEnded → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:briefDue → WriteBrief:revise → WriteBrief:drafted → ApplyOutcome:readyForAgent
  CheckMapping:mappingGiven → Intake/InterpretRequest:attentionAsked → Intake/ListAttention:attentionListed → Intake/PickItem:picked → Intake/ReadItem:itemNotFound → Intake/ClarifyRequest:clarified → Intake/InterpretRequest:attentionAsked → Intake/ListAttention:attentionListed → Intake/PickItem:listed
  CheckMapping:mappingGiven → Intake/InterpretRequest:readyAsked → Intake/ListReady:revise → Intake/ListReady:listed
  CheckMapping:mappingGiven → Intake/InterpretRequest:unclear → Intake/ClarifyRequest:reask → Intake/ClarifyRequest:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:conflictFound → Intake/ResolveConflict:resolved → Intake/RouteItem:triageDue → Evaluation/GatherContext:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:outcomeSet → Evaluation/SettleOutcome:settled → RouteOutcome:briefDue → WriteBrief:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:notesDue → WriteTriageNotes:revise → WriteTriageNotes:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:closingDue → WriteClosing:revise → WriteClosing:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:progressDue → WriteProgress:revise → WriteProgress:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:grillingNeeded → Evaluation/GrillRequest:questionsAsked → Evaluation/AnswerQuestions:reask → Evaluation/AnswerQuestions:answered → Evaluation/GrillRequest:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:roleOnly → ApplyOutcome:revise → ApplyOutcome:readyForHuman
  CheckMapping:mappingGiven → Intake/InterpretRequest:revise → Intake/InterpretRequest:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:attentionAsked → Intake/ListAttention:revise → Intake/ListAttention:listed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:revise → Intake/ReadItem:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:revise → PlanOverride:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:reask → Evaluation/DirectTriage:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:revise → Evaluation/GatherContext:revise → Evaluation/GatherContext:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:reask → ConfirmOverride:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:revise → Evaluation/VerifyClaim:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:grillingNeeded → Evaluation/GrillRequest:revise → Evaluation/GrillRequest:shaped → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:leftAsIs
  CheckMapping:setupNeeded
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:conflictFound → Intake/ResolveConflict:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:revise → Intake/InterpretRequest:revise → Intake/InterpretRequest:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:attentionAsked → Intake/ListAttention:attentionListed → Intake/PickItem:reask → Intake/PickItem:listed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:revise → Intake/ReadItem:revise → Intake/ReadItem:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:attentionAsked → Intake/ListAttention:revise → Intake/ListAttention:revise → Intake/ListAttention:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:readyAsked → Intake/ListReady:revise → Intake/ListReady:revise → Intake/ListReady:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:revise → PlanOverride:revise → PlanOverride:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:verified → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:grillingNeeded → Evaluation/GrillRequest:reporterNeeded → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:revise → Evaluation/VerifyClaim:revise → Evaluation/VerifyClaim:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:outcomeSet → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:settled → RouteOutcome:briefDue → WriteBrief:failed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:outcomeSet → Evaluation/SettleOutcome:confirmationNeeded → Evaluation/ConfirmOutcome:reask → Evaluation/ConfirmOutcome:leftAsIs
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:notesDue → WriteTriageNotes:drafted → ApplyOutcome:readyForAgent
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:closingDue → WriteClosing:drafted → ApplyOutcome:readyForAgent
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:progressDue → WriteProgress:drafted → ApplyOutcome:readyForAgent
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:roleOnly → ApplyOutcome:needsInfo
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:roleOnly → ApplyOutcome:closedWontfix
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:roleOnly → ApplyOutcome:needsTriage
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:triageDue → Evaluation/GatherContext:recommended → Evaluation/DirectTriage:verificationAsked → Evaluation/VerifyClaim:grillingNeeded → Evaluation/GrillRequest:revise → Evaluation/GrillRequest:revise → Evaluation/GrillRequest:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:briefDue → WriteBrief:revise → WriteBrief:revise → WriteBrief:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:notesDue → WriteTriageNotes:revise → WriteTriageNotes:revise → WriteTriageNotes:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:closingDue → WriteClosing:revise → WriteClosing:revise → WriteClosing:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:progressDue → WriteProgress:revise → WriteProgress:revise → WriteProgress:checkFailed
  CheckMapping:mappingGiven → Intake/InterpretRequest:itemNamed → Intake/ReadItem:itemRead → Intake/RouteItem:overrideDue → PlanOverride:planned → ConfirmOverride:overrideConfirmed → RouteOutcome:roleOnly → ApplyOutcome:revise → ApplyOutcome:checkFailed
rule cases (one per leaf and event):
  Triage/CheckMapping:setupNeeded ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/CheckMapping:mappingGiven ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/InterpretRequest:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/InterpretRequest:readyAsked ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/InterpretRequest:attentionAsked ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/InterpretRequest:itemNamed ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/InterpretRequest:unclear ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ClarifyRequest:clarified ← clarify answered {"request":"Let's look at #42"}
  Triage/ClarifyRequest:leftAsIs ← clarify declined
  Triage/ClarifyRequest:reask ← clarify answered {"request":"  "}
  Triage/ListReady:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ListReady:listed ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ListAttention:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ListAttention:listed ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ListAttention:attentionListed ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/PickItem:reask ← pick answered {"item":"#500"}
  Triage/PickItem:listed ← pick declined
  Triage/PickItem:picked ← pick answered {"item":"#42"}
  Triage/ReadItem:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ReadItem:itemNotFound ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ReadItem:conflictFound ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ReadItem:itemRead ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ResolveConflict:resolved ← conflict answered {"role":"needs-info"}
  Triage/ResolveConflict:leftAsIs ← conflict declined
  Triage/RouteItem:triageDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/RouteItem:overrideDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GatherContext:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GatherContext:recommended ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/DirectTriage:verificationAsked ← direction answered {"next":"verify","category":"enhancement","role":"ready-for-agent","closeReason":"none","note":"Go ahead."}
  Triage/DirectTriage:leftAsIs ← direction declined
  Triage/DirectTriage:outcomeSet ← direction answered {"next":"apply","category":"enhancement","role":"wontfix","closeReason":"implemented"}
  Triage/DirectTriage:reask ← direction answered {"next":"apply","category":"enhancement","role":"wontfix","closeReason":"none"}
  Triage/VerifyClaim:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/VerifyClaim:grillingNeeded ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/VerifyClaim:verified ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GrillRequest:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GrillRequest:reporterNeeded ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GrillRequest:shaped ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/GrillRequest:questionsAsked ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/AnswerQuestions:answered ← round answered {"answers":"It combines with --sort, which applies first. Done when a list of the three sample notes shows it."}
  Triage/AnswerQuestions:grillingEnded ← round declined
  Triage/AnswerQuestions:reask ← round answered {"answers":"  "}
  Triage/SettleOutcome:confirmationNeeded ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/SettleOutcome:settled ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/ConfirmOutcome:settled ← confirm answered {"category":"enhancement","role":"needs-info","closeReason":"none"}
  Triage/ConfirmOutcome:leftAsIs ← confirm declined
  Triage/ConfirmOutcome:reask ← confirm answered {"role":"wontfix","closeReason":"none","category":"bug"}
  Triage/PlanOverride:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/PlanOverride:planned ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ConfirmOverride:reask ← override answered {"category":"enhancement"}
  Triage/ConfirmOverride:leftAsIs ← override declined
  Triage/ConfirmOverride:overrideConfirmed ← override answered {"category":"enhancement","writeBrief":false}
  Triage/RouteOutcome:briefDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/RouteOutcome:roleOnly ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/RouteOutcome:notesDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/RouteOutcome:closingDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/RouteOutcome:progressDue ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteBrief:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteBrief:drafted ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteTriageNotes:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteTriageNotes:drafted ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteClosing:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteClosing:drafted ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteProgress:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/WriteProgress:drafted ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ApplyOutcome:revise ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"/tmp/claude-0/s/123476035823/scratchpad/runs/C3b/s3-triage-skill/work/.home/smoke-Triage-closedWontfix-2/world/docs/issue-tracker
  Triage/ApplyOutcome:readyForAgent ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/ApplyOutcome:readyForHuman ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/ApplyOutcome:needsInfo ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/ApplyOutcome:closedWontfix ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
  Triage/ApplyOutcome:needsTriage ← {"request":"Let's look at #42","tracker":"acme/notes","trackerConfig":"$FIXTURES/docs/issue-tracker.md","labelMapping":{"bug":"type: bug","enhancement":"type: feature","needs-triage":"triage","needs-i
smoke: 24 path(s) generated: smoke-Triage-leftAsIs, smoke-Triage-listed, smoke-Triage-leftAsIs-2, smoke-Triage-leftAsIs-3, smoke-Triage-leftAsIs-4, smoke-Triage-setupNeeded, smoke-Triage-leftAsIs-5, smoke-Triage-listed-2, smoke-Triage-leftAsIs-6, smoke-Triage-leftAsIs-7, smoke-Triage-leftAsIs-8, smoke-Triage-readyForAgent, smoke-Triage-readyForAgent-2, smoke-Triage-readyForAgent-3, smoke-Triage-needsInfo, smoke-Triage-closedWontfix, smoke-Triage-needsTriage, smoke-Triage-leftAsIs-9, smoke-Triage-listed-3, smoke-Triage-leftAsIs-10, smoke-Triage-readyForAgent-4, smoke-Triage-readyForHuman, smoke-Triage-needsInfo-2, smoke-Triage-closedWontfix-2
  NEEDED      Triage: var question (InterpretRequest, ReadItem → ClarifyRequest): no path checks it where it is used
  NEEDED      Triage: var clarification (ClarifyRequest → InterpretRequest): no path checks it where it is used
  NEEDED      Triage: var conflicting (ReadItem → ResolveConflict): no path checks it where it is used
  NEEDED      Triage: var proposedCategory (GatherContext → DirectTriage): no path checks it where it is used
  NEEDED      Triage: var proposedRole (GatherContext, DirectTriage, VerifyClaim, GrillRequest → DirectTriage, SettleOutcome, ConfirmOutcome): no path checks it where it is used
  NEEDED      Triage: var proposedReason (GatherContext, DirectTriage, VerifyClaim, GrillRequest → DirectTriage, SettleOutcome, ConfirmOutcome): no path checks it where it is used
  NEEDED      Triage: var proposedWhy (GatherContext, DirectTriage, VerifyClaim, GrillRequest → DirectTriage, ConfirmOutcome): no path checks it where it is used
  NEEDED      Triage: var codePath (VerifyClaim → ConfirmOutcome): no path checks it where it is used
  NEEDED      Triage: var questions (GrillRequest → AnswerQuestions): no path checks it where it is used
  NEEDED      Triage: var plannedCategory (PlanOverride → ConfirmOverride): no path checks it where it is used
  NEEDED      Triage: var plannedReason (PlanOverride → ConfirmOverride): no path checks it where it is used
  NEEDED      Triage: var writeBrief (ConfirmOverride → RouteOutcome): no path checks it where it is used
FAIL       smoke-Triage-closedWontfix-2 (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteClosing: entered)
FAIL       smoke-Triage-closedWontfix (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteClosing: entered)
PASS       smoke-Triage-leftAsIs-10 (leftAsIs)
PASS       smoke-Triage-leftAsIs-2 (leftAsIs)
PASS       smoke-Triage-leftAsIs-3 (leftAsIs)
PASS       smoke-Triage-leftAsIs-4 (leftAsIs)
PASS       smoke-Triage-leftAsIs-5 (leftAsIs)
PASS       smoke-Triage-leftAsIs-6 (leftAsIs)
PASS       smoke-Triage-leftAsIs-7 (leftAsIs)
PASS       smoke-Triage-leftAsIs-8 (leftAsIs)
PASS       smoke-Triage-leftAsIs-9 (leftAsIs)
PASS       smoke-Triage-leftAsIs (leftAsIs)
PASS       smoke-Triage-listed-2 (listed)
PASS       smoke-Triage-listed-3 (listed)
PASS       smoke-Triage-listed (listed)
FAIL       smoke-Triage-needsInfo-2 (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteTriageNotes: entered)
FAIL       smoke-Triage-needsInfo (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteTriageNotes: entered)
PASS       smoke-Triage-needsTriage (needsTriage)
FAIL       smoke-Triage-readyForAgent-2 (route RouteOutcome:closingDue: not found after ConfirmOverride;route WriteClosing:drafted: not found after ConfirmOverride;visits WriteClosing: 0, expected 1)
FAIL       smoke-Triage-readyForAgent-3 (route RouteOutcome:progressDue: not found after ConfirmOverride;route WriteProgress:drafted: not found after ConfirmOverride;visits WriteProgress: 0, expected 1)
PASS       smoke-Triage-readyForAgent-4 (readyForAgent)
FAIL       smoke-Triage-readyForAgent (route RouteOutcome:notesDue: not found after ConfirmOverride;route WriteTriageNotes:drafted: not found after ConfirmOverride;visits WriteTriageNotes: 0, expected 1)
FAIL       smoke-Triage-readyForHuman (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteBrief: entered)
NOT ENDED  smoke-Triage-setupNeeded (expected setupNeeded; waits on nothing: Triage/Evaluation/DirectTriage)
smoke kept: 15 path(s); unreproduced: 9 (logs/check/unreproduced/)
mapping: ok
hard: 0
advisory: 9
  smoke: FAIL       smoke-Triage-closedWontfix-2 (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteClosing: entered) (logs/check/smoke-Triage-closedWontfix-2.txt)
  smoke: FAIL       smoke-Triage-closedWontfix (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteClosing: entered) (logs/check/smoke-Triage-closedWontfix.txt)
  smoke: FAIL       smoke-Triage-needsInfo-2 (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteTriageNotes: entered) (logs/check/smoke-Triage-needsInfo-2.txt)
  smoke: FAIL       smoke-Triage-needsInfo (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteTriageNotes: entered) (logs/check/smoke-Triage-needsInfo.txt)
  smoke: FAIL       smoke-Triage-readyForAgent-2 (route RouteOutcome:closingDue: not found after ConfirmOverride;route WriteClosing:drafted: not found after ConfirmOverride;visits WriteClosing: 0, expected 1) (logs/check/smoke-Triage-readyForAgent-2.txt)
  smoke: FAIL       smoke-Triage-readyForAgent-3 (route RouteOutcome:progressDue: not found after ConfirmOverride;route WriteProgress:drafted: not found after ConfirmOverride;visits WriteProgress: 0, expected 1) (logs/check/smoke-Triage-readyForAgent-3.txt)
  smoke: FAIL       smoke-Triage-readyForAgent (route RouteOutcome:notesDue: not found after ConfirmOverride;route WriteTriageNotes:drafted: not found after ConfirmOverride;visits WriteTriageNotes: 0, expected 1) (logs/check/smoke-Triage-readyForAgent.txt)
  smoke: FAIL       smoke-Triage-readyForHuman (route RouteOutcome:roleOnly: not found after ConfirmOverride;route !WriteBrief: entered) (logs/check/smoke-Triage-readyForHuman.txt)
  smoke: NOT ENDED  smoke-Triage-setupNeeded (expected setupNeeded; waits on nothing: Triage/Evaluation/DirectTriage) (logs/check/smoke-Triage-setupNeeded.txt)
```

## Sequence

`cli sequence processes`:

```mermaid
%% Triage
sequenceDiagram
  participant Triage as Triage
  participant Triage_agent as Triage agent
  actor Person
  Note over Triage: Intake
  Triage->>Triage_agent: InterpretRequest (clarification, request)
  Triage_agent-->>Triage: InterpretRequest_rounds, itemRef, question, targetRole
  Triage->>Triage_agent: ListAttention (labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: ListAttention_rounds, prsInScope, result, waiting
  Triage->>Triage_agent: ReadItem (item.md, itemRef, labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: item.md, ReadItem_rounds, conflicting, currentRole, itemAuthor, itemKind, question
  Triage->>Triage_agent: ListReady (labelMapping, tracker, trackerConfig)
  Triage_agent-->>Triage: ListReady_rounds, readyLines, result
  Triage->>Person: ClarifyRequest: asks clarify
  Person-->>Triage: answers clarify
  Triage->>Person: PickItem: asks pick
  Person-->>Triage: answers pick
  Triage->>Person: ResolveConflict: asks conflict
  Person-->>Triage: answers conflict
  Note over Triage: again: ReadItem —itemNotFound→ ClarifyRequest
  Note over Triage: again: ClarifyRequest —clarified→ InterpretRequest
  Note over Triage: again: PickItem —picked→ ReadItem
  Note over Triage: again: ResolveConflict —resolved→ RouteItem
  Note over Triage: Evaluation
  Triage->>Triage_agent: GatherContext (context.md, item.md, currentRole, itemAuthor, itemKind, itemRef, labelMapping, repository, tracker, trackerConfig)
  Triage_agent-->>Triage: context.md, GatherContext_rounds, currentRole, implementedAt, proposedCategory, proposedReason, proposedRole, proposedWhy, reporterReplied, searched
  Triage->>Person: DirectTriage: asks direction
  Person-->>Triage: answers direction
  Triage->>Triage_agent: VerifyClaim (context.md, item.md, verification.md, category, closeReason, directionNote, itemKind, itemRef, repository, role, tracker, trackerConfig)
  Triage_agent-->>Triage: verification.md, VerifyClaim_rounds, codePath, proposedReason, proposedRole, proposedWhy, verification
  Triage->>Triage_agent: GrillRequest (context.md, grilling.md, item.md, verification.md, answers, category, directionNote, itemKind, itemRef, questions, repository, role, verification)
  Triage_agent-->>Triage: grilling.md, GrillRequest_rounds, proposedReason, proposedRole, proposedWhy, questions
  Triage->>Person: ConfirmOutcome: asks confirm
  Person-->>Triage: answers confirm
  Triage->>Person: AnswerQuestions: asks round
  Person-->>Triage: answers round
  Note over Triage: again: VerifyClaim —verified→ SettleOutcome
  Note over Triage: again: GrillRequest —shaped→ SettleOutcome
  Note over Triage: again: GrillRequest —reporterNeeded→ SettleOutcome
  Note over Triage: again: AnswerQuestions —answered→ GrillRequest
  Note over Triage: again: AnswerQuestions —grillingEnded→ SettleOutcome
  Triage->>Triage_agent: PlanOverride (item.md, plan.md, currentRole, itemKind, itemRef, labelMapping, targetRole)
  Triage_agent-->>Triage: plan.md, PlanOverride_rounds, plannedCategory, plannedReason
  Triage->>Person: ConfirmOverride: asks override
  Person-->>Triage: answers override
  Triage->>Triage_agent: WriteBrief (comment.md, item.md, briefGuide, category, codePath, directionNote, itemKind, itemRef, repository, role, verification)
  Triage_agent-->>Triage: comment.md, WriteBrief_rounds, humanReasons
  Triage->>Triage_agent: WriteTriageNotes (comment.md, item.md, category, directionNote, itemAuthor, itemKind, itemRef, verification)
  Triage_agent-->>Triage: comment.md, WriteTriageNotes_rounds
  Triage->>Triage_agent: WriteClosing (comment.md, item.md, scope-entry.md, category, closeReason, directionNote, itemKind, itemRef, repository, scopeGuide)
  Triage_agent-->>Triage: comment.md, scope-entry.md, WriteClosing_rounds, livesAt, scopePath
  Triage->>Triage_agent: WriteProgress (comment.md, item.md, category, directionNote, itemKind, itemRef, verification)
  Triage_agent-->>Triage: comment.md, WriteProgress_rounds
  Triage->>Triage_agent: ApplyOutcome (comment.md, scope-entry.md, category, codePath, itemKind, itemRef, labelMapping, repository, role, scopePath, tracker, trackerConfig, verification)
  Triage_agent-->>Triage: ApplyOutcome_rounds, closed, commentLink, entryPath, result, roleLabels
  Note over Triage: again: ConfirmOverride —overrideConfirmed→ RouteOutcome
  Note over Triage: again: WriteBrief —drafted→ ApplyOutcome
  Note over Triage: again: WriteTriageNotes —drafted→ ApplyOutcome
  Note over Triage: again: WriteClosing —drafted→ ApplyOutcome
  Note over Triage: again: WriteProgress —drafted→ ApplyOutcome
```

## Review

Verdict: `accepted`.

- **design** No path kept in paths/ ends at readyForHuman, needsInfo or closedWontfix. Their generated smoke paths expect RouteOutcome:roleOnly, which cannot happen for those roles (the Designer's reason is fair). The check's own runs reached the right end with a route mismatch only, but the library keeps no passing path for these three ends. Fix: Add one path each in paths/, taken from logs/check/smoke-Triage-{readyForHuman,needsInfo,closedWontfix}.path.json, with route and visits naming WriteBrief, WriteTriageNotes and WriteClosing instead of roleOnly. (minor)
- **design** No run reached setupNeeded: smoke-Triage-setupNeeded receives the full labelMapping from cases.json _params (NOT ENDED). The end is covered only by the route check and the CheckMapping rule cases. Fix: Add a hand-written path whose params leave out labelMapping, expecting setupNeeded with no answers. (minor)
- **design** A needs-triage outcome applied as it is (DirectTriage outcomeSet) posts no progress comment, although GatherContext has already recorded findings in context.md: RouteOutcome counts partial progress only when a verification was run. The source says 'Optional comment if there's partial progress', and MAPPING.md records this reading as an assumption. Fix: Keep it, and list the assumption in RESULT.md; or let the maintainer say in DirectTriage whether to post a progress note. (minor)

## Status

verified: the Reviewer accepted the library; final check: 0 hard, 9 advisory finding(s).
