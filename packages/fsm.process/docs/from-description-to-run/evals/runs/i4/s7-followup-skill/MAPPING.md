# MAPPING — Follow-up skill → FSM process library

Source: `evals/scenarios/s7-followup-skill/source.md` (an agent skill, `followup`).

Library: `processes/Followup` (root), `processes/Lane` (one per repository, spawned by `Followup/Lanes`).

## Stages

| # | Source (quoted) | Process / state | Kind |
| --- | --- | --- | --- |
| 1 | "Start from what the human names: a root ticket whose comments link the follow-ups, or a list of `owner/repo#n` references." | Followup/Scope | a person's step (form `scope`) |
| 2 | "Read those four before step 1." (README, merging, prevention, issue-tracker) | Followup/Collect (prompt: read `docs` first) | order of agent work, not a step |
| 3 | "For each issue, check three things: it is open; it has no live claim; it is not a duplicate." | Followup/Collect | agent work |
| 4 | "Group the issues by repository. Order the repositories by layer, using the project table in `docs/projects.md`" | Followup/Collect | agent work |
| 5 | "Within a repository, order the issues as follows: bugs before features; an issue that another one builds on …; by issue number." | Followup/Collect (order of its work) | agent work |
| 6 | "Done when every issue sits in exactly one ordered lane, or is set aside with a stated reason." | Followup/Collect outcome; event `collected` / `nothingToDo` (every issue set aside) | decision from data (in trigger) |
| 7 | "In the cloud, attach it with `add_repo` … clone it, and register it." | Followup/Prepare | agent work (outside action) |
| 8 | "List its deferred bugs." | Followup/Prepare | agent work |
| 9 | "Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`" | Followup/Prepare | agent work |
| 10 | "Lanes get one branch name per repository: the session branch." | parameter `branch` (Followup) → Lane parameter `branch` | data |
| 11 | "A lane restarts that branch from `origin/main` only after its previous pull request has **merged** … `--force-with-lease` …" | Lane/Fix (prompt: order of its work) | agent work |
| 12 | "Write the lane brief from LANE-BRIEF.md into the scratchpad." | Lane/Fix prompt (the brief is the prompt; LANE-BRIEF.md is a parameter `briefs` folder) | (engine) the prompt replaces the scratchpad brief |
| 13 | "Start one background lane per repository, all at once." | Followup/Lanes (spawns one `Lane` per repository) | per-item work (fan-out) |
| 14 | "Split a lane of more than about seven issues into sequential batches … The last batch owns the release." | — not modelled as states: each Fix visit is one issue with a fresh agent, so no agent context holds the lane; the Lane process keeps the list. | (engine) see RESULT.md ambiguities |
| 15 | "Done when every lane is running and none of their issues overlap." | Followup/Lanes handler (one lane per repository; Collect puts each issue in exactly one lane) | code |
| 16 | lane works one issue: claim, tests first, fix, PR, "once CI on that head is green" hands back | Lane/NextIssue (engine: pick next), Lane/Fix | data decision; agent work |
| 17 | "Launch **one fresh reviewer** in the background with REVIEWER-BRIEF.md. Name the risk … try to break it" | Lane/Gate/Review | agent work |
| 18 | "A re-verification pass reviews only the fix diff since the last reviewed commit, with the earlier records attached." | Lane/Gate/Review (input `review` of the previous pass) | agent work |
| 19 | "**Judge** every finding yourself, by the rubric" (class d, production path, fail-open upgraded) | Lane/Gate/Judge | agent work (decision) |
| 20 | "**Send the verdict** to the lane … The decision is merge after a fix, re-verify after a critical fix (at most three passes), or Waiting on human." | Lane/Gate/Judge events `clean`, `fixFirst`, `critical`, `hold` | decision |
| 21 | lane applies the fix of each finding (record row, gate line) | Lane/Gate/ApplyFix → `fixed` (merge) or `reverify` (back to Review) | agent work, loop |
| 22 | "re-verify after a critical fix (at most three passes)" / "a critical finding is still open after three passes" | Lane/Gate/Judge → `hold` when pass 3 is still critical | bounded loop |
| 23 | "When the decision is merge, the lane posts the record, merges with `expectedHeadSha`, closes the issue and starts its next issue." | Lane/Merge → NextIssue | agent work (outside action), loop over issues |
| 24 | (engine) after the gate passed: an issue PR is merged, the version PR is released | Lane/AfterGate | (engine) router serving rows 23 and 26 |
| 25 | "A lane's last step hands back its repository's version pull request" | Lane/VersionPr | agent work |
| 26 | "Run the gate on it like any other pull request." | Lane/Gate (same composite, `prKind` = `version`) | reuse |
| 27 | "**You** merge it, then wait for the `publish` job … Confirm the new versions with `npm view`." | Lane/Release → `released` | agent work + wait |
| 28 | "A brand-new package: … Leave the version pull request … open … Comment `Waiting on human: first publish of <package>`" | Lane/Release → `firstPublish` → Lane/Hold | decision, agent work |
| 29 | "A 404 for a package that already exists … Comment the `npm trust github …` commands and 're-run the failed publish job'." | Lane/Release → `noTrust` → Lane/Hold | decision, agent work |
| 30 | "A pull request left open blocks the branch … The lane then stops for that repository and hands back." | Lane/Hold (comment `Waiting on human` with the exact steps) | agent work (outside action) |
| 31 | (engine) are issues left after the hold? | Lane/Remaining | (engine) data decision serving row 32 |
| 32 | "Ask the human for another branch name before starting the rest of that lane; never restart the branch over an open pull request." | Lane/AskBranch (form `branch`) → NextIssue; the same branch again is unusable (loop); declined: the lane stops | a person's step, asked-until-given loop |
| 33 | (engine) the lane's result to the run's shared data | Lane/Report → `released` / `held` | (engine) publish step serving row 34 |
| 34 | (engine) join the lanes and gather their results | Followup/Lanes (join), Followup/Collate | (engine) join serving step 6 |
| 35 | "Checkpoint the root ticket first: a `Progress:` comment with the table below, and `Waiting on human:` lines" | Followup/Handoff | agent work (outside action) |
| 36 | "Write a handoff note … only when the issues can't hold what is left … commit it in the session's root pull request." | Followup/Handoff (output `handoff.md`, plus the note in the repository when needed) | agent work |
| 37 | "comment one line on the root ticket linking the note; if the list is not empty, label the ticket `ready-for-human`. A Wayfinder ticket takes no triage label" | Followup/Handoff | agent work (outside action) |
| 38 | "report the same to the human, leading with what is blocked on them." | Followup/Handoff output `report.md`; root ends `waitingOnHuman` or `handedOff` | output |
| 39 | "CI flakes. Re-run only the failed jobs, and file the flake …" | Lane/Fix prompt | order of agent work |
| 40 | "Problems outside an issue's scope … become new issues … after a duplicate check." | Lane/Fix and Lane/Gate/Review prompts; output `filed` | agent work (outside action) |
| 41 | "Shared container. … own ports … own scratch clones … stop only processes you started …" | Lane/Fix and Review prompts | order of agent work |
| 42 | "Waiting. Use a background bash until-loop …" | Lane/Fix, Lane/Release prompts (the agent waits inside its step) | order of agent work |

## Ends

Followup (root):
- `handedOff` — everything merged and released; Waiting-on-human list empty.
- `waitingOnHuman` — handoff done, the list is not empty (a hold in any lane).
- `nothingToDo` — every named issue was set aside (closed, claimed, duplicate).
- `cancelled` — the human declined the scope form.
- `failed` — the tracker/root ticket cannot be read (Collect), a repository cannot be prepared (Prepare) or the handoff cannot be posted (Handoff).
- `childFailed` — a lane failed outright (its Hold comment could not be posted).

Lane (child):
- `released` — the lane released its repository (holds may still be listed for earlier issues).
- `held` — the lane stopped on a Waiting on human (issue PR, version PR, first publish, missing trusted publisher, failed work).

## Loops

1. Followup/Scope — asked until given: an answer naming neither a root ticket nor references is `unusable`, the form opens again.
2. Lane/NextIssue → Fix → Gate → Merge → NextIssue — one issue after another.
3. Lane/Gate: Review → Judge `critical` → ApplyFix `reverify` → Review — at most three passes, then `hold`.
4. Lane/AskBranch — asked until given: the blocked branch again (or empty) is `unusable`.

## Declined forms

- Followup/Scope declined → `cancelled`.
- Lane/AskBranch declined → the lane stops (`held`, rest of lane not started).

## Outside resources

| Resource | In the process | Fake (`fixtures/`) |
| --- | --- | --- |
| Issue tracker (GitHub issues, PRs, comments, labels, claims, CI checks) | parameter `tracker`: path to a JSON tracker; agents read/write it with Bash | `fixtures/tracker.json`, written by `fixtures/setup.sh` from `processes/Followup/scripted/tracker.json` (the stand-ins import the same JSON; `Lane/scripted/tracker.json` is a copy, checked equal by setup.sh) |
| `docs/process/README.md`, `merging.md`, `prevention.md`, `docs/agents/issue-tracker.md`, `docs/projects.md`, `docs/process/handoffs.md` | parameter `docs`: folder | `fixtures/docs/…` (short stubs) |
| LANE-BRIEF.md, REVIEWER-BRIEF.md | parameter `briefs`: folder | `fixtures/briefs/…` |
| Repositories (add_repo, clone, PUBLISHING.md / ci.yml) | parameter `repos`: folder of checkouts | `fixtures/repos/<name>/` (git init by setup.sh) |
| npm registry / publish job | in the tracker JSON (`npm`, `publish`) | `fixtures/tracker.json` |

Outside actions (claim, comment, merge, label, publish) are agent work on these fakes; none is dropped.

## Goals

Followup outcome: "Every named follow-up issue is merged and closed, or left waiting on human with exact steps; the root ticket holds a Progress checkpoint; the human has the report."
- "every named issue is checked and set into one ordered lane or set aside" — Collect
- "each repository is attached, its deferred bugs and release mechanics known" — Prepare
- "every lane ran to its end" — Lanes
- "the lanes' results are gathered" — Collate
- "the root ticket holds the checkpoint, the note when needed, the label, and the report exists" — Handoff
- "the human named the scope" — Scope

Lane outcome: "Each issue of the lane is merged and closed, or waiting on human; the repository is released or its release waits on human; the result is in shared data."
- "an issue is picked in order" — NextIssue
- "a PR with green CI is handed back" — Fix
- "the PR passed the gate or is held" — Gate
- "the issue is merged with its record and closed" — Merge (AfterGate routes)
- "the version PR is handed back" — VersionPr
- "the versions are published and confirmed" — Release
- "a blocked PR carries a Waiting on human comment" — Hold
- "the rest of the lane continues on a new branch, or stops" — Remaining, AskBranch
- "the lane's result is in shared data" — Report

Gate outcome: "The PR passed the gate (no findings, or findings fixed and re-verified) or is held for a human."
- "findings of a fresh reviewer exist for this pass" — Review
- "each finding is judged and a decision made" — Judge
- "the fixes are applied" — ApplyFix
- "the gate passed" — Passed
