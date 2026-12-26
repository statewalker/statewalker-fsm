# RESULT: the triage skill as the process `Triage`

**Every path run passed** (`verified` is true): 26 of 26. The two `real-*` paths, which need a real agent, were not run.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
PASS       bound-list-attention (checkFailed)
PASS       brief-guide-missing (referenceMissing)
PASS       decline-pick-issue (listed)
PASS       decline-resolve-conflict (unchanged)
PASS       grilling-declined (needsTriage)
PASS       grilling-repeat (readyForAgent)
PASS       item-missing (failed)
PASS       list-declined (listed)
PASS       out-of-scope-guide-missing (referenceMissing)
PASS       override-conflict-wontfix (wontfix)
PASS       override-no-brief (readyForAgent)
PASS       override-refused (unchanged)
PASS       picked-grilling-needs-info (needsInfo)
PASS       ready-for-agent (readyForAgent)
PASS       ready-for-human (readyForHuman)
PASS       reread-repeat (needsTriage)
PASS       sendback-close-issue (wontfix)
PASS       sendback-grill (readyForAgent)
PASS       sendback-hand-to-human (readyForHuman)
PASS       sendback-list-attention (listed)
PASS       sendback-post-triage-notes (needsInfo)
PASS       sendback-start-evaluation (readyForAgent)
PASS       setup-missing (setupMissing)
PASS       unconfirmed-repeat (needsInfo)
PASS       wontfix-implemented (wontfix)
PASS       wontfix-rejected-enhancement (wontfix)
```

## Paths

| path | end | result |
| --- | --- | --- |
| `bound-list-attention` | `checkFailed` | passed |
| `brief-guide-missing` | `referenceMissing` | passed |
| `decline-pick-issue` | `listed` | passed |
| `decline-resolve-conflict` | `unchanged` | passed |
| `grilling-declined` | `needsTriage` | passed |
| `grilling-repeat` | `readyForAgent` | passed |
| `item-missing` | `failed` | passed |
| `list-declined` | `listed` | passed |
| `out-of-scope-guide-missing` | `referenceMissing` | passed |
| `override-conflict-wontfix` | `wontfix` | passed |
| `override-no-brief` | `readyForAgent` | passed |
| `override-refused` | `unchanged` | passed |
| `picked-grilling-needs-info` | `needsInfo` | passed |
| `ready-for-agent` | `readyForAgent` | passed |
| `ready-for-human` | `readyForHuman` | passed |
| `real-bug` | `readyForAgent` | not run: real agent |
| `real-grilling` | `readyForAgent` | not run: real agent |
| `reread-repeat` | `needsTriage` | passed |
| `sendback-close-issue` | `wontfix` | passed |
| `sendback-grill` | `readyForAgent` | passed |
| `sendback-hand-to-human` | `readyForHuman` | passed |
| `sendback-list-attention` | `listed` | passed |
| `sendback-post-triage-notes` | `needsInfo` | passed |
| `sendback-start-evaluation` | `readyForAgent` | passed |
| `setup-missing` | `setupMissing` | passed |
| `unconfirmed-repeat` | `needsInfo` | passed |
| `wontfix-implemented` | `wontfix` | passed |
| `wontfix-rejected-enhancement` | `wontfix` | passed |

No path ends on `timedOut`. `failed` is reached by `item-missing` only, and `checkFailed` by `bound-list-attention` only.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-is-grilled` | When a request needs fleshing out, who answers the grilling questions: the maintainer in the session, or the reporter? | maintainer. The grilling is a live, in-session exchange ("a round of questions at a time", updating GLOSSARY.md/ADRs "inline as decisions land"). The reporter is reached separately, through the needs-info comment: "What we still need from you (@reporter)", with what grilling resolved captured under "established so far". | fact | expert |
| `outside-tracker-access` | Which issue tracker does triage work on, how does an agent reach it (for example the GitHub `gh` CLI), and where is the issue-tracker config with the role-to-label mapping? Without an answer, the tracker, its command-line tool and the config path are parameters of the run. | Keep the tracker, its command-line tool and the config path as parameters of the run. The text names no particular tracker; it only says there is an "issue-tracker config" and that the role-to-label mapping "should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`". GitHub with the `gh` CLI is a reasonable default. If the mapping is missing, stop and give that message rather than guess labels. | assume | expert |
| `outside-reference-files` | AGENT-BRIEF.md and OUT-OF-SCOPE.md are linked but not included with the source. Can you provide them, or should the run read them from a path given as a parameter? Without them, the format of the agent brief and of an out-of-scope file is not specified. | Read them from a path given as a parameter; I cannot supply their contents here. They sit beside the skill file (the links are relative), so that is the sensible default location. If they cannot be read, tell the maintainer rather than invent a format. | assume | expert |
| `outside-repo-publish` | After writing a `.out-of-scope/` file, GLOSSARY.md or an ADR, should the run commit and push it, or leave it uncommitted in the working tree for you? The comment linking to an out-of-scope file only resolves for readers once that file is pushed. Without an answer, the run leaves the files uncommitted. | Leave the files uncommitted in the working tree and tell the maintainer which files were written; the text asks only to write them, and pushing to the repository is the maintainer's decision. For an out-of-scope file, also remind them that the link in the comment resolves only once the file is pushed. | assume | expert |
| `outside-new-issue` | The disclaimer rule covers every comment "or issue" posted during triage, but no step creates an issue. Does triage ever open new issues, and if so at which point? Without an answer, the run creates none. | No, the run creates none. No step in the text opens an issue; triage works on existing issues and PRs. The words "comment or issue" only make the disclaimer rule cover an issue if the maintainer ever explicitly asks for one. | fact | expert |
| `states:verification-failed` | When verification fails or finds insufficient detail, the source only says to report it. What happens next? | The maintainer reads the report and directs again. The text says "Report what happened" and calls insufficient detail only "a strong `needs-info` signal", not an automatic move, so the report should recommend needs-info in that case and leave the decision to the maintainer. | assume | expert |
| `states:direct-outcome` | Can the maintainer's direction after the recommendation apply an outcome at once (for example an already implemented wontfix), or is the claim always verified first? | The maintainer chooses: verify first or apply now. The text says "Wait for direction" after the recommendation and "The maintainer can override at any time"; verification is the normal next step when they do not direct otherwise. | assume | expert |
| `states:verify-enhancement` | The source says how to verify a bug and a PR. How is the claim of an enhancement issue without code verified? | Confirm in the codebase that the requested behavior is absent and the described current behavior is right. The text says to check that "the claim holds up" and exempts no category; this is light work that can reuse the redundancy check from step 1. | assume | expert |
| `states:unlabeled-first` | An unlabeled issue normally goes to needs-triage first. Does the run write that label when it starts evaluating the issue, or only the final state role? | Write needs-triage when the evaluation starts, then replace it. The text says "an unlabeled issue normally goes to `needs-triage` first; from there it moves to" the others, and describes `needs-triage` as "evaluation in progress", so an interrupted triage stays visible in the right bucket. A quick override is the exception: it applies the requested role directly. | fact | expert |
| `gap:conflict:I33+I73` | Which rule wins: An unusual transition is flagged and asked about, but an override is trusted and applied directly. The override rule is the more specific: the flag is shown in the override's own confirmation, with no second question.? | The override rule wins: show the flag in the override's own confirmation, with no second question. That one confirmation satisfies both "flag transitions that look unusual and ask before proceeding" and "Confirm what you're about to do (role changes, comment, close), then act". | assume | expert |
| `gap:conflict:I22+I73` | Which rule wins: An override is applied directly, but conflicting state roles are asked about before anything else. The conflict rule is the more specific: the conflict is settled first, then the override is confirmed.? | The conflict rule wins: the conflict is settled first, then the override is confirmed. The text says "If state roles conflict, flag it and ask the maintainer before doing anything else." | fact | expert |
| `gap:conflict:I64+I76` | Which rule wins: ready-for-agent always posts an agent brief, but without a grilling session the maintainer is asked whether they want one. The question belongs to the quick override: a full triage that needed no grilling posts the brief.? | Yes, the question belongs to the quick override only. It appears under "Quick state override", straight after "Skip grilling". A full triage that needed no grilling ("Grill (if needed)") follows step 5: "`ready-for-agent`: post an agent brief comment". In an override, post a brief only if the maintainer says they want one. | fact | expert |
| `states:decline-after:AnswerQuestions` | When a request needs fleshing out, who answers the grilling questions: the maintainer in the session, or the reporter? | maintainer. The grilling is a live, in-session exchange ("a round of questions at a time", updating GLOSSARY.md/ADRs "inline as decisions land"). The reporter is reached separately, through the needs-info comment: "What we still need from you (@reporter)", with what grilling resolved captured under "established so far". | fact | expert |

The last row carries the question and answer of `cast:who-is-grilled`, under the id of a different question that was merged into it. That question is still open.

### Assumptions

Each `assume` row above is an assumption of the result:

- `outside-tracker-access`: the source names no tracker, tool or config path.
- `outside-reference-files`: the two linked guides were not supplied.
- `outside-repo-publish`: the source says to write the files, not to commit or push them.
- `states:verification-failed`: the source says only to report the result.
- `states:direct-outcome`: the source allows an override at any time and names no rule for applying before verification.
- `states:verify-enhancement`: the source says how to verify bugs and PRs only.
- `gap:conflict:I33+I73`: two rules of the source conflict, and the source names no order.

### Open questions

- `states:decline-after:AnswerQuestions`: "The maintainer has directed an outcome (say ready-for-agent) and then stops answering partway through the grilling. In which state does the run leave the issue?" It was never answered. The chart applies `needs-triage`, with a comment on partial progress if worth keeping (`KeepNeedsTriage`). The other option was to write nothing more and end `unchanged`. **Please confirm which you want.**

## Outside resources and fakes

| resource | fake |
| --- | --- |
| issue tracker through `gh` | `fixtures/bin/gh`, `fixtures/.server/gh.js`, `fixtures/.server/issues.json` |
| issue-tracker config | `fixtures/config/issue-tracker.md` |
| `AGENT-BRIEF.md`, `OUT-OF-SCOPE.md` | `fixtures/guides/` (stand-ins, not the real guides) |
| codebase, glossary, ADRs, `.out-of-scope/`, the two skills | `fixtures/repo/` |
| `/setup-matt-pocock-skills` | none: the run only names it |

`fixtures/setup.sh` prepares them.

## Ambiguities and decisions

| ambiguity | decision |
| --- | --- |
| unusual-transition flag against "apply the role directly" | flagged inside the override's one confirmation |
| override against "ask before doing anything else" on conflicting roles | the conflict is settled first |
| "ask whether they want to write an agent brief" | asked in the quick override only; a full triage posts the brief |
| what follows a failed or insufficient verification | back to the maintainer's direction |
| whether an outcome may be applied before verification | the maintainer chooses |
| verifying an enhancement without code | confirm in the codebase that the behavior is absent |
| when `needs-triage` is written | on starting to evaluate an unlabeled item; never by a quick override |
| "`needs-info` returns to `needs-triage` once the reporter replies" | **no label is written for this**; the move from a replied `needs-info` item counts as usual. `model/outside.json` had expected the label to be written here too, so check that this is what you want |
| which transitions "look unusual" | usual: from `needs-triage`, or from `needs-info` after a reply; all others are flagged |
| a needed guide can't be read (no such end in the source) | end `referenceMissing`, nothing applied |
| grilling stopped partway | `needs-triage` (open, above) |
| new issues | none are created |

## Coverage

Routes no path takes (`logs/coverage.json`, `untaken`). All three are gaps that a scripted path could fill; none needs a real agent or outside system.

| pair | why untaken |
| --- | --- |
| `Triage/ResolveConflict:conflictResolved` | gap: no path resolves conflicting roles in a full triage, only in an override |
| `Triage/GiveDirection:unchanged` | gap: no path has the maintainer decline to direct |
| `Triage/ConfirmTransition:unchanged` | gap: no path has the maintainer decline an unusual transition |

Also untested: the `timedOut` end, the agent prompts with a real agent, and behavior against a real tracker and the real guides.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | triggers | handlers | coded stand-ins |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Triage` | 27 | 51 | 21 | 0 | 2 | 0 | 0 | 0 |

Lines of code left: 0. There is no residue. The test player is 105 lines, and the stand-ins are 47 rows.

## Next step

Run the process with the real agent: `check.sh <work> claude real-bug`. Then do the same with `real-grilling`.

## Files

- `MAPPING.md`
- `RESULT.md`
- `fixtures/.server/gh.js`
- `fixtures/.server/issues.json`
- `fixtures/bin/gh`
- `fixtures/config/issue-tracker.md`
- `fixtures/guides/AGENT-BRIEF.md`
- `fixtures/guides/OUT-OF-SCOPE.md`
- `fixtures/repo/.claude/skills/domain-modeling/SKILL.md`
- `fixtures/repo/.claude/skills/grilling/SKILL.md`
- `fixtures/repo/.out-of-scope/dark-mode.md`
- `fixtures/repo/GLOSSARY.md`
- `fixtures/repo/data/sample.csv`
- `fixtures/repo/docs/adr/0001-plain-text-formats.md`
- `fixtures/repo/src/export.js`
- `fixtures/setup.sh`
- `logs/chart-texts.json`
- `logs/check/bound-list-attention.trace.json`
- `logs/check/brief-guide-missing.trace.json`
- `logs/check/decline-pick-issue.trace.json`
- `logs/check/decline-resolve-conflict.trace.json`
- `logs/check/exit.txt`
- `logs/check/grilling-declined.trace.json`
- `logs/check/grilling-repeat.trace.json`
- `logs/check/item-missing.trace.json`
- `logs/check/list-declined.trace.json`
- `logs/check/out-of-scope-guide-missing.trace.json`
- `logs/check/override-conflict-wontfix.trace.json`
- `logs/check/override-no-brief.trace.json`
- `logs/check/override-refused.trace.json`
- `logs/check/picked-grilling-needs-info.trace.json`
- `logs/check/ready-for-agent.trace.json`
- `logs/check/ready-for-human.trace.json`
- `logs/check/reread-repeat.trace.json`
- `logs/check/sendback-close-issue.trace.json`
- `logs/check/sendback-grill.trace.json`
- `logs/check/sendback-hand-to-human.trace.json`
- `logs/check/sendback-list-attention.trace.json`
- `logs/check/sendback-post-triage-notes.trace.json`
- `logs/check/sendback-start-evaluation.trace.json`
- `logs/check/setup-missing.trace.json`
- `logs/check/summary.txt`
- `logs/check/unconfirmed-repeat.trace.json`
- `logs/check/wontfix-implemented.trace.json`
- `logs/check/wontfix-rejected-enhancement.trace.json`
- `logs/code-size.json`
- `logs/coverage.json`
- `logs/mapping.txt`
- `logs/residue.json`
- `logs/validate.txt`
- `paths/bound-list-attention.json`
- `paths/brief-guide-missing.json`
- `paths/decline-pick-issue.json`
- `paths/decline-resolve-conflict.json`
- `paths/grilling-declined.json`
- `paths/grilling-repeat.json`
- `paths/item-missing.json`
- `paths/list-declined.json`
- `paths/out-of-scope-guide-missing.json`
- `paths/override-conflict-wontfix.json`
- `paths/override-no-brief.json`
- `paths/override-refused.json`
- `paths/picked-grilling-needs-info.json`
- `paths/ready-for-agent.json`
- `paths/ready-for-human.json`
- `paths/real-bug.json`
- `paths/real-grilling.json`
- `paths/reread-repeat.json`
- `paths/sendback-close-issue.json`
- `paths/sendback-grill.json`
- `paths/sendback-hand-to-human.json`
- `paths/sendback-list-attention.json`
- `paths/sendback-post-triage-notes.json`
- `paths/sendback-start-evaluation.json`
- `paths/setup-missing.json`
- `paths/unconfirmed-repeat.json`
- `paths/wontfix-implemented.json`
- `paths/wontfix-rejected-enhancement.json`
- `processes/Triage/lib/standins.ts`
- `processes/Triage/process.fsm.json`
- `processes/Triage/process.json`
- `processes/Triage/prompts/CloseIssue.md`
- `processes/Triage/prompts/ExploreCodebase.md`
- `processes/Triage/prompts/Grill.md`
- `processes/Triage/prompts/HandToAgent.md`
- `processes/Triage/prompts/HandToHuman.md`
- `processes/Triage/prompts/KeepNeedsTriage.md`
- `processes/Triage/prompts/ListAttention.md`
- `processes/Triage/prompts/PostTriageNotes.md`
- `processes/Triage/prompts/ReadIssue.md`
- `processes/Triage/prompts/ReadRequest.md`
- `processes/Triage/prompts/Recommend.md`
- `processes/Triage/prompts/ReviewNotes.md`
- `processes/Triage/prompts/StartEvaluation.md`
- `processes/Triage/prompts/VerifyClaim.md`
- `processes/Triage/scripted/index.ts`
- `processes/Triage/scripted/standins.json`
