# MAPPING — Follow-up skill → `Followup` + `Lane`

Source: `scenarios/s7-followup-skill/source.md` (an agent skill). Root process `Followup` (the session, role `coordinator`); one child `Lane` per repository.

## Parameters (outside resources, opening words, linked documents)

| parameter | from the source | fake |
| --- | --- | --- |
| `request` | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references" (the skill's opening words) | `"acme/research#1"` etc. |
| `docsDir` | "`docs/process/README.md` … `merging.md` … `prevention.md` … `docs/agents/issue-tracker.md`", "`docs/projects.md`", "`docs/process/handoffs.md`", linked `LANE-BRIEF.md`, `REVIEWER-BRIEF.md` (linked documents we lack: steps work from them) | `fixtures/docs/` short fakes written from what the source says |
| `originsDir` | "attach it with `add_repo` … clone it" (the repositories) | `fixtures/origins/<owner>__<repo>.git`, bare repos built by `setup.sh` |
| `branch` | "Lanes get one branch name per repository: the session branch" | default `claude/followup` |
| tracker, git host, CI, npm | "issue", "pull request", "CI on that head", "`publish` job", "`npm view`" | `fixtures/bin/gh` + `fixtures/bin/npm` over `fixtures/.server/state.json`, every call logged in `fixtures/host/log.jsonl` |

## Stages

| source (quoted) | state | kind |
| --- | --- | --- |
| "Read those four before step 1. This skill repeats none of them." | prompts of every agent state name `docsDir` files to read | context (no state) |
| "### 1. Collect the issues … For each issue, check three things: it is open; it has no live claim; it is not a duplicate. Group the issues by repository. Order the repositories by layer … Within a repository, order … bugs before features; an issue that another one builds on before that other one; by issue number." | `Followup/Collect` | agent work (coordinator), one checklist |
| "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | `Collect` trigger: every `found` issue exactly once in `lanes.json` or `setAside` with a reason; order checked from returned `kind`/`dependsOn`/`number`/`layer` | check (bounded: 3 tries, `checkFailed`) |
| "### 2. Prepare the repositories … attach it with `add_repo` and `access: "push"`, clone it, and register it. List its deferred bugs. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works." | `Followup/Prepare` | agent work (coordinator); `add_repo`/register map to "clone the fake origin" (local equivalent) |
| "### 3. Start the lanes … Start one background lane per repository, all at once. Each lane's prompt names its repository, its checkout, its ordered issues and any per-issue notes" | `Followup/Lanes` spawns `Lane` per repository (parameters = the lane's prompt) | per-item work, parallel |
| "Done when every lane is running and none of their issues overlap." | `Collect` check (an issue in one lane only) + `Lanes` spawns one child per lane | (engine) |
| "Write the lane brief from LANE-BRIEF.md into the scratchpad." | out of scope: the brief is the child's parameters + `docsDir/LANE-BRIEF.md` named in the lane prompts | out of scope |
| "Split a lane of more than about seven issues into sequential batches, so one agent's context does not have to hold them all. The last batch owns the release." | out of scope: input split for a model's limits; `Lane` works its issues one by one with `Pick` | out of scope |
| "A **lane** is one subagent working one repository's issues strictly in sequence." | `Lane/Pick` (position over `issues`) | data decision, per item in order |
| (lane work per issue, `prevention.md` "requires tests first", `issue-tracker.md` "defines the claims", "the session claims each issue") | `Lane/Fix`: claim, tests first, fix, PR, CI green | agent work (lane) |
| "A lane restarts that branch from `origin/main` only after its previous pull request has **merged** … `--force-with-lease`; where that push is refused, the lane merges the previous pull request's squashed head instead" | `Lane/Fix` checklist (first item) | agent work (lane) |
| "A lane hands back with a repository, a pull request, a head SHA and a ticket, once CI on that head is green." | `Fix` outcome + trigger (`handback` with `ci: "green"`) | check |
| "### 4. Run the gate on every handback … Launch **one fresh reviewer** … Name the risk … try to break it … A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | `Lane/Gate/Review` (role reviewer; risk from the issue notes; `reviewedFrom`, `records` on later passes) | agent work (reviewer). "you run [the gate] because lanes have no Agent tool": who starts helpers is out of scope, the gate's states sit in `Lane` with role `coordinator` |
| "**Judge** every finding yourself, by the rubric: … class d … not evidence … upgraded to high when it fails open; cheap fail-open fixes ride along" | `Lane/Gate/Judge` (coordinator) | agent work; rules carried by returned facts (`grantsAuthority` → class d, `failsOpen` → high, `evidence: "direct"` → not accepted) checked by the trigger |
| "Ask the reviewer to reproduce the fix through the shipped dependencies." | `Judge` decision `reproduce` → `Review` again with the ask | loop (bounded with passes) |
| "**Send the verdict** to the lane: each finding with its judged severity and reason; for each fix, the exact record row and the `<!-- gate: ... -->` line; and the decision. The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | `Judge` output `verdict` (`decision`: merge / reverify / reproduce / waitingOnHuman); `Gate/Verdict` routes | data decision |
| re-verify: the lane fixes the critical finding | `Lane/Gate/Refix` | agent work (lane) |
| "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | `Lane/Apply` (merge branch), then `Pick` (position + 1) | agent work (lane) |
| "Done for a pull request when it is merged with its record posted, or left open with `Waiting on human` on its issue." | `Apply` trigger: `merged` needs `mergeSha` + `recordPosted` + `closed`; `held` needs the `Waiting on human` comment with steps | check |
| "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | `Apply` `held` → `Lane/Report` → `Lane` ends `blocked` | child end |
| "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | `Followup/Blocked` (decision) → `Followup/AskBranch` (form, human) → `Lanes` round 2 with the remaining issues on the new branch | a person's step; the coordinator asks: the child ends `blocked` and the parent asks after the join |
| "### 5. Release each repository. A lane's last step hands back its repository's version pull request ("version packages"). Run the gate on it like any other pull request." | `Lane/VersionPr` (lane) → `Lane/Gate` with `kind: "release"` | agent work + shared chain |
| "Run the gate on it like any other pull request" + "The decision is merge after a fix": the version pull request's fixes (the lane makes fixes, "Send the verdict to the lane") | `Lane/Route` `releaseFix` → `Lane/ReleaseFix` (lane) → `Publish` | agent work (lane); added after the real run (RESULT.md) |
| "**You** merge it, then wait for the `publish` job on the merge commit, using a background until-loop. Confirm the new versions with `npm view`. A green job is not proof" | `Lane/Publish` (coordinator) | agent work; trigger needs `npmView` evidence per package |
| "**A brand-new package:** a human must publish its first version and add its npm trusted publisher. Leave the version pull request … open … Comment `Waiting on human: first publish of <package>` with the repository's own steps." | `Publish` branch `firstPublish`: PR not merged, comment posted | agent work → waiting entry |
| "**A 404 for a package that already exists** means npm has no trusted publisher … Comment the `npm trust github …` commands and "re-run the failed publish job". No code change is needed." | `Publish` branch `noTrustedPublisher` | agent work → waiting entry |
| "### 6. Hand off. Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | `Followup/Handoff` (coordinator) | agent work, checklist in this order |
| "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request." | `Handoff`: `note` variable (`""` when not needed), else `handoffs/<subject>.md` committed | agent decides; returned fact |
| "The note holds: a table of issue → pull request → release; the gate findings that were fixed before merging; every issue filed along the way; the numbered **Waiting on human** list." | required contents: `lanes/<repo>.json` in shared (rows `merged`, `fixedFindings`, `filed`, `waiting`, `release`) → `Handoff` input `summary.json` (written by `Gather`) → `report.md` sections | see "Required contents" |
| "comment one line on the root ticket linking the note; if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead; report the same to the human, leading with what is blocked on them." | `Handoff` outputs `labelled`, `report.md` (first section `## Waiting on human` when any) | agent work; checked |

## Along the way (moved into checklists)

| source | where |
| --- | --- |
| "**CI flakes.** Re-run only the failed jobs, and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue." | `Fix`, `Refix`, `Apply`, `VersionPr` prompts (the lane's CI waits); filed flakes in `filed` |
| "**Problems outside an issue's scope** … become new issues in the project's own tracker, after a duplicate check. They never ride along in an unrelated pull request." | `Fix`/`Review` return `outOfScope`; `Fix` and `Apply` file them (`filed`) |
| "**Shared container.** … own ports … own scratch clones … stop only processes you started … subagents return their findings as text in their final message." | out of scope (the runtime's concurrency); "scratch clones": every agent clones into its own `scratch/` (code.md) |
| "**Waiting.** Use a background bash until-loop … Pollers in the foreground hit the 10-minute limit." | out of scope (the runtime's tool limits); the waiting itself is part of `Fix`/`Publish` agent work |

## Required contents (handoff / progress table)

| item | carried by | to |
| --- | --- | --- |
| issue → pull request → release table | `Apply` returns `landed` {issue, pr, mergeSha}; `Publish` returns `release`; `Lane/Report` writes shared `lanes/<repo>-r<round>.json` | `Gather` → `summary.json` → `Handoff` `report.md` `## Progress` |
| gate findings fixed before merging | `Apply` returns `landed.fixedFindings` | `## Fixed before merging` |
| every issue filed along the way | `Fix`/`Refix`/`Apply` return `filed` | `## Filed` |
| numbered Waiting on human list | `Apply` (held) returns `waiting`; `Publish` returns `release.waiting`; `AskBranch` declined adds the remaining issues | `## Waiting on human` (first when not empty) |

## "Done when" / "otherwise"

| done when | trigger |
| --- | --- |
| step 1: every issue in exactly one ordered lane or set aside with a reason | `Collect` (every `found` ref once; reasons non-empty; order rules) |
| step 3: every lane running, no overlap | `Collect` (no overlap) + `Lanes` spawns `pending` keys |
| step 4: merged with record posted, or open with Waiting on human | `Apply` |
| step 5 (implied): versions confirmed with `npm view`, or Waiting on human | `Publish` |
| CI green before handback | `Fix`, `Refix`, `VersionPr` (`ci: "green"`) |
| "otherwise" — a lane with no lanes: every issue set aside | `Collect` `allSetAside` → `Handoff` (engine: nothing to start) |
| "at most three passes" | `Verdict` reads `passes` (`Review` trigger raises it) → `human` at 3 |

## Ends

| end | requires | routes in |
| --- | --- | --- |
| `Followup` `handedOff` | Progress comment on the root ticket; Waiting on human lines; label `ready-for-human` iff the list is not empty and the ticket is not Wayfinder (then a comment); `report.md` leading with what is blocked | `Handoff` (from `Blocked` none, `AskBranch` declined, `Collect` allSetAside) |
| `Followup` `checkFailed` | the collection broke its rules three times | `Collect` |
| `Followup` `failed` / `timedOut` (engine) | — | `Collect`, `Prepare`, `Handoff` agents; `Lanes` `childFailed` |
| `Lane` `finished` | every issue merged (or the release waiting on human); shared result written | `Report` |
| `Lane` `blocked` | a PR left open with Waiting on human; remaining issues listed | `Report` |
| `Lane` `failed` (engine) | an agent failed | every agent leaf |

## Loops

| loop | bound |
| --- | --- |
| `Pick` → `Fix` → `Gate` → `Apply` → `Pick` per issue | the issue list |
| `Gate`: `Review` → `Judge` → `Refix` → `Review` (re-verify) and `Judge` → `Review` (reproduce) | 3 passes ("at most three passes"), then `human` |
| `Collect` revise (check failed) | 3 tries → `checkFailed` (a loop with no person) |
| `Lanes` → `Blocked` → `AskBranch` → `Lanes` (another branch for a blocked lane) | a person in the loop (declines end it) |

## Cast

| role | kind | notes |
| --- | --- | --- |
| `coordinator` | agent (the session, "you") | Collect, Prepare, Judge, Publish, Handoff |
| `lane` | agent (a subagent per repository) | Fix, Refix, Apply, VersionPr, ReleaseFix |
| `reviewer` | agent (a fresh one per pass) | Review |
| `human` | person | AskBranch; `out of run` for Waiting on human steps (the run ends `handedOff` with them listed) |
| tracker / git host / CI / npm | services | fakes in `fixtures/` |

| event | sender |
| --- | --- |
| `Collect.collected`, `allSetAside`, `revise`, `checkFailed` | the check on the coordinator's collection |
| `Prepare.prepared` | the check on the coordinator's repos.json |
| `Lanes.joined` | the join |
| `Blocked.some`, `none` | the data decision |
| `AskBranch.branchGiven` | human |
| `AskBranch.declined` | human |
| `Gather.gathered` | the handler |
| `Handoff.handedOff` | the check on the coordinator's report |
| `Pick.next`, `done` | the data decision |
| `Fix.handedBack`, `Refix.handedBack`, `VersionPr.handedBack` | the check on the lane's handback (CI green) |
| `Review.reviewed` | the check on the reviewer's findings |
| `Judge.judged`, `rejudge` | the check on the coordinator's verdict |
| `Verdict.merge`, `reverify`, `reproduce`, `human` | the data decision |
| `Route.issue`, `release`, `releaseFix` | the data decision (`kind`, the verdict's fixes) |
| `ReleaseFix.fixed` | the check on the lane's fixes on the version pull request |
| `Apply.merged`, `held` | the check on the lane's merge / hold |
| `Publish.published` | the check on the coordinator's release |
| `Report.finished`, `blocked` | the handler |

## Goals

- `Followup` outcome "each issue merged and closed or waiting on human with exact steps": `Lane` children (`Apply` merged/held, `Publish`), gathered by `Gather`; "the root ticket checkpointed, labelled or commented, report.md": `Handoff` (coordinator).
- "issues collected and ordered": `Collect`. "repositories prepared": `Prepare`. "lanes started": `Lanes`.
- `Lane` outcome "every issue merged or the lane stopped on an open PR; release published or waiting": `Fix`/`Gate`/`Apply` per issue, `VersionPr`/`Gate`/`Publish`, `Report`.
- `Gate` outcome "the decision merge, or waiting on human": `Review` (reviewer), `Judge` (coordinator), `Refix` (lane), `Verdict`.
- Actions: "findings become new issues" → `Fix`/`Refix`/`Apply` file (lane), recorded in `filed`; "you merge [the version PR]" → `Publish` (coordinator); "comment the npm trust commands" → `Publish` (coordinator); "label the ticket" → `Handoff` (coordinator); "the lane posts the record" → `Apply` (lane), on the version pull request `ReleaseFix` (lane); Waiting on human on the issue → `Apply` held (lane, assumed: the source does not say who posts it).
