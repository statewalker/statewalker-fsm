# MAPPING: Follow-up

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill). Three processes: `FollowUp` (the session, root), `Lane` (one repository's issues, one child per repository, all at once), `Gate` (the merge gate of one pull request, reused by `Lane` for issue pull requests and by `FollowUp` for version pull requests).

## Stages

| source | state | kind |
| --- | --- | --- |
| "Read those four before step 1" | every agent prompt that needs one names it under the `project` folder; `Collect` reads all four | agent work's order (each agent starts with an empty context, so one reading state would inform nobody) |
| "Start from what the human names: a root ticket … or a list" | start parameter `request`; `FollowUp/Collect` finds `rootTicket` | agent work |
| "it is open; it has no live claim; it is not a duplicate"; "Group the issues by repository"; "Order the repositories by layer"; "order the issues as follows" | `FollowUp/Collect` | agent work, one checklist |
| "the session claims each issue" | `FollowUp/Claim` | agent work, an effect on the tracker |
| "attach it … clone it, and register it"; "List its deferred bugs"; "Note its release mechanics" | `FollowUp/Prepare` | agent work, one checklist over the repositories |
| "Write the lane brief from LANE-BRIEF.md"; "Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `FollowUp/Brief` | agent work, `lane-brief.md` with one section per repository, passed to each lane |
| "Start one background lane per repository, all at once" | `FollowUp/Lanes`, child `Lane` | fan-out, joined on `handedBack` |
| "a lane … strictly in sequence" | `Lane/NextIssue`, `Lane/LogIssue` (engine: the cursor and the log of the loop) | per-item loop, a decision |
| claim, "fix"; "requires tests first"; "A lane restarts that branch from `origin/main`"; "hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green" | `Lane/WorkIssue` | agent work |
| "Run the gate on every handback" | `Lane/GateIssue`, child `Gate` | spawn of one child, joined on `gated` |
| "Name the risk the change carries" | `Gate/NameRisk` | agent work (coordinator) |
| "Launch one fresh reviewer … ask the reviewer to try to break it"; "A re-verification pass reviews only the fix diff" | `Gate/Review` | agent work (reviewer) |
| "Judge every finding yourself, by the rubric"; "the exact record row and the gate line; and the decision" | `Gate/Judge` | agent work (coordinator), its table routing the decision |
| "for each fix"; "merge after a fix, re-verify after a critical fix" | `Gate/Fix`, `Gate/AfterFix` (engine: routes the fixed head by the verdict) | agent work (lane), a decision |
| "or left open with `Waiting on human` on its issue" | `Gate/Park` | agent work (lane), a comment |
| (engine) the gate's result reaches its caller | `Gate/RecordGate` writes `gates/<id>.json`; `Lane/IssueVerdict` and `FollowUp/ReleaseVerdict` read it | composed file, a decision |
| "the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue" | `Lane/LandIssue` | agent work (lane) |
| "Ask the human for another branch name before starting the rest of that lane" | `Lane/AskBranch` | a person's step |
| "A lane's last step hands back its repository's version pull request" | `Lane/OpenVersion`, then `Lane/HandBack` (engine: the lane's result, `lanes/<id>.json`) | agent work, composed file |
| (engine) the lanes' results, for "Release each repository" | `FollowUp/Gather`, `FollowUp/NextRelease`, `FollowUp/LogRelease` | composed file, per-item loop in layer order |
| "Run the gate on it like any other pull request" | `FollowUp/GateRelease`, `FollowUp/ReleaseVerdict` | spawn of one `Gate`, a decision |
| "You merge it, then wait for the `publish` job"; "Confirm the new versions with `npm view`" | `FollowUp/Publish` | agent work |
| "Comment `Waiting on human: first publish of <package>`"; "Comment the `npm trust github …` commands" | `FollowUp/AskHuman` | agent work, one comment, two kinds |
| "a `Progress:` comment with the table below, and `Waiting on human:` lines" | `FollowUp/ComposeProgress` (the text), `FollowUp/Checkpoint` (posts it) | composed file, agent work |
| "Write a handoff note … only when the issues can't hold what is left" | `FollowUp/Checkpoint` (decides), `FollowUp/WriteNote` | agent work |
| "commit it in the session's root pull request"; "comment one line on the root ticket linking the note" | `FollowUp/PostNote` | agent work, an effect |
| "if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | `FollowUp/NeedsHuman`, `FollowUp/FlagTicket` | a decision, agent work |
| "report the same to the human, leading with what is blocked on them" | `FollowUp/Report` (`report.md`) | composed file |

## Moved, narrowed or left out

| source | where, why |
| --- | --- |
| "lower layers merge and release first" and "Start one background lane per repository, all at once" | two sentences deciding one case differently. Chosen: lanes start all at once (step 3 is the more specific), releases go strictly in layer order (`NextRelease` walks the lanes in the order `Collect` checked). The order of merges between repositories is not enforced |
| "bugs before features" and "an issue that another one builds on before that other one" | conflict when a bug builds on a feature. Chosen: the prerequisite goes first (the more specific); `Collect`'s table accepts a feature ahead of a bug only then. In the prompt and in `cases.json` |
| "which you run for every pull request, because lanes have no Agent tool" | the gate is the coordinator's work but sits in the `Lane` child: a gate in the parent would wait for every lane at the join, and a gate runs when its lane hands back. The coordinator's role is kept in `Gate` (`NameRisk`, `Judge`) |
| "Split a lane of more than about seven issues into sequential batches" | met by construction: its reason is one agent's context, and each issue is worked by a fresh agent call. "The last batch owns the release" is `OpenVersion`, after the last issue |
| "attach it with `add_repo` and `access: \"push\"`", "register it" | the source's cloud runtime only; the local equivalent is a clone with push access (`Prepare`) |
| "merges with `expectedHeadSha`" | the CLI's equivalent, `gh pr merge --match-head-commit` (`LandIssue`, `Publish`) |
| "into the scratchpad", "Launch … in the background" | the runtime's; the brief is an instance file, agents are the engine's jobs |
| "Pollers in the foreground hit the 10-minute limit" | prompt text of the states that wait (`WorkIssue`, `Fix`, `OpenVersion`, `Publish`) |
| "Re-run only the failed jobs, and file the flake"; "never retry inside a test or push an empty commit"; "If the same flake fails on `main` and skips a deploy, raise it on its issue" | prompts of `WorkIssue`, `Fix`, `OpenVersion`, `Publish`; filed issues come back in `handback.filed` |
| "Problems outside an issue's scope … become new issues" | `WorkIssue` files the lane's, `Judge` the reviewer's (action `file`, kept in `filed`); both reach the `Filed:` lines of `progress.md` |
| "give each its own ports"; "own scratch clones"; "stop only processes you started yourself" | prompts of `WorkIssue`, `Fix`, `Review` |
| "subagents return their findings as text in their final message" | typed outputs and `review.md` |
| "The job holds back that package's dependents too" | context, in `Publish`'s prompt |

## Required contents

| item | carried by |
| --- | --- |
| the reviewer's attack list: identity and credentials, revocation, storage formats, published APIs, release path, production deploys | `risk.classes` (an enum) from `Gate/NameRisk`, input of `Gate/Review` |
| "each finding with its judged severity and reason; … the exact record row and the gate line; and the decision" | `Gate/Judge`: `judged`, `record.md`, the event; read by `Gate/Fix` and, through `gates/<id>.json`, by `Lane/LandIssue` |
| the note's table, fixed gate findings, filed issues, numbered Waiting on human list | `progress.md` and `results` (each issue's `fixed`, `filed`) to `FollowUp/WriteNote`, its table checking the four headings |
| "`npm trust github …` commands and \"re-run the failed publish job\"" | `waitingFor.kind` to `FollowUp/AskHuman`, its table checking both texts |

## Done when, otherwise

| source | rule or route |
| --- | --- |
| "every issue sits in exactly one ordered lane, or is set aside with a stated reason" | `Collect` `collected`: each of `found` counted once over `lanes` and `setAside`, layers ascending |
| every issue is set aside, or claimed by someone else meanwhile | end `nothingToDo` (`Collect`, `Claim`) |
| "every lane is running and none of their issues overlap" | the spawn of `Lanes`; the overlap by `Collect`'s count |
| "merged with its record posted" | `LandIssue` `landed`: a merge commit, a record, the issue closed |
| "left open with `Waiting on human`" | `Park` `parked`, then `held` |
| "A 404 for a package that already exists" | `Publish` `untrusted`, then `AskHuman` |
| "A brand-new package" | `ReleaseVerdict` `firstPublish`, then `AskHuman`: the version pull request stays open |
| "A green job is not proof" | `Publish` `released` needs every version served; otherwise `unserved` |
| "not evidence for the fix. Ask the reviewer to reproduce" | `Judge` `reproduce`, back to `Review`, once per pass |
| the lane cannot finish an issue | `WorkIssue` `stuck`: logged as waiting on human, its steps kept |
| the merge is refused (the head moved) | `LandIssue` `refused`: logged as waiting on human |
| the human gives no other branch | `AskBranch` `keptBlocked`: the rest of the lane is logged as not started; what merged is still released |
| no root ticket (the human gave a list) | `ComposeProgress` `untracked`: straight to `Report` |

## Loops

| loop | bound |
| --- | --- |
| an agent's output fails its check | `revise`; two or three rounds, then `checkFailed` |
| `Review`, `Judge`, `Fix`, `AfterFix` `recheck` | "at most three passes": `maxPasses`, then `passesSpent` to `Park` |
| `Judge` `reproduce` to `Review` | once per pass (`asked`) |
| `NextIssue` to `LogIssue` | the lane's issues |
| `NextRelease` to `LogRelease` | the repositories with a version pull request |
| `AskBranch` | a blank or unchanged name is asked again (`reask`); the person may decline |

## Ends

| end | required by the source |
| --- | --- |
| `completed` | every issue merged and closed or set aside, every version served, the ticket checkpointed |
| `waitingOnHuman` | the same work done, a non-empty Waiting on human list, leading `report.md` |
| `nothingToDo` | no issue left to work, each set aside with its reason |
| `checkFailed`, `failed`, `childFailed` | engine: the preparation or a lane broke before anything could be handed off; `claims` names the claims the tracker holds |

## Outside resources

| resource | parameter | fake |
| --- | --- | --- |
| the project's documents (`docs/process/README.md`, `merging.md`, `prevention.md`, `handoffs.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`) | `project` | `fixtures/plans` |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | `laneBrief`, `reviewerBrief` | `fixtures/briefs` |
| the repositories and the tracker (the `gh` CLI) | `request`, `workspace` | `fixtures/bin/gh`, the remotes `setup.sh` builds |
| the npm registry | none (the `npm` CLI) | `fixtures/bin/npm` |
| the session's root pull request | `rootPullRequest` | a pull request in the fake |

## Cast

| role | states | sends |
| --- | --- | --- |
| human (starts the run: `FollowUp`) | `AskBranch`; out of run at the end waitingOnHuman, which hands the list to them | `renamed`, `keptBlocked` |
| coordinator | `Collect`, `Claim`, `Prepare`, `Brief`, `Publish`, `AskHuman`, `Checkpoint`, `WriteNote`, `PostNote`, `FlagTicket`, `NameRisk`, `Judge` | `reverify`, `mergeAfterFix`, `merge` (`Judge`), `reproduce`, `waitOnHuman`, `noteNeeded`, `untrusted`, `unserved` |
| lane | `WorkIssue`, `LandIssue`, `OpenVersion`, `Fix`, `Park` | `stuck`, `cannotFix`, `refused`, `nothingToRelease` |
| reviewer | `Review` | |
| (check) | `Collect`, `Claim`, `Prepare`, `Brief`, `Publish`, `AskHuman`, `Checkpoint`, `WriteNote`, `PostNote`, `FlagTicket`, `WorkIssue`, `LandIssue`, `OpenVersion`, `NameRisk`, `Review`, `Judge`, `Fix`, `Park` | `collected`, `nothingToDo`, `claimed`, `prepared`, `briefed`, `released`, `asked`, `checkpointed`, `noted`, `linked`, `flagged`, `submitted`, `landed`, `versioned`, `named`, `reviewed`, `passesSpent`, `fixed`, `parked`, `revise`, `checkFailed` |
| (decision) | `NextIssue`, `LogIssue`, `IssueVerdict`, `NextRelease`, `ReleaseVerdict`, `LogRelease`, `NeedsHuman`, `AfterFix`, `ComposeProgress`, `Report`, `RecordGate` | `branchNeeded`, `next`, `release`, `handBack`, `logged`, `cleared`, `held`, `allReleased`, `firstPublish`, `flag`, `clear`, `mergeNow`, `recheck`, `tracked`, `untracked`, `completed`, `waitingOnHuman`, `waiting` |
| (handler) | `Gather`, `HandBack` | `gathered`, `handedBack` (`HandBack`) |
| (join) | `Lanes`, `GateIssue`, `GateRelease` | `handedBack` (`Lanes`), `gated` |

## Goals

- `FollowUp`'s outcome "every issue is merged and closed, set aside with its reason, or waiting on human with its steps": `Collect` and `Claim` (set aside), `Lanes` (merged, waiting), at `completed` and `waitingOnHuman`; `nothingToDo` holds only set-aside issues.
- "each merged repository's versions are served by npm, or its release waits on human": `Publish` (served), `ReleaseVerdict` and `AskHuman` (waiting), at `completed` (served) and `waitingOnHuman`.
- "report.md leads with what waits on the human": `ComposeProgress` (the list), `Report`, at `completed` (nothing waits) and `waitingOnHuman`.
- "when there is a root ticket, it holds the checkpoint": `Checkpoint`, at `completed`; at `waitingOnHuman` the report names a hand-off step that did not happen.
- No goal is met at `checkFailed`, `failed`, `childFailed`: the run broke before the hand-off.
- `Lane`'s outcome "each issue of the lane merged and closed, or waiting with its steps; the version pull request handed back": `WorkIssue`, `GateIssue`, `LandIssue`, `LogIssue`, `OpenVersion`, `HandBack`.
- `Gate`'s outcome "the pull request cleared to merge with its record, or left open waiting on human": `NameRisk`, `Review`, `Judge`, `Fix` (cleared), `Park` (waiting), `RecordGate`.
- "findings become new issues": `WorkIssue` (lane) and `Judge` (coordinator). "closes the issue": `LandIssue` (lane). "You merge it": `Publish` (coordinator). "label the ticket": `FlagTicket` (coordinator). "commit it": `PostNote` (coordinator).
