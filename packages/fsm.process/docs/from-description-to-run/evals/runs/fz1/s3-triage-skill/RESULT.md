# RESULT

The triage skill is one process, `Triage`. All 42 scripted paths reached the end they expect (`verified` is true, and `model/verify.json` lists no failing path). No real agent has run it, and no scripted path calls the fake `gh`, so nothing here shows yet that the tracker is changed correctly.

Three points need the maintainer's eye:

- **Q12 is open.** An override to needs-info or ready-for-human applies only the role, with no comment.
- **Grilling has a cap the answer did not ask for.** Q1 says "No fixed cap", but the process stops after `maxRounds`, 20 by default, and goes on with the last direction given. That can post an agent brief for a request that is not in shape, as in path `grill-bound`. A higher `maxRounds` moves the cap.
- **The final check trusts the agent's record.** `ApplyOutcome` is checked on `applied.json`, which the agent writes after reading the item back; no code reads the tracker itself.

## The check

`out/logs/check/summary.txt`, written before `MAPPING.md` existed. Its first lines say so; `MAPPING.md` now passes its lint (`logs/mapping.txt`).

```
MAPPING.md: missing or empty
MAPPING.md lacks: Triage/Triage Triage/CheckSetup Triage/setupComplete Triage/setupIncomplete Triage/failed Triage/revise Triage/checkFailed Triage/InterpretRequest Triage/interpreted Triage/RouteRequest Triage/listRequested Triage/itemRequested Triage/unclear Triage/ClarifyRequest Triage/listChosen Triage/itemNamed Triage/declined Triage/unusable Triage/ShowList Triage/QueryTracker Triage/queried Triage/PresentList Triage/attentionPresented Triage/roleListPresented Triage/emptyPresented Triage/PickItem Triage/picked Triage/Listed Triage/listed Triage/FetchItem Triage/fetched Triage/CheckRoles Triage/conflicting Triage/clearForTriage Triage/clearForOverride Triage/SettleConflict Triage/settledForTriage Triage/settledForOverride Triage/Evaluate Triage/CheckPriorNotes Triage/notesFound Triage/noNotes Triage/ReviewPriorNotes Triage/pictureUpdated Triage/GatherContext Triage/gathered Triage/Recommend Triage/recommended Triage/GiveDirection Triage/directedWithVerification Triage/directedWithoutVerification Triage/VerifyClaim Triage/reported Triage/CheckVerification Triage/unconfirmed Triage/confirmedUnshaped Triage/confirmedInShape Triage/RedirectAfterVerification Triage/directedWithGrilling Triage/directedWithoutGrilling Triage/Grill Triage/AskRound Triage/asked Triage/AnswerRound Triage/answered Triage/RecordRound Triage/recordedUnshaped Triage/recordedInShape Triage/roundsExhausted Triage/Directed Triage/outcomeDirected Triage/Override Triage/AssessOverride Triage/assessed Triage/CheckOverrideQuestions Triage/questionsOpen Triage/noQuestions Triage/AnswerOverrideQuestions Triage/transitionRefused Triage/AnnounceChanges Triage/closeAnnounced Triage/briefAnnounced Triage/roleChangeAnnounced Triage/PrepareOutcome Triage/ChooseOutcome Triage/agentDirected Triage/humanDirected Triage/infoDirected Triage/wontfixDirected Triage/triageDirected Triage/WriteAgentBrief Triage/written Triage/WriteHumanBrief Triage/WriteTriageNotes Triage/ChooseWontfixReason Triage/alreadyImplemented Triage/bugRejected Triage/enhancementRejected Triage/PointToImplementation Triage/ExplainRejection Triage/RecordRejection Triage/recorded Triage/CheckProgress Triage/progressFound Triage/noProgress Triage/WriteProgress Triage/OutcomePrepared Triage/prepared Triage/ApplyOutcome Triage/agentRoleApplied Triage/humanRoleApplied Triage/infoRoleApplied Triage/closedAsWontfix Triage/triageRoleApplied Triage/ReadyForAgent Triage/readyForAgent Triage/ReadyForHuman Triage/readyForHuman Triage/NeedsInfo Triage/needsInfo Triage/Wontfix Triage/wontfix Triage/NeedsTriage Triage/needsTriage Triage/SetupMissing Triage/setupMissing Triage/Stopped Triage/stopped
MAPPING.md Goals: `Triage` can end on `checkFailed`, `failed`, `timedOut`, `listed`, `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`, `setupMissing`, `stopped`, which Goals does not name: name each, backticked, beside the outcome fact true there (SKILL step 3)
PASS       agent-brief (readyForAgent)
PASS       answers-decline (stopped)
PASS       apply-bounced (checkFailed)
PASS       clarify-decline (stopped)
PASS       clarify-item (wontfix)
PASS       clarify-list (listed)
PASS       conflict-override (readyForAgent)
PASS       conflict-triage (needsTriage)
PASS       direction-decline (stopped)
PASS       empty-list (listed)
PASS       grill-bound (readyForAgent)
PASS       grill-exit (needsInfo)
PASS       grill-twice (readyForAgent)
PASS       missing-item (failed)
PASS       missing-repository (failed)
PASS       missing-tracker (failed)
PASS       needs-info (needsInfo)
PASS       needs-triage-progress (needsTriage)
PASS       needs-triage (needsTriage)
PASS       override-brief (readyForAgent)
PASS       override-decline (stopped)
PASS       override-human (readyForHuman)
PASS       override-info (needsInfo)
PASS       override-no-brief (readyForAgent)
PASS       override-no-category (needsTriage)
PASS       override-refused (stopped)
PASS       override-unusual (needsTriage)
PASS       override-wontfix-asked (wontfix)
PASS       override-wontfix (wontfix)
PASS       pick-decline (listed)
PASS       pr-human (readyForHuman)
PASS       redirect-decline (stopped)
PASS       reply-bound (wontfix)
PASS       reply-exit (readyForAgent)
PASS       reply-twice (needsInfo)
PASS       role-list (listed)
PASS       settle-decline (stopped)
PASS       setup-missing (setupMissing)
PASS       setup-no-labels (setupMissing)
PASS       wontfix-bug (wontfix)
PASS       wontfix-enhancement (wontfix)
PASS       wontfix-implemented (wontfix)
```

A second run of every path on a copy of the work folder, made for this report, gave the same 42 PASS lines. `logs/validate.txt` is older: it lists prompts and triggers that were missing when the chart was drafted, and that now exist; the second run printed `validate: ok; build: ok`.

## Paths

| path | what happens | end |
| --- | --- | --- |
| `agent-brief` | triage of a bug, confirmed, brief posted | `readyForAgent` |
| `answers-decline` | the maintainer leaves the second grilling round | `stopped` |
| `apply-bounced` | the tracker puts the old labels back; the record fails twice | `checkFailed` |
| `clarify-decline` | unclear request, form declined | `stopped` |
| `clarify-item` | unclear request, then an item, already implemented | `wontfix` |
| `clarify-list` | unclear request, an unusable answer, then a list by role | `listed` |
| `conflict-override` | conflicting roles settled, then an override without a brief | `readyForAgent` |
| `conflict-triage` | conflicting roles settled, then triage | `needsTriage` |
| `direction-decline` | a collaborator's PR named, direction declined | `stopped` |
| `empty-list` | attention list with nothing in it | `listed` |
| `grill-bound` | grilling stops at `maxRounds` 3, not in shape | `readyForAgent` |
| `grill-exit` | unconfirmed bug, two rounds, then triage notes | `needsInfo` |
| `grill-twice` | three rounds and one blank answer, in shape | `readyForAgent` |
| `missing-item` | the item does not exist | `failed` |
| `missing-repository` | the repository does not exist | `failed` |
| `missing-tracker` | the tracker does not exist | `failed` |
| `needs-info` | not enough detail, triage notes | `needsInfo` |
| `needs-triage-progress` | a PR's claim failed, progress comment | `needsTriage` |
| `needs-triage` | no verification, no comment | `needsTriage` |
| `override-brief` | override with a brief | `readyForAgent` |
| `override-decline` | the override's questions declined | `stopped` |
| `override-human` | override, nothing to ask | `readyForHuman` |
| `override-info` | override, nothing to ask | `needsInfo` |
| `override-no-brief` | override, brief refused | `readyForAgent` |
| `override-no-category` | override, proposed category refused | `needsTriage` |
| `override-refused` | unusual transition refused | `stopped` |
| `override-unusual` | unusual transition accepted | `needsTriage` |
| `override-wontfix-asked` | the reason was missing and is asked | `wontfix` |
| `override-wontfix` | the reason was in the request | `wontfix` |
| `pick-decline` | attention list, nothing picked | `listed` |
| `pr-human` | a PR, confirmed, human brief | `readyForHuman` |
| `redirect-decline` | claim failed, direction declined | `stopped` |
| `reply-bound` | item with several earlier notes, closed | `wontfix` |
| `reply-exit` | picked from the list, the reporter had replied, brief | `readyForAgent` |
| `reply-twice` | prior notes, new triage notes | `needsInfo` |
| `role-list` | items ready for agents | `listed` |
| `settle-decline` | conflicting roles not settled | `stopped` |
| `setup-missing` | no config and no mapping | `setupMissing` |
| `setup-no-labels` | no label mapping | `setupMissing` |
| `wontfix-bug` | rejected bug | `wontfix` |
| `wontfix-enhancement` | rejected enhancement, recorded | `wontfix` |
| `wontfix-implemented` | already implemented | `wontfix` |

## Questions

The question texts of the answered rows are reworded from their answers: the model keeps only the open question's own text. `I…` numbers are items of the model's inventory.

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| cast:who-answers-grilling | Who answers the grilling questions, the maintainer or the reporter? | The maintainer, in the session. Grilling happens after step 2's "Wait for direction" with the maintainer and uses the grilling skill interactively; the reporter is reached only through needs-info triage notes on the tracker ("What we still need from you (@reporter)"). | fact | expert |
| data:adr-folder | In which folder are the ADRs? | Practice, not text: wherever the repository's domain docs put them (the domain-modeling skill / repo conventions, commonly docs/adr/). Triage does not fix the folder; it finds existing ADRs in the area while exploring the codebase and follows the same location when writing new ones. | fact | expert |
| data:override-confirmation | Does "Confirm what you're about to do" wait for the maintainer's approval? | Announce, then act, without waiting for approval: the text says "trust them and apply the role directly. Confirm what you're about to do (role changes, comment, close), then act." Confirm here means state the changes; only an unusual transition ("flag transitions that look unusual and ask before proceeding") waits for an answer. | fact | expert |
| data:override-brief-content | On an override with a brief, who supplies the brief's content? | The agent writes it, gathering context from the issue and the codebase per AGENT-BRIEF.md, and the maintainer may add or correct; this matches how briefs are written everywhere else in the skill. | assume | expert |
| Q-tracker | Which issue tracker is it, and how is it reached? | Whatever the issue-tracker config names; for this run assume GitHub Issues/PRs reached with the gh CLI. | assume | expert |
| Q-tracker-config | Where do the issue-tracker config and the label mapping come from? | They are provided by the repo's setup ("The mapping should have been provided to you"), from /setup-matt-pocock-skills, typically in the repo's agent docs (e.g. docs/agents/issue-tracker.md and triage-labels.md). Treat them as run inputs; if absent, stop and tell the user to run /setup-matt-pocock-skills, as the text says. | assume | expert |
| Q-reference-docs | Where are AGENT-BRIEF.md and OUT-OF-SCOPE.md, and what if they are missing? | They sit beside SKILL.md in the skill folder and should be packaged with the run; if unavailable, write briefs with a standard structure (problem, context/code paths, acceptance criteria, verification) and out-of-scope entries as one markdown file per rejected idea in .out-of-scope/ with the reason. | assume | expert |
| Q-repo-writes | Are the files written in the repository committed? | Leave them as working-tree changes (uncommitted) and report them to the maintainer; triage itself says nothing about committing, and the maintainer decides how they land. The tracker comment for a rejected enhancement links to the out-of-scope file's path. | assume | expert |
| Q-adr-location | Where do the glossary and the ADRs go? | Use the repo's existing locations as found (domain-modeling skill conventions); default GLOSSARY.md at the root and docs/adr/ if nothing exists. | assume | expert |
| Q-skills | Are the grilling and domain-modeling skills installed where the agent runs? | Installed: the text says "call the Skill tool twice, for 'grilling' and 'domain-modeling'", which presumes they are available where the agent runs. No packaging needed. | fact | expert |
| Q-post-issue | Does any flow post a new issue? | Not as part of the described flows: every outcome comments on, labels or closes the existing issue/PR. The disclaimer rule mentions "comment or issue posted" only to cover any issue that might be posted; do not add a step that creates issues. | fact | expert |
| Q1 | How many grilling rounds at most, and what then? | No fixed cap: rounds continue until the maintainer considers the request in shape or stops. If questions remain that only the reporter can answer, the outcome is needs-info with everything established captured under "established so far"; otherwise the maintainer picks the state. | assume | expert |
| Q2 | How often may an item go between needs-info and needs-triage, and what if the reporter never replies? | No limit in triage; each reporter reply sends it back to needs-triage. A reporter who never replies leaves it in needs-info; it simply doesn't show in the attention bucket (which needs reporter activity). Closing stale needs-info items as wontfix is the maintainer's call, not automatic. | assume | expert |
| Q3 | Who decides after a verification that failed or lacked detail? | The maintainer. The agent reports the outcome ("failed, or insufficient detail (a strong needs-info signal)") and recommends; the maintainer directs, as in step 2's "Wait for direction" and "The maintainer can override at any time". | fact | expert |
| Q4 | How is an enhancement's claim verified? | Practice, not text: there is nothing to reproduce; verification for an enhancement is the redundancy check from step 1 (confirm it is not already implemented) and checking the request's premises against the code (the code paths it would touch exist and behave as described). Report it as confirmed or insufficient detail. | fact | expert |
| Q5 | Is the claim verified also when the direction is wontfix or needs-triage? | No. Verification serves the brief and the needs-info decision; for wontfix (already implemented, or rejected) and needs-triage it is skipped unless the maintainer asks for it, since its purpose is a stronger agent brief. | assume | expert |
| Q6 | Does an override wait for an approval of the announced changes? | Same as data:override-confirmation: announce the changes, then act ("trust them and apply the role directly"); wait for an answer only when the transition looks unusual or state roles conflict. | fact | expert |
| Q7 | What does "What's ready for agents to pick up?" show? | Practice, not text: a list of open issues/PRs carrying the ready-for-agent state, oldest first, tagged [PR]/[issue] when PRs are in scope, with counts and a one-line summary each, mirroring the attention view. Read-only; nothing is changed. | fact | expert |
| gap:conflict:I45+I46+I127 | Trust the override directly, or ask first? | The more specific rule wins: a transition that looks unusual is flagged and asked about first ("flag transitions that look unusual and ask before proceeding"); all other overrides are applied on trust. | fact | expert |
| gap:conflict:I127+I128 | Apply directly, or confirm first? | Both hold: "directly" means without gathering context, verification or grilling ("Skip grilling"); the agent states the changes it will make, then acts. | fact | expert |
| gap:conflict:I77+I80+I83 | Is an already-implemented request a wontfix at once, or after the direction? | Step 2 governs: the already-implemented finding is reported with a wontfix recommendation, and step 5's already-implemented wontfix is applied once the maintainer directs ("Wait for direction"). Verification and grilling are skipped on that path. | fact | expert |
| gap:conflict:I104+I105+I132+I133 | Does ready-for-agent always post a brief, or ask whether to? | The override rule wins for overrides: ask whether they want a brief; if yes, post it; if no, only apply the role. In the normal triage flow ready-for-agent always posts a brief. | fact | expert |
| Q8 | Is needs-triage applied to an unlabeled item when triage starts? | Nothing goes on the tracker until the maintainer has given direction. Step 2 says "Recommend... Wait for direction." and step 5 applies the outcome. The text puts no label write before the recommendation, so the only role applied is the final one the maintainer directs. That final role can be needs-triage itself ("needs-triage: apply the role"). "an unlabeled issue normally goes to needs-triage first" describes the usual lifecycle path. It is not a separate write when triage starts. | assume | expert |
| Q9 | An override to wontfix gives no reason: which comment is posted? | Ask the maintainer which reason applies (already implemented, rejected bug, rejected enhancement) before closing. The override rule says "Confirm what you're about to do (role changes, comment, close), then act", and step 5 makes the comment depend on *why*. That confirmation is the natural point to ask. One question is cheaper than writing to .out-of-scope/ by mistake or giving a wrong explanation. | assume | expert |
| Q10 | An override on an item without a category: is a category set too? | Yes. Propose a category (bug or enhancement) and include it in the confirmation before acting, as one of the role changes. The text says "Every triaged issue should carry exactly one category role and one state role". The override only spares the evaluation ("Skip grilling"), not that invariant. If the maintainer declines, apply only the state. | assume | expert |
| Q11 | What about a request that fits none of the four examples? | Practice and text both apply. The four are examples ("Interpret the request and act. Examples:"), not a closed list. Map the request to the nearest route. For example, "what's ready for humans" works like the ready-for-agent list for another state. If it fits no triage action, or it is ambiguous, ask the maintainer to clarify and do nothing on the tracker. | fact | expert |

Left open:

- **Q12**: When the maintainer overrides an item directly to needs-info or ready-for-human, is the comment of step 5 (triage notes, or the brief saying why it can't be delegated) also posted, or only the role applied? The source asks about a brief only for ready-for-agent. Assumed: only the role is applied, with no comment.

## Assumptions

From the answers marked `assume`:

| id | assumed | reason |
| --- | --- | --- |
| data:override-brief-content | the agent writes the override's brief, the maintainer may add to it | briefs are written that way everywhere else in the source |
| Q-tracker | GitHub, with the `gh` CLI | the source leaves the tracker to its config |
| Q-tracker-config | `docs/agents/issue-tracker.md` and `triage-labels.md`, as parameters | the source says only that the mapping is provided |
| Q-reference-docs | the two guides are given by parameters; without them, a standard structure | the source links them without their text |
| Q-repo-writes | repository files stay uncommitted and are reported | the source says nothing about committing |
| Q-adr-location | the locations found, else `GLOSSARY.md` and `docs/adr/` | the source names no ADR folder |
| Q1 | rounds go on until the maintainer says the request is in shape | the source gives no number |
| Q2 | no limit on returns from needs-info, no automatic close | the source gives none |
| Q5 | wontfix and needs-triage skip verification unless it is asked for | its stated purpose is a stronger brief |
| Q8 | no label is written before the direction | "Wait for direction" comes before "Apply the outcome" |
| Q9 | a wontfix override without a reason asks for it | the comment depends on *why* |
| Q10 | an override also proposes a missing category | "exactly one category role and one state role" |

Set by the process itself, with no answer behind them: `maxRounds` 20 (a loop needs a stop), 20 minutes per agent state, and three tries per check (two for `ApplyOutcome`, so that a retry does not post twice).

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| GitHub Issues and PRs, by `gh` | `fixtures/bin/gh`: two repositories, a call log, and #61, whose labels an automation puts back |
| tracker config and label mapping | `docs/agents/` in five repositories: complete with PRs, complete without PRs, tracker gone, no labels, nothing |
| the codebase and its origin | `fixtures/repos/main`, made a git repository by `fixtures/setup.sh`, with PR heads on a bare origin |
| `GLOSSARY.md`, ADRs, `.out-of-scope/` | one of each in `fixtures/repos/main`, none in `plain` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `fixtures/docs/` |
| grilling and domain-modeling skills | two stub skills in `fixtures/repos/main/.claude/skills/` |
| `/setup-matt-pocock-skills` | none: the run only names it |

## Ambiguities and decisions

| ambiguity | decision |
| --- | --- |
| an override is trusted, or an unusual one is asked about | ask only when the transition is unusual, or something is missing |
| which transitions are unusual | every move the source does not list, such as unlabeled to ready-for-agent, or any move out of ready-for-agent, ready-for-human or wontfix; also a listed move that something on the item speaks against |
| "Confirm what you're about to do" | announce, then act without waiting |
| already implemented is a wontfix, or waits | recommended as wontfix, applied after the direction |
| ready-for-agent always has a brief, or asks | always in the normal flow, asked on an override |
| waiting for the reporter | the run ends on `needsInfo`; a later run reads the reply |
| "needs-triage first" for an unlabeled item | the usual path, not a write of its own |
| a declined form, which the source does not mention | the run ends on `stopped`, with the tracker unchanged; declining to pick from a list ends on `listed` |

## Untested

- **Every agent state with a real agent.** The 20 states with a prompt were played by stand-ins in `processes/Triage/scripted/`, which read a copy of the fakes and fixed judgments. The quality of briefs, recommendations and questions is not tested.
- **The tracker calls.** In the second run the fake's call log stayed empty on every path. The paths' checks that nothing was commented, edited or closed therefore hold trivially, and posting, labelling, closing, the `gh` queries and the PR checkout never ran.
- **Files in the repository.** No path compares `GLOSSARY.md`, the ADRs or `.out-of-scope/` before and after; only the run's own records of them are checked.
- **`timedOut`**, from any state.
- **`checkFailed`** from any state but `ApplyOutcome`.
- **`failed`** from any state but `CheckSetup`, `QueryTracker` and `FetchItem`; so a failure in the middle of `ApplyOutcome`, with the tracker partly changed, is untested.
- **`revise`** of `FetchItem`, `AskRound` and `RecordRound`. A slip is set up for `FetchItem` on #48, but it triggers no `revise`.
- **The default of 20 rounds.** The cap is tested with `maxRounds` 3.
- **Runs in sequence.** The return from needs-info is tested on items that already carry earlier notes, not by running the process again on the same item.

## Next step

A run with the real agent, on paths named `real-<path>`. None exists yet: write one from a scripted path, with checks that do not depend on a stand-in's words, then

```sh
check.sh <work> claude real-<path>
```

Start with one path per kind of write: a brief (`agent-brief`), triage notes after grilling (`grill-exit`), a recorded rejection (`wontfix-enhancement`), a PR (`pr-human`) and an override (`override-brief`). In these runs the fake's call log shows whether the comment comes before the close and nothing is written before the direction.
