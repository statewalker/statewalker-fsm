# RESULT

All 83 scripted paths passed (`verified` is true). The two `real-*` paths have not been run with a real agent.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       already-built (alreadyImplemented)
PASS       attention-pick-pr (readyForHuman)
PASS       bound-apply-needs-triage (checkFailed)
PASS       bound-apply-override (checkFailed)
PASS       bound-close-implemented (checkFailed)
PASS       bound-close-rejected-bug (checkFailed)
PASS       bound-close-rejected-enhancement (checkFailed)
PASS       bound-gather-context (checkFailed)
PASS       bound-grill (checkFailed)
PASS       bound-interpret-request (checkFailed)
PASS       bound-list-items (checkFailed)
PASS       bound-plan-override (checkFailed)
PASS       bound-post-agent-brief (checkFailed)
PASS       bound-post-human-brief (checkFailed)
PASS       bound-post-triage-notes (checkFailed)
PASS       bound-publish-rejection (checkFailed)
PASS       bound-read-item (checkFailed)
PASS       bound-recommend (checkFailed)
PASS       bound-record-rejection (checkFailed)
PASS       bound-resume-notes (checkFailed)
PASS       bound-start-triage (checkFailed)
PASS       bound-tell-setup (checkFailed)
PASS       bound-verify-claim (checkFailed)
PASS       bug-to-agent (readyForAgent)
PASS       direction-declined (needsTriage)
PASS       grill-blank-answer (needsInfo)
PASS       grill-declined (needsTriage)
PASS       grill-once (readyForHuman)
PASS       grill-same-answer (needsInfo)
PASS       grill-twice (readyForAgent)
PASS       list-empty (answered)
PASS       list-only (answered)
PASS       no-checkout (failed)
PASS       no-codebase (failed)
PASS       no-mapping (setupNeeded)
PASS       not-reproduced (rejectedBug)
PASS       override-bug-no-comment (rejectedBug)
PASS       override-built-no-comment (alreadyImplemented)
PASS       override-declined (declined)
PASS       override-enhancement-no-comment (rejectedEnhancement)
PASS       override-human-no-comment (readyForHuman)
PASS       override-needs-triage (needsTriage)
PASS       override-notes-changed (needsInfo)
PASS       override-notes-dropped (needsInfo)
PASS       override-with-brief (readyForAgent)
PASS       override-without-brief (readyForAgent)
PASS       rejected-push-again (rejectedEnhancement)
PASS       rejected-pushed (rejectedEnhancement)
PASS       rejected-unpushed (rejectedEnhancement)
PASS       resume-label-left (readyForAgent)
PASS       role-bug-refused (rejectedBug)
PASS       role-declined (needsTriage)
PASS       role-moved-directly (readyForAgent)
PASS       role-moved-while-waiting (readyForHuman)
PASS       role-one-reply (readyForAgent)
PASS       role-reopened (alreadyImplemented)
PASS       role-same-reply (rejectedEnhancement)
PASS       role-two-replies (readyForHuman)
PASS       roles-conflict-declined (declined)
PASS       roles-conflict-settled (needsTriage)
PASS       sendback-apply-needs-triage (needsTriage)
PASS       sendback-apply-override (readyForAgent)
PASS       sendback-close-implemented (alreadyImplemented)
PASS       sendback-close-rejected-bug (rejectedBug)
PASS       sendback-close-rejected-enhancement (rejectedEnhancement)
PASS       sendback-gather-context (readyForAgent)
PASS       sendback-grill (readyForAgent)
PASS       sendback-interpret-request (readyForAgent)
PASS       sendback-list-items (readyForHuman)
PASS       sendback-plan-override (readyForAgent)
PASS       sendback-post-agent-brief (readyForAgent)
PASS       sendback-post-human-brief (readyForHuman)
PASS       sendback-post-triage-notes (needsInfo)
PASS       sendback-publish-rejection (rejectedEnhancement)
PASS       sendback-read-item (readyForAgent)
PASS       sendback-recommend (readyForAgent)
PASS       sendback-record-rejection (rejectedEnhancement)
PASS       sendback-resume-notes (readyForAgent)
PASS       sendback-start-triage (readyForAgent)
PASS       sendback-tell-setup (setupNeeded)
PASS       sendback-verify-claim (readyForAgent)
PASS       too-little-detail (needsInfo)
PASS       verification-declined (needsTriage)
```

## Paths

| path | end |
| --- | --- |
| `already-built` | `alreadyImplemented` |
| `attention-pick-pr` | `readyForHuman` |
| `bound-apply-needs-triage` | `checkFailed` |
| `bound-apply-override` | `checkFailed` |
| `bound-close-implemented` | `checkFailed` |
| `bound-close-rejected-bug` | `checkFailed` |
| `bound-close-rejected-enhancement` | `checkFailed` |
| `bound-gather-context` | `checkFailed` |
| `bound-grill` | `checkFailed` |
| `bound-interpret-request` | `checkFailed` |
| `bound-list-items` | `checkFailed` |
| `bound-plan-override` | `checkFailed` |
| `bound-post-agent-brief` | `checkFailed` |
| `bound-post-human-brief` | `checkFailed` |
| `bound-post-triage-notes` | `checkFailed` |
| `bound-publish-rejection` | `checkFailed` |
| `bound-read-item` | `checkFailed` |
| `bound-recommend` | `checkFailed` |
| `bound-record-rejection` | `checkFailed` |
| `bound-resume-notes` | `checkFailed` |
| `bound-start-triage` | `checkFailed` |
| `bound-tell-setup` | `checkFailed` |
| `bound-verify-claim` | `checkFailed` |
| `bug-to-agent` | `readyForAgent` |
| `direction-declined` | `needsTriage` |
| `grill-blank-answer` | `needsInfo` |
| `grill-declined` | `needsTriage` |
| `grill-once` | `readyForHuman` |
| `grill-same-answer` | `needsInfo` |
| `grill-twice` | `readyForAgent` |
| `list-empty` | `answered` |
| `list-only` | `answered` |
| `no-checkout` | `failed` |
| `no-codebase` | `failed` |
| `no-mapping` | `setupNeeded` |
| `not-reproduced` | `rejectedBug` |
| `override-bug-no-comment` | `rejectedBug` |
| `override-built-no-comment` | `alreadyImplemented` |
| `override-declined` | `declined` |
| `override-enhancement-no-comment` | `rejectedEnhancement` |
| `override-human-no-comment` | `readyForHuman` |
| `override-needs-triage` | `needsTriage` |
| `override-notes-changed` | `needsInfo` |
| `override-notes-dropped` | `needsInfo` |
| `override-with-brief` | `readyForAgent` |
| `override-without-brief` | `readyForAgent` |
| `rejected-push-again` | `rejectedEnhancement` |
| `rejected-pushed` | `rejectedEnhancement` |
| `rejected-unpushed` | `rejectedEnhancement` |
| `resume-label-left` | `readyForAgent` |
| `role-bug-refused` | `rejectedBug` |
| `role-declined` | `needsTriage` |
| `role-moved-directly` | `readyForAgent` |
| `role-moved-while-waiting` | `readyForHuman` |
| `role-one-reply` | `readyForAgent` |
| `role-reopened` | `alreadyImplemented` |
| `role-same-reply` | `rejectedEnhancement` |
| `role-two-replies` | `readyForHuman` |
| `roles-conflict-declined` | `declined` |
| `roles-conflict-settled` | `needsTriage` |
| `sendback-apply-needs-triage` | `needsTriage` |
| `sendback-apply-override` | `readyForAgent` |
| `sendback-close-implemented` | `alreadyImplemented` |
| `sendback-close-rejected-bug` | `rejectedBug` |
| `sendback-close-rejected-enhancement` | `rejectedEnhancement` |
| `sendback-gather-context` | `readyForAgent` |
| `sendback-grill` | `readyForAgent` |
| `sendback-interpret-request` | `readyForAgent` |
| `sendback-list-items` | `readyForHuman` |
| `sendback-plan-override` | `readyForAgent` |
| `sendback-post-agent-brief` | `readyForAgent` |
| `sendback-post-human-brief` | `readyForHuman` |
| `sendback-post-triage-notes` | `needsInfo` |
| `sendback-publish-rejection` | `rejectedEnhancement` |
| `sendback-read-item` | `readyForAgent` |
| `sendback-recommend` | `readyForAgent` |
| `sendback-record-rejection` | `rejectedEnhancement` |
| `sendback-resume-notes` | `readyForAgent` |
| `sendback-start-triage` | `readyForAgent` |
| `sendback-tell-setup` | `setupNeeded` |
| `sendback-verify-claim` | `readyForAgent` |
| `too-little-detail` | `needsInfo` |
| `verification-declined` | `needsTriage` |
| `real-bug-to-agent` | not run (expects `readyForAgent`) |
| `real-grill-export` | not run (expects `readyForAgent`) |

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `Q-tracker` | Which issue tracker does the run work with (for example GitHub, GitLab, or markdown files in the repository), and how does it reach it (which command-line tool, which parameter names the project)? | The text names no tracker; it only says "the project issue tracker" and leaves the specifics to the tracker config. I would accept GitHub as the default, reached with the `gh` command-line tool, with the repository (owner/name) as a parameter that defaults to the current checkout's remote. Labels, PRs and `#42` references fit that. If the project's tracker config names another tracker, the config wins. | assume | expert |
| `Q-config` | Where are the issue-tracker config and the label mapping (which files or parameter), and what do they look like? | The text fixes no location or format. It says of the label mapping: "The mapping should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`." So take both as inputs to the run (a parameter pointing to the project's config files is fine). The config needs to say: which tracker and how to reach it, whether external PRs are a request surface, who counts as external, and how a bare `#42` resolves. The mapping is a simple table from the seven canonical roles (bug, enhancement, needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix) to the tracker's label strings. If the mapping is missing, do not guess: tell the user to run `/setup-matt-pocock-skills` and stop. | assume | expert |
| `Q-reference-docs` | AGENT-BRIEF.md and OUT-OF-SCOPE.md were not provided with the source. Can you provide them, or say where the run reads them? | I cannot supply their text here. The source links them by relative path ("[AGENT-BRIEF.md](AGENT-BRIEF.md)", "[OUT-OF-SCOPE.md](OUT-OF-SCOPE.md)"), so the run reads them from the same folder as the triage skill file. If they are absent, I would accept this minimum. Agent brief: category, summary, current behaviour, desired behaviour, key interfaces, testable acceptance criteria, and what is out of scope; describe behaviour and interfaces rather than file paths and line numbers, so that it stays durable. Out-of-scope entry: one markdown file per rejected concept in `.out-of-scope/`, with the decision, the reason, and links to the requests that asked for it; add to an existing file when the concept is already there. This fallback is practice, not text. | assume | expert |
| `Q-repo-publish` | Should changes to .out-of-scope/, GLOSSARY.md and ADRs stay as uncommitted files in the working copy, or be committed and pushed (to which branch)? A comment linking a new out-of-scope entry only works once that file is where the reporter can see it. | The text only says to write the files ("updating `GLOSSARY.md`/ADRs inline as decisions land", "write to `.out-of-scope/`, link to it from a comment, then close"); it asks for no commit or push. Leave glossary and ADR changes as uncommitted files in the working copy and tell the maintainer about them. For a new out-of-scope entry, the link must work for the reporter, so before posting the comment ask the maintainer to approve committing and pushing that file, to the default branch unless they name another. If they decline, put the reason in the comment itself, name the file path, and still close. Never push without that approval. | assume | expert |
| `Q-skills` | Will the grilling and domain-modeling skills be available to the run? If not, can you provide their instructions? | Assume they are available, since the text calls them by name: "call the Skill tool twice, for "grilling" and "domain-modeling"". I cannot supply their instructions. If they are missing, the text gives enough to proceed: ask the maintainer questions "a round of questions at a time", each with a recommended answer where possible (that part is practice), until nothing that affects the outcome is open; sharpen vague or conflicting domain terms against the glossary; and update `GLOSSARY.md`/ADRs as decisions land. Tell the maintainer the skills were not found. | assume | expert |
| `states:needs-info-wait` | After the triage notes are posted, does the run end, or does it stay open until the reporter replies? | The run ends; a later /triage resumes from the notes. The text has a section for this, "Resuming a previous session": "If prior triage notes exist on the issue or PR, read them, check whether the reporter has answered any outstanding questions", and replied items resurface in the bucket "`needs-info` with reporter activity since the last triage notes". | fact | expert |
| `states:needs-triage-first` | When an unlabeled item is triaged, is the needs-triage role applied in the tracker before the evaluation, or only the final role at the end? | needs-triage is applied first, then replaced by the final role. The text says "an unlabeled issue normally goes to `needs-triage` first; from there it moves to" the others, and the bucket defines `needs-triage` as "evaluation in progress". Apply it when triage of the picked item starts, so an interrupted session still shows as in progress; no comment is needed. A quick override skips this and applies the named role directly. | fact | expert |
| `states:verify-failed` | What happens when the claim fails verification or lacks the detail to be verified? | The maintainer chooses the state role again on the reported result. The text says "Report what happened" and calls insufficient detail only "a strong `needs-info` signal", not an automatic move, so recommend needs-info in that case and let the maintainer decide. For a failure, report what was tried and give a recommendation that fits. | fact | expert |
| `states:verify-enhancement` | What is verified for an enhancement issue with no code attached? The source says how to verify only a bug and a PR. | Nothing further; it goes on to grilling or its outcome. The text defines verification only for a bug and a PR, and for an enhancement the useful check, whether it already exists, was already done as the redundancy check in step 1. | assume | expert |
| `states:override-comment` | When the maintainer overrides to a role other than ready-for-agent, is that role's usual comment (brief, triage notes, closing explanation) posted too? | Yes, the same comment and close as in a full triage. The text says "Confirm what you're about to do (role changes, comment, close), then act", so the comment and close are part of the override. Show them in that confirmation so the maintainer can drop or change the comment. Only grilling is skipped, and only for ready-for-agent is the brief asked about first. | fact | expert |
| `gap:conflict:I58+I61` | Which rule wins: I58 sends an already implemented request straight to the wontfix of step 5; I61 waits for the maintainer's direction on every recommendation, which itself says whether the request is already implemented. Kept: wontfix is what is recommended, the maintainer still directs, and that direction skips verification and grilling.? | The kept reading is right: already implemented makes wontfix the recommendation, and the maintainer still directs. Step 2 has the recommendation include "whether it's already implemented" and then says "Wait for direction." Once the maintainer agrees, go straight to step 5 without verification or grilling: close with a comment pointing to where it lives, and do not write to `.out-of-scope/`. If the maintainer disagrees, continue with the direction they give. | fact | expert |
| `gap:conflict:I27+I93` | Which rule wins: I27 asks the maintainer about conflicting state roles before anything else; I93 applies a role the maintainer names directly. The override is more specific: the role named settles the conflict, and the plan to confirm flags it.? | The kept reading is right: the override wins, because the role the maintainer names settles the conflict that the question would have asked about. The confirmation ("Confirm what you're about to do (role changes, comment, close), then act") should flag the conflicting state roles and say that all of them are removed, leaving only the named one. In every other case, ask about the conflict before doing anything else. | fact | expert |
| `gap:conflict:I33+I79` | Which rule wins: needs-info is both where a triage run stops (I79) and a role the item leaves when the reporter replies (I33, I34). Kept: the run ends at needsInfo, the wait and the return belong to the item's lifecycle, and a later run resumes from the notes.? | The kept reading is right, and the two rules do not really conflict: the run ends at needs-info, while the wait and the return to `needs-triage` belong to the item's lifecycle. A later run finds the reply through the attention bucket or by the item being named, moves it back to `needs-triage` ("`needs-info` returns to `needs-triage` once the reporter replies"), and resumes from the notes without re-asking resolved questions. | fact | expert |

Questions left open: none.

## Assumptions

- `Q-tracker`: GitHub through `gh` is the default tracker, because the source names none; the project's config wins.
- `Q-config`: the tracker config and label mapping are inputs of the run, because the source fixes no location or format.
- `Q-reference-docs`: a minimum brief and out-of-scope entry format applies when `AGENT-BRIEF.md` or `OUT-OF-SCOPE.md` is absent, because neither was provided with the source. The files in `fixtures/repo/.claude/skills/triage/` are stand-ins, not the originals.
- `Q-repo-publish`: glossary and ADR edits stay uncommitted, and the out-of-scope entry is pushed only with the maintainer's approval, because the source asks for no commit but its link must work for the reporter.
- `Q-skills`: the grilling and domain-modeling skills are available, because the source calls them by name; their instructions were not provided, and the fixtures hold stubs.
- `states:verify-enhancement`: nothing is run for an enhancement issue with no code, because the source defines verification only for a bug and a PR.
- The model also assumes that a human implementer, outside the run, takes `readyForHuman` items.

## Outside resources and fakes

| resource | fake |
| --- | --- |
| issue tracker | `fixtures/bin/gh`, backed by `fixtures/.server/` |
| tracker config and label mapping | path parameters and `fixtures/repo/docs/agents/` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | stand-ins in `fixtures/repo/.claude/skills/triage/` |
| `.out-of-scope/` | `fixtures/repo/.out-of-scope/`, with a bare remote built by `fixtures/setup.sh` |
| codebase | the git repository `fixtures/repo`, with a branch per pull request |
| glossary and ADRs | `fixtures/repo/GLOSSARY.md`, `fixtures/repo/docs/adr/` |
| `/setup-matt-pocock-skills` | none: the run only names it |
| grilling and domain-modeling skills | stubs in `fixtures/repo/.claude/skills/` |

Verifying a pull request checks out and runs the contributor's code. The model asks for a throwaway copy of the repository; a copy alone does not sandbox that code, so run real triage of external PRs in an isolated environment.

## Ambiguities and decisions

- Already implemented goes straight to wontfix, but every recommendation waits for direction: wontfix is recommended and the maintainer still directs; agreement skips verification and grilling.
- Conflicting roles are asked about first, but an override applies a role directly: the named role settles the conflict and the plan flags it.
- needs-info both ends a run and is left on a reply: the run ends at `needsInfo`; a later run resumes from the notes.
- needs-triage timing: it is applied when triage of an item starts.
- Failed or thin verification: the maintainer chooses the state role again.
- Override to a role other than ready-for-agent: the usual comment and close are part of it, and can be dropped or changed at confirmation.

## Coverage

No path takes these `state:event` pairs:

| pair | why |
| --- | --- |
| `ItemRoles/Unlabeled:readyForHuman` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/Unlabeled:alreadyImplemented` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/Unlabeled:rejectedBug` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/Unlabeled:rejectedEnhancement` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/NeedsInfo:readyForAgent` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/NeedsInfo:alreadyImplemented` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/NeedsInfo:rejectedBug` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |
| `ItemRoles/NeedsInfo:rejectedEnhancement` | a gap to fill: a maintainer's move that needs no real agent or outside system, only one more scripted path |

## Code

| process | table leaves | rules | `${}` | `spawn` | `write` | code lines |
| --- | --- | --- | --- | --- | --- | --- |
| `Triage` | 36 | 62 | 29 | 0 | 0 | 0 |
| `ItemRoles` | 3 | 21 | 4 | 0 | 0 | 0 |

Lines of code left (triggers, handlers, coded stand-ins): 0. There is no residue.

## Next step

Run the paths with the real agent: `check.sh <work> claude real-bug-to-agent`, then `check.sh <work> claude real-grill-export`.
