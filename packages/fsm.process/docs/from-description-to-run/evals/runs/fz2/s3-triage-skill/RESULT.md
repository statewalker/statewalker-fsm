# RESULT

The `/triage` skill is now one process, `Triage`. All 50 scripted paths passed (`verified` is true). No real agent has run it yet, and the scripted runs changed no tracker or repository.

## Check

`out/logs/check/summary.txt`, its path lines:

```
PASS       already-implemented (wontfix)
PASS       attention-declined (listed)
PASS       attention-empty (listed)
PASS       attention-no-prs (listed)
PASS       attention-not-listed (wontfix)
PASS       attention-pick (readyForAgent)
PASS       brief-declined (stopped)
PASS       bug-confirmed (readyForAgent)
PASS       close-refused (checkFailed)
PASS       conflict-declined (stopped)
PASS       conflict-not-carried (readyForAgent)
PASS       conflict-override (readyForAgent)
PASS       direction-declined (stopped)
PASS       grill-ended-needs-info (infoRequested)
PASS       grill-one-round (readyForAgent)
PASS       grill-same-question (keptInTriage)
PASS       grill-two-rounds (readyForAgent)
PASS       grilling-declined (stopped)
PASS       implemented-overruled (readyForHuman)
PASS       insufficient-detail (infoRequested)
PASS       no-reply-yet (stopped)
PASS       override-declined (stopped)
PASS       override-grilled (readyForAgent)
PASS       override-rejected (stopped)
PASS       override-to-human (readyForHuman)
PASS       override-to-triage (keptInTriage)
PASS       override-unusual (infoRequested)
PASS       override-with-brief (readyForAgent)
PASS       override-without-brief (readyForAgent)
PASS       override-wontfix-comment (wontfix)
PASS       pr-of-collaborator (readyForAgent)
PASS       pr-refuted (infoRequested)
PASS       pr-to-merge (readyForHuman)
PASS       ready-list-empty (listed)
PASS       ready-list (listed)
PASS       redirect-declined (stopped)
PASS       refuted-go-on (keptInTriage)
PASS       reject-bug (wontfix)
PASS       reject-enhancement (wontfix)
PASS       rephrase-declined (stopped)
PASS       rephrase-once (listed)
PASS       rephrase-repeat (listed)
PASS       rephrase-twice (listed)
PASS       reply-asks-more (infoRequested)
PASS       reply-same-question (infoRequested)
PASS       reply-settles (readyForAgent)
PASS       repository-missing (failed)
PASS       setup-file-missing (setupNeeded)
PASS       setup-missing (setupNeeded)
PASS       unusual-declined (stopped)
```

- The summary opens with warnings that `MAPPING.md` is missing: it was written before this file existed. The lint now prints `MAPPING.md: ok` (`out/logs/mapping.txt`).
- `out/logs/validate.txt` is out of date: it lists missing triggers, from before the code was built. While writing this report I repeated the full check on a copy, with `MAPPING.md` in place: validation, the build and all 50 paths passed, with no lint line.

## Paths

| path | request | events the path file checks | end |
| --- | --- | --- | --- |
| `already-implemented` | Let's look at #43 | CheckImplemented implemented, CloseImplemented closed | `wontfix` |
| `attention-declined` | Show me anything that needs my attention | PickItem declined | `listed` |
| `attention-empty` | Show me anything that needs my attention | ListAttention nothingFound | `listed` |
| `attention-no-prs` | Show me anything that needs my attention | PickItem declined | `listed` |
| `attention-not-listed` | Show me anything that needs my attention | PickItem notListed, PickItem notListed, PickItem picked, CloseImplemented closed | `wontfix` |
| `attention-pick` | Show me anything that needs my attention | PickItem picked, PostAgentBrief posted | `readyForAgent` |
| `brief-declined` | Move #60 to ready-for-agent | AskBrief declined | `stopped` |
| `bug-confirmed` | Let's look at #42 | ReproduceBug verified, CheckVerification confirmed, CheckShape inShape, PostAgentBrief posted | `readyForAgent` |
| `close-refused` | Let's look at #57 | CloseImplemented revise, CloseImplemented revise, CloseImplemented checkFailed | `checkFailed` |
| `conflict-declined` | Let's look at #50 | SettleStateRole declined | `stopped` |
| `conflict-not-carried` | Let's look at #50 | CheckStateRoles conflicting, SettleStateRole notCarried, SettleStateRole notCarried, SettleStateRole settledForTriage, PostAgentBrief posted | `readyForAgent` |
| `conflict-override` | Move #50 to ready-for-agent | SettleStateRole settledForOverride, AskUnusual confirmed, AskBrief briefWaived, ApplyOverride readyForAgent | `readyForAgent` |
| `direction-declined` | Let's look at #42 | Direct declined | `stopped` |
| `grill-ended-needs-info` | Let's look at #59 | AnswerRound grillingEnded, PostTriageNotes posted | `infoRequested` |
| `grill-one-round` | Let's look at #47 | CheckShape questionsOpen, GrillRound questionsOpen, AnswerRound answered, GrillRound inShape, PostAgentBrief posted | `readyForAgent` |
| `grill-same-question` | Let's look at #47 | AnswerRound answered, AnswerRound answered, AnswerRound grillingEnded, KeepInTriage kept | `keptInTriage` |
| `grill-two-rounds` | Let's look at #59 | AnswerRound answered, GrillRound questionsOpen, AnswerRound answered, GrillRound inShape | `readyForAgent` |
| `grilling-declined` | Let's look at #47 | AnswerRound declined | `stopped` |
| `implemented-overruled` | Let's look at #43 | CheckImplemented notImplemented, ChooseVerification enhancementIssue, PostHumanBrief posted | `readyForHuman` |
| `insufficient-detail` | Let's look at #45 | CheckVerification insufficient, RedirectClaim outcomeDirected, PostTriageNotes posted | `infoRequested` |
| `no-reply-yet` | Let's look at #61 | ResumeNotes resumed, Direct declined | `stopped` |
| `override-declined` | Move #60 to ready-for-human | ConfirmOverride declined | `stopped` |
| `override-grilled` | Move #55 to ready-for-agent | CheckBriefNeeded briefNotNeeded, ApplyOverride readyForAgent | `readyForAgent` |
| `override-rejected` | Move #60 to ready-for-human | ConfirmOverride declined | `stopped` |
| `override-to-human` | Move #42 to ready-for-human | ApplyOverride readyForHuman | `readyForHuman` |
| `override-to-triage` | Move #61 back to needs-triage | CheckTransition usual, ApplyOverride needsTriage | `keptInTriage` |
| `override-unusual` | Move #54 to needs-info | CheckTransition unusual, AskUnusual confirmed, ApplyOverride needsInfo | `infoRequested` |
| `override-with-brief` | Move #60 to ready-for-agent | ConfirmOverride confirmed, AskBrief briefWanted, PostAgentBrief posted | `readyForAgent` |
| `override-without-brief` | Move #42 to ready-for-agent | CheckTransition usual, AskBrief briefWaived, ApplyOverride readyForAgent | `readyForAgent` |
| `override-wontfix-comment` | Move #44 to wontfix, with the comment: We only ship the command-line tool. | ConfirmOverride confirmed, ApplyOverride wontfix | `wontfix` |
| `pr-of-collaborator` | Let's look at PR #52 | ChooseVerification pullRequest, ConfirmDiff verified, PostAgentBrief posted | `readyForAgent` |
| `pr-refuted` | Let's look at #53 | ConfirmDiff verified, CheckVerification refuted, RedirectClaim outcomeDirected, PostTriageNotes posted | `infoRequested` |
| `pr-to-merge` | Let's look at #51 | ChooseVerification pullRequest, ConfirmDiff verified, CheckVerification confirmed, PostHumanBrief posted | `readyForHuman` |
| `ready-list-empty` | What's ready for agents to pick up? | ListReady listed | `listed` |
| `ready-list` | What's ready for agents to pick up? | RouteRequest readyList, ListReady listed | `listed` |
| `redirect-declined` | Let's look at #45 | RedirectClaim declined | `stopped` |
| `refuted-go-on` | Let's look at #46 | RedirectClaim evaluationContinued, CheckShape inShape, KeepInTriage kept | `keptInTriage` |
| `reject-bug` | Let's look at #46 | CheckVerification refuted, RedirectClaim outcomeDirected, RejectBug closed | `wontfix` |
| `reject-enhancement` | Let's look at #44 | ChooseVerification enhancementIssue, RejectEnhancement closed | `wontfix` |
| `rephrase-declined` | Do the usual. | AskRephrase declined | `stopped` |
| `rephrase-once` | Do the usual. | AskRephrase rephrased, ListReady listed | `listed` |
| `rephrase-repeat` | Do the usual. | RouteRequest unclear, RouteRequest unclear, RouteRequest unclear, RouteRequest readyList | `listed` |
| `rephrase-twice` | Do the usual. | AskRephrase rephrased, AskRephrase rephrased | `listed` |
| `reply-asks-more` | Let's look at #56 | ResumeNotes resumed, RedirectClaim outcomeDirected, PostTriageNotes posted | `infoRequested` |
| `reply-same-question` | Let's look at #49 | ResumeNotes resumed, RedirectClaim outcomeDirected, PostTriageNotes posted | `infoRequested` |
| `reply-settles` | Let's look at #48 | CheckPriorNotes notesFound, ResumeNotes resumed, CheckVerification confirmed, PostAgentBrief posted | `readyForAgent` |
| `repository-missing` | Let's look at #42 | ReadConfig failed | `failed` |
| `setup-file-missing` | Let's look at #42 | CheckMapping unmapped | `setupNeeded` |
| `setup-missing` | Show me anything that needs my attention | CheckMapping unmapped, TellSetup told | `setupNeeded` |
| `unusual-declined` | Move #54 to needs-info | AskUnusual declined | `stopped` |

## Questions

The model keeps each question's id and answer, not its wording. The questions below are reworded from those two.

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-answers-grilling` | Who answers the grilling questions? | maintainer. The text runs triage as a session with the maintainer ("Wait for direction"). The reporter is only asked through the needs-info notes, which record "everything resolved during grilling" separately from "What we still need from you (@reporter)". | fact | expert |
| `cast:who-writes-override-brief` | Who writes the agent brief in a quick override? | triage agent. The skill's own description says it will "write agent-ready briefs", and step 5 has the agent "post an agent brief comment". The maintainer only says yes or no to having one; on a no, just apply the role. | fact | expert |
| `data:adr-location` | Where are the ADRs? | The docs/adr/ folder in the project's repository. The text names no place; this is common practice, not text. If the project's own docs point to another folder, use that one; if there are no ADRs, carry on without them. | assume | expert |
| `outside-tracker-access` | Which tracker, and how is it reached? | any tracker: the tracker config names the tool and the commands. The text stays tracker-neutral and defers to the config ("per the tracker config", "The actual label strings used in the issue tracker may differ"). GitHub with gh is the usual case and an acceptable default if the config names no tool. | assume | expert |
| `outside-config-location` | Where are the tracker config and the label mapping? | files in the project's repository, at a path you give. Short Markdown files are enough: one for the tracker (how to reach it, whether external PRs are in scope, who counts as external) and one mapping role names to label strings. The text only says the mapping "should have been provided to you"; if it is missing, "tell the user to run `/setup-matt-pocock-skills`". | assume | expert |
| `outside-reference-docs` | Are AGENT-BRIEF.md and OUT-OF-SCOPE.md supplied, or read from a path? | no: the run reads them from a path given as a parameter. The text links both files by relative path, so they belong in the skill's own folder, and that folder is the path to give. I do not have their contents here, so do not treat them as supplied by this answer. | assume | expert |
| `outside-grilling-skills` | Are the grilling and domain-modeling skills installed? | installed: the agent calls them. The text says "call the Skill tool twice, for "grilling" and "domain-modeling"". | fact | expert |
| `outside-repository-writes` | How do the files triage writes reach the repository? | commit and push to the default branch. The text is silent, but a rejected enhancement must "link to it from a comment", and that link only works for the reporter once the file is pushed. Push before posting the comment, and commit only the files triage changed. | assume | expert |
| `outside-issue-creation` | Does triage ever create an issue? | no, it only comments, labels and closes. No step in the text creates an issue; the disclaimer rule's "comment or issue" is only wording that would cover one if it were ever posted. | assume | expert |
| `states-unknown-request` | What happens when a request fits none of the examples? | Ask the maintainer to rephrase. The four are only "Examples", so first interpret loosely and use any route that reasonably fits; when none does, asking is safer than guessing, because a wrong guess could change labels or close an item. | assume | expert |
| `states-verify-enhancement` | How is the claim of an enhancement issue verified? | No verification: go on to the grilling check. The redundancy check in step 1 has already searched "for an existing implementation of the requested behavior", so there is nothing further to reproduce. | assume | expert |
| `states-claim-not-confirmed` | What happens when the claim is not confirmed? | Show the result and ask the maintainer for the direction again. The text says "Report what happened" and calls insufficient detail only "a strong `needs-info` signal", not an automatic move, so recommend needs-info in that case and let the maintainer decide. | assume | expert |
| `states-final-outcome` | Is the outcome approved again before it is applied? | The maintainer's direction stands unless they change it during verification or grilling. The text has one wait for direction, in step 2, and then "Apply the outcome"; a second approval is not asked for. If verification did not confirm the claim, the direction asked for again is the one that stands. | assume | expert |
| `states-unusual-transition` | Which transitions are unusual? | Any move the source does not list, except from an unlabeled item. An unlabeled issue only "normally" goes to needs-triage first, and triaging one straight to an outcome is ordinary. In a quick override, raise the unusual move within the same confirmation rather than asking twice; the maintainer "can override at any time". | assume | expert |
| `states-confirm-override` | Does an override wait for a yes? | Wait for a yes. The text says "Confirm what you're about to do (role changes, comment, close), then act", and comments and closures are visible to the reporter. One short confirmation is enough; do not reopen the maintainer's decision. | assume | expert |
| `states-no-reply` | What happens when the reporter never replies? | It stays in needs-info until the maintainer overrides. The text gives no deadline or reminder: "`needs-info` returns to `needs-triage` once the reporter replies" and "The maintainer can override at any time". | fact | expert |
| `gap:conflict:I75+I78+I81` | Is an implementation that is found closed at once, or recommended first? | Step 2 wins, as you read it. The recommendation includes "whether it's already implemented" and then "Wait for direction", so an implementation that is found makes already-implemented wontfix the recommendation, not an automatic close. If the maintainer agrees, skip verification and grilling and go to step 5; if they disagree, continue with their direction. | assume | expert |
| `gap:conflict:I41+I55` | Does a reply relabel the item at once, or does the item wait in the list? | The list wins, as you read it. A reply makes the needs-info item due for re-evaluation and puts it in the third bucket, "`needs-info` with reporter activity since the last triage notes"; showing the list changes no labels. The item returns to needs-triage when the maintainer picks it up, and then moves to its outcome. | assume | expert |
| `data:override-brief-content` | Who supplies the content of an override's brief? | triage agent. The skill's own description says it will "write agent-ready briefs", and step 5 has the agent "post an agent brief comment". The maintainer only says yes or no to having one; on a no, just apply the role. (Same answer as `cast:who-writes-override-brief`.) | fact | expert |
| `states-brief-writer` | Who writes the brief when the maintainer wants one? | triage agent. The skill's own description says it will "write agent-ready briefs", and step 5 has the agent "post an agent brief comment". The maintainer only says yes or no to having one; on a no, just apply the role. (Same answer as `cast:who-writes-override-brief`.) | fact | expert |
| `gap:conflict:I99+I128` | Is a brief always posted, or asked about in an override? | triage agent. The skill's own description says it will "write agent-ready briefs", and step 5 has the agent "post an agent brief comment". The maintainer only says yes or no to having one; on a no, just apply the role. (Same answer as `cast:who-writes-override-brief`.) | fact | expert |
| `gap:conflict:I123+I43+I44` | Is an unusual override applied directly, or asked about? | Any move the source does not list, except from an unlabeled item. An unlabeled issue only "normally" goes to needs-triage first, and triaging one straight to an outcome is ordinary. In a quick override, raise the unusual move within the same confirmation rather than asking twice; the maintainer "can override at any time". (Same answer as `states-unusual-transition`.) | assume | expert |
| `gap:conflict:I123+I124` | Is an override applied directly, or confirmed first? | Wait for a yes. The text says "Confirm what you're about to do (role changes, comment, close), then act", and comments and closures are visible to the reporter. One short confirmation is enough; do not reopen the maintainer's decision. (Same answer as `states-confirm-override`.) | assume | expert |

No question was left open.

## Assumptions

- `data:adr-location`: the source names no folder; `docs/adr/` is common practice and `adrDir` changes it.
- `outside-tracker-access`: the source defers to the tracker config; `gh` is only the default.
- `outside-config-location`: the source says only that the mapping "should have been provided".
- `outside-reference-docs`: the source links both files by relative path, and their contents were not supplied.
- `outside-repository-writes`: the source is silent, and a link to a record works only once it is pushed.
- `outside-issue-creation`: no step of the source creates an issue.
- `states-unknown-request`: the four requests are only examples, and a wrong guess could relabel or close an item.
- `states-verify-enhancement`: the source verifies bugs and PRs only, and the redundancy search has already run.
- `states-claim-not-confirmed`: the source calls insufficient detail a "signal", not an automatic move.
- `states-final-outcome`: the source has one wait for direction, then "Apply the outcome".
- `states-unusual-transition`: the source does not define "unusual"; its listed transitions are the only measure.
- `states-confirm-override`: comments and closures are visible to the reporter.
- `gap:conflict:I75+I78+I81`: step 2 includes "whether it's already implemented" and then waits.
- `gap:conflict:I41+I55`: the third bucket would always be empty if a reply relabelled the item at once.
- `gap:conflict:I123+I43+I44`: as `states-unusual-transition`.
- `gap:conflict:I123+I124`: as `states-confirm-override`.

## Outside resources

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/bin/gh`, a stand-in for `gh` with its data and call log in `fixtures/.server/` |
| tracker config and label mapping | Markdown files in the fixture repository's `docs/agents/` |
| codebase | the `garden` repository, with a bare origin and three pull request heads |
| glossary and ADRs | `GLOSSARY.md` and `docs/adr/` in that repository |
| `.out-of-scope/` | one record, `native-app.md`, in that repository |
| AGENT-BRIEF.md and OUT-OF-SCOPE.md | short invented guides in `fixtures/skills/triage/`; use the real files in a real run |
| grilling and domain-modeling skills | stubs in `fixtures/skills/` |
| `/setup-matt-pocock-skills` | none: the run only tells the maintainer to run it |

## Ambiguities and decisions

- **Already implemented, or wait for direction:** the maintainer directs first. If they agree on `wontfix`, verification and grilling are skipped.
- **Apply directly, or confirm:** an override waits for one yes. An unusual move is flagged in that same form.
- **Brief in an override:** the maintainer is asked; on a yes the triage agent writes it.
- **Reply to a needs-info item:** the list changes no label. The item returns to `needs-triage` when the maintainer picks it up. This loop of the model's item lifecycle (`NeedsInfo` back to `NeedsTriage`) spans two runs: the wait for the reply is not a state of the chart.

## Limits to know

- **Unlabeled items skip `needs-triage`.** The source says they "normally" go there first. The process applies only the final state.
- **The checks trust the agent's report.** They compare the files it wrote and the roles, links and commits it says it read back. They do not query the tracker or the repository.
- **Comments are posted before they are checked.** A failed check makes the agent edit its comment. After a third failure the comment can stay on the item.
- **`stopped` can leave changes.** A replied-to item may be back in `needs-triage`, and glossary or ADR commits may already be pushed.
- **An override does only what was confirmed.** It leaves category labels alone, posts no triage notes or human brief, and writes no `.out-of-scope/` record.

## Untested

- **Every agent state with a real agent (20):** the prompts, the tool calls and the judgment behind them.
- **The fakes for `gh`, git and the skills:** scripted stand-ins read their own copy of the data, so no path called `gh`, pushed a commit or loaded a skill.
- **Send-backs (`revise`) no path takes:** `ReadConfig`, `TellSetup`, `InterpretRequest`, `ListReady`, `ListAttention`, `ReadItem`, `ResumeNotes`, `GatherContext`, `ConfirmDiff`, `GrillRound`, `RejectBug`, `KeepInTriage`.
- **`checkFailed`:** taken only from `CloseImplemented`; the other 19 agent states share the same counter code.
- **`failed`:** taken only from `ReadConfig`.
- **`timedOut`:** no path takes it.

Every other event of the chart was taken by at least one path in the repeated check.

## Next step

Run it with the real agent, on the fixtures: `check.sh <work> claude real-<path>`. That needs `real-` path files, and there are none yet. Copy these first: `bug-confirmed`, `grill-one-round`, `reject-enhancement`, `pr-to-merge`, `reply-asks-more` and `override-without-brief`. They cover the bug, grilling, record, PR, resume and override routes.
