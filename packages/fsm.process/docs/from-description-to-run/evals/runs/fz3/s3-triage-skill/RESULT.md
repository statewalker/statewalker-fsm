# RESULT

## Check

`verified` is true: all 41 paths passed. They ran with the scripted agent, not a real one. The summary (`out/logs/check/summary.txt`):

```
MAPPING.md: ok
PASS       already-implemented (closedWontfix)
PASS       attention-empty (listed)
PASS       attention-issues-only (listed)
PASS       attention-nothing-picked (listed)
PASS       attention-picked-then-declined (stopped)
PASS       bug-rejected (closedWontfix)
PASS       bug-to-agent (handedToAgent)
PASS       clarify-declined (stopped)
PASS       clarify-once (listed)
PASS       clarify-same-answer (listed)
PASS       clarify-twice (handedToAgent)
PASS       conflict-declined (stopped)
PASS       conflict-resolved (handedToHuman)
PASS       detail-missing-to-reporter (waitingOnReporter)
PASS       enhancement-rejected-push-declined (closedWontfix)
PASS       enhancement-rejected-pushed (closedWontfix)
PASS       evaluation-declined (stopped)
PASS       grill-declined (stopped)
PASS       grill-one-round (handedToAgent)
PASS       grill-same-answer (waitingOnReporter)
PASS       grill-two-rounds (handedToAgent)
PASS       kept-with-progress (leftInTriage)
PASS       label-missing-on-tracker (checkFailed)
PASS       labels-shown-late (leftInTriage)
PASS       moved-to-triage-without-comment (leftInTriage)
PASS       outcome-declined (stopped)
PASS       override-declined (stopped)
PASS       override-on-recommendation (closedWontfix)
PASS       override-with-brief (handedToAgent)
PASS       override-without-brief (handedToAgent)
PASS       pr-of-collaborator-named (handedToHuman)
PASS       pr-to-human (handedToHuman)
PASS       pr-without-change (checkFailed)
PASS       query-ready-for-agents (listed)
PASS       reply-second-round (waitingOnReporter)
PASS       reply-taken-up (handedToAgent)
PASS       reply-unchanged (handedToHuman)
PASS       repository-missing (failed)
PASS       setup-needed (setupNeeded)
PASS       unusual-confirmed (handedToHuman)
PASS       unusual-declined (stopped)
```

## Paths

| path | end |
| --- | --- |
| `already-implemented` | `closedWontfix` |
| `attention-empty` | `listed` |
| `attention-issues-only` | `listed` |
| `attention-nothing-picked` | `listed` |
| `attention-picked-then-declined` | `stopped` |
| `bug-rejected` | `closedWontfix` |
| `bug-to-agent` | `handedToAgent` |
| `clarify-declined` | `stopped` |
| `clarify-once` | `listed` |
| `clarify-same-answer` | `listed` |
| `clarify-twice` | `handedToAgent` |
| `conflict-declined` | `stopped` |
| `conflict-resolved` | `handedToHuman` |
| `detail-missing-to-reporter` | `waitingOnReporter` |
| `enhancement-rejected-push-declined` | `closedWontfix` |
| `enhancement-rejected-pushed` | `closedWontfix` |
| `evaluation-declined` | `stopped` |
| `grill-declined` | `stopped` |
| `grill-one-round` | `handedToAgent` |
| `grill-same-answer` | `waitingOnReporter` |
| `grill-two-rounds` | `handedToAgent` |
| `kept-with-progress` | `leftInTriage` |
| `label-missing-on-tracker` | `checkFailed` |
| `labels-shown-late` | `leftInTriage` |
| `moved-to-triage-without-comment` | `leftInTriage` |
| `outcome-declined` | `stopped` |
| `override-declined` | `stopped` |
| `override-on-recommendation` | `closedWontfix` |
| `override-with-brief` | `handedToAgent` |
| `override-without-brief` | `handedToAgent` |
| `pr-of-collaborator-named` | `handedToHuman` |
| `pr-to-human` | `handedToHuman` |
| `pr-without-change` | `checkFailed` |
| `query-ready-for-agents` | `listed` |
| `reply-second-round` | `waitingOnReporter` |
| `reply-taken-up` | `handedToAgent` |
| `reply-unchanged` | `handedToHuman` |
| `repository-missing` | `failed` |
| `setup-needed` | `setupNeeded` |
| `unusual-confirmed` | `handedToHuman` |
| `unusual-declined` | `stopped` |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-is-grilled` | When a request needs fleshing out, who answers the grilling questions: the maintainer in the session, or the reporter? | maintainer. The text implies it rather than stating it: grilling is live, "a round of questions at a time", with decisions landing "inline", and the maintainer is the one in the session ("The maintainer invokes `/triage`"). The reporter is asked separately and asynchronously through the needs-info comment ("What we still need from you (@reporter)"), which also carries over what grilling resolved. | fact | expert |
| `cast:who-takes-ready-for-human` | Is the human who implements or merges a ready-for-human item the maintainer, or someone else? | another person, in the sense of any human with the right access, who may be the maintainer. The text says only "needs human implementation" and "ready for a human to merge". That work happens after triage, so triage ends once the role and comment are applied: do not assign the item, wait for the work or track it. | assume | expert |
| `outside-tracker` | Which issue tracker does the project use and with which command-line tool is it reached (for example GitHub with `gh`)? Where is the issue-tracker config (label mapping, whether external PRs are in scope, who counts as external)? Please provide it if you have it. | The text names neither a tracker nor a tool, and I have no config to give you. I would accept GitHub reached with `gh` as the default, with the tracker, label mapping, PR scope and definition of external read from the repo's own config. The text settles what to do if the label mapping is missing: "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." If the config does not say external PRs are a request surface, triage issues only, since PRs are covered only "if this repo treats external pull requests as a request surface". | assume | expert |
| `outside-reference-docs` | AGENT-BRIEF.md and OUT-OF-SCOPE.md are referenced but not included. Can you provide them? They set the format of the agent brief and of the .out-of-scope/ entries. | I cannot provide them; use the real files if they are available beside the skill. Otherwise I would accept these minimal formats. Agent brief: category, one-line summary, current behaviour, desired behaviour, key interfaces or types, testable acceptance criteria, and what is out of scope; describe behaviour rather than file paths and line numbers, so it stays valid as code changes. For ready-for-human use the same structure plus why it can't be delegated. `.out-of-scope/` entry: one markdown file per rejected concept, with the concept, the reason for rejection and links to the requests that asked for it; add to an existing file when the same concept comes up again. Both start from what the text requires; the field lists are my choice. | assume | expert |
| `outside-repo-writes` | Should the changes to .out-of-scope/, GLOSSARY.md and ADRs only be left as files in the working copy, or also committed and pushed (directly or through a PR)? A comment can only link to an out-of-scope entry that is visible to the reporter once it is pushed. | Leave GLOSSARY.md and ADR changes as files in the working copy for the maintainer to review and commit; the text only says to update them "inline as decisions land" and never mentions committing. For a rejected enhancement the `.out-of-scope/` entry must be visible before the comment links to it, so ask the maintainer to approve committing and pushing that one file, by the repo's usual route, before commenting and closing. If they decline the push, put the reason in the comment, name the file path instead of linking, and still close. | assume | expert |
| `outside-grilling-skills` | Are the `grilling` and `domain-modeling` skills installed where the run executes? If not, please provide their instructions. | The text presumes they are installed ("call the Skill tool twice, for "grilling" and "domain-modeling""), but I cannot confirm that for your environment and do not have their instructions. If they are missing, I would accept doing what the text describes: ask the maintainer a round of specific questions at a time, each with a recommended answer, until the request is fully specified, sharpen domain terms, and update `GLOSSARY.md`/ADRs as decisions land. Tell the maintainer the skills were missing. | assume | expert |
| `states-final-outcome` | After verification and any grilling, who settles the state that is applied? | The maintainer confirms the final category and state. The text only asks for direction before verification ("Wait for direction"), and verification or grilling can change the picture, so one short confirmation before posting, labelling or closing keeps the maintainer in charge of public actions. | assume | expert |
| `states-unlabeled-first` | When a full triage takes an unlabeled item straight to an outcome other than needs-triage, is that transition usual or must it be flagged? | Usual: being triaged counts as having passed through needs-triage. The text says an unlabeled issue only "normally goes to `needs-triage` first", and that role means "maintainer needs to evaluate", which is what the full triage does with the maintainer present, so neither a flag nor an interim label is needed. | assume | expert |
| `states-verify-enhancement` | What does verifying the claim mean for an enhancement issue with no attached code? The source describes only bugs and PRs. | Check the current behaviour it describes against the codebase. The text says "check that the claim holds up" without exempting enhancements; for these the claim is that the capability is missing or behaves as described. This is a light check that can reuse the redundancy search from step 1, reported with the same results: confirmed, failed or insufficient detail. | assume | expert |
| `states-no-reply` | What happens to a needs-info item whose reporter never replies? | It stays in needs-info until the maintainer overrides it. The text gives no timeout: "`needs-info` returns to `needs-triage` once the reporter replies" and "The maintainer can override at any time". Only needs-info items with reporter activity appear in the attention list, so do not add a timer or automatic closing. | fact | expert |
| `states-other-request` | What should happen when the request is neither a listing, a triage of an item nor a state move, or is unclear? | Treat it as a question about the tracker and answer it, without changing anything on the tracker. This fits "describes what they want in natural language. Interpret the request and act". If the request is too unclear to interpret, or it is unclear which item or change is meant, ask the maintainer one clarifying question instead of guessing. | assume | expert |
| `gap:conflict:I53+I55+I56` | Which rule wins: I53 sends an already implemented request to step 5 at once; I55 and I56 have the maintainer told whether it is already implemented and direction awaited first. I55 names this very case, so it wins: wontfix is recommended, and on the maintainer's direction the item goes to step 5 without verification or grilling.? | Yes, your reading is right. The recommendation is to include "whether it's already implemented" and then "Wait for direction", so recommend wontfix, say where the implementation lives and where you looked, and wait. "(step 5)" says where that outcome is handled, not that the maintainer is skipped. Once they agree, go to step 5 without verification or grilling: comment pointing to the implementation, close, and write nothing to `.out-of-scope/`. Their agreement here serves as the final confirmation; do not ask twice. If they disagree, continue the triage as they direct. | fact | expert |
| `gap:conflict:I33+I78+I79` | Which rule wins: I78 says to trust an override and apply it directly; I33 asks before an unusual transition and I79 confirms before acting. I79, the more specific for a quick override, wins: one confirmation, which also carries the unusual-transition flag.? | Yes, one confirmation, which also carries any unusual-transition flag. The text says "Confirm what you're about to do (role changes, comment, close), then act"; "trust them" means do not re-evaluate or argue the decision, not that the confirmation is skipped. Conflicting state roles already on the item are still raised first, because the text says to ask "before doing anything else". | fact | expert |
| `gap:conflict:I68+I81` | Which rule wins: I68 always posts an agent brief for ready-for-agent; I81 asks whether one is wanted. I81, the more specific, wins for a quick override; a full triage always posts the brief.? | Yes. A full triage always posts the brief ("`ready-for-agent`: post an agent brief comment"). A quick override to ready-for-agent without grilling asks first ("ask whether they want to write an agent brief"); if the maintainer declines, apply the role without a brief. That question can go in the same message as the override confirmation. | fact | expert |

No question is left open.

### Assumptions of this result

Each `assume` above, with its reason:

- `cast:who-takes-ready-for-human`: anyone with the right access takes a ready-for-human item, and nobody is assigned. The source says only "needs human implementation", and that work happens after triage.
- `outside-tracker`: GitHub reached with `gh`, settings read from the repo config, issues only unless the config puts PRs in scope. The source names no tracker or tool, and covers PRs only when the repo treats them as a request surface.
- `outside-reference-docs`: the real AGENT-BRIEF.md and OUT-OF-SCOPE.md are used if present, else minimal formats. The source refers to both files but does not include them.
- `outside-repo-writes`: GLOSSARY.md and ADR changes stay uncommitted; the `.out-of-scope/` entry is pushed only with approval. The source never mentions committing, but a linked entry has to be visible.
- `outside-grilling-skills`: if the skills are missing, the agent asks rounds of questions with recommended answers and says so. Their presence could not be confirmed.
- `states-final-outcome`: the maintainer confirms the final category and state. Verification or grilling can change the picture after the first direction.
- `states-unlabeled-first`: going from unlabeled straight to an outcome is usual. The source says "normally", and a full triage is the maintainer evaluating the item.
- `states-verify-enhancement`: an enhancement is verified against the current behaviour it describes. The source asks to check the claim and does not exempt enhancements.
- `states-other-request`: other requests are answered as tracker questions without changes, and unclear ones get one clarifying question. The source says to interpret the request and act.

## Outside resources and their fakes

| resource | fake |
| --- | --- |
| GitHub through `gh` | `out/fixtures/bin/gh` over `out/fixtures/.server/world.json`; scripted runs use `scripted/tracker.json` |
| issue-tracker config and label mapping | parameters of each path; `fixtures/repo/docs/agents/issue-tracker.md` |
| AGENT-BRIEF.md, OUT-OF-SCOPE.md | `fixtures/docs/` |
| codebase, `.out-of-scope/`, glossary, ADRs, origin and PR refs | `fixtures/repo`, set up by `fixtures/setup.sh` |
| grilling and domain-modeling skills | `fixtures/repo/.claude/skills/` |
| setup-matt-pocock-skills | none: the run only names it |

## Ambiguities of the source and the decisions

- "Already implemented" goes to step 5, but step 2 says to wait for direction: the run recommends `wontfix` and waits, and agreement is the only confirmation.
- An override is to be trusted and applied directly, yet confirmed first and flagged when unusual: one confirmation carries the flag. Conflicting state roles are raised before it.
- `ready-for-agent` posts a brief, but an override asks whether one is wanted: a full triage always posts it, an override without grilling asks.
- `needs-info` has no time limit: the item stays until the reporter replies or the maintainer overrides.
- Who is grilled: the maintainer in the session; the reporter is asked through the needs-info comment.
- The remaining readings are the assumptions above.

## Things to look at

- **The maintainer confirms the state, not the comment text.** The comment is drafted after the confirmation (`DraftComment`) and then posted. To approve wording before it goes public, add a confirmation step after the draft.
- **Leftover fixture files, included in the export.** `out/fixtures` holds files that are not in the current list of path files and belong to what looks like a garden planner, not this orders repository: `.server/pulls/51/`, `.server/pulls/52/`, `repo/.out-of-scope/hydroponics.md`, `repo/docs/adr/0001-works-offline.md`, `repo/docs/adr/0002-spacing-from-seed-packets.md`, `repo/src/schedule.js`, `repo/src/spacing.js`, `repo/src/table.js` and `repo/test.js`. `setup.sh` copies `.server/pulls/51/` into PR 51, which it says holds no change and which `pr-without-change` relies on. A real-agent run could therefore behave differently from the scripted one. Remove them before that run. This step did not change them.

## Untested

- No state has been run by a real agent: prompts, the `gh` stand-in and the git fixtures are unproven with one.
- No path ends on `timedOut`. `failed` is expected only from `GatherContext` (`repository-missing`), and `checkFailed` only from `ReadItem` and `HandToAgent`.
- No path was built for a missing grilling or domain-modeling skill: the fixture repository holds both.
- No path was built to show the fallback formats when AGENT-BRIEF.md or OUT-OF-SCOPE.md is absent. `pr-to-human` omits both guide parameters, but a scripted agent does not test the fallback.

## Next step

Remove the leftover fixture files, then run with the real agent: `check.sh <work> claude real-<path>`, for example `real-bug-to-agent`, `real-pr-without-change` and `real-enhancement-rejected-pushed`.
