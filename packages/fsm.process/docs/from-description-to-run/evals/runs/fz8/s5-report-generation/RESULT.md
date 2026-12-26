# RESULT

Every path passed (`verified` = true). The paths ran on stand-ins; no run with a real agent was made.

## Check summary (`logs/check/summary.txt`)

```
MAPPING.md: ok
PASS       approved (approved)
PASS       bound-propose-outline (checkFailed)
PASS       decline-approve-outline (abandoned)
PASS       decline-give-brief (abandoned)
PASS       invalid-then-cancel (abandoned)
PASS       kept-as-is (approved)
PASS       outline-repeat (approved)
PASS       report-repeat (approved)
PASS       section-failed (childFailed)
PASS       sendback-propose-outline (approved)
```

`MAPPING.md` maps the source to the states. The processes are in `processes/`, the paths in `paths/`.

## Paths

| path | end reached |
| --- | --- |
| `paths/approved.json` | `approved` |
| `paths/bound-propose-outline.json` | `checkFailed` |
| `paths/decline-approve-outline.json` | `abandoned` |
| `paths/decline-give-brief.json` | `abandoned` |
| `paths/invalid-then-cancel.json` | `abandoned` |
| `paths/kept-as-is.json` | `approved` |
| `paths/outline-repeat.json` | `approved` |
| `paths/report-repeat.json` | `approved` |
| `paths/section-failed.json` | `childFailed` |
| `paths/sendback-propose-outline.json` | `approved` |

`paths/real-straight.json` and `paths/real-outline-sent-back.json` are for a real agent and are not in this summary: not run.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| data:change-request-content | When the requester asks for changes, do they give only the section names, or also say what to change in each one? | The section names and a comment on what to change in each. This is practice, not text: the text only says "asks for changes to named sections", but a writer cannot revise a section usefully without knowing what the requester wants changed. | fact | expert |
| states:condition:ReviewSection | After the second round of fixes, does the reviewer check the section once more to say which notes remain, or is it accepted without another check, keeping the notes of the last review? | The reviewer checks it once more; what they still list is kept as the remaining notes. The text does not spell out this last check, but it keeps the reviewer's "remaining notes", and only a check after the second fix can tell which notes remain rather than listing points already fixed. This last check never leads to a third round of fixes: the section is accepted either way. | assume | expert |
| states:bound:ProposeOutline | How many times in all may an AI agent try a step (the outline, a section, a review, the introduction and conclusion) when its result fails the automatic check of its form, before the work ends as failed? | 3 tries in all for each step. This is practice, not text: the text gives no such limit, and a result that fails a check of its form three times is unlikely to be put right by more tries. This limit is separate from the two rounds of fixes on a section and from the requester's outline revisions. | fact | expert |
| gap:conflict:I21+I24 | Which rule wins: When the reviewer still lists fixes after two rounds of fixes, I21 sends the section back to the writer and I24 accepts it as it is; I24 is the more specific and wins.? | The more specific rule (I24) wins: "After two rounds of fixes the section is accepted as it is, with the reviewer's remaining notes kept beside it." The section goes back to the writer only while fewer than two rounds of fixes have been done. | fact | expert |
| gap:conflict:I14+I36 | Which rule wins: I14 revises the outline until it is approved, I36 lets the requester cancel at the outline; I36 is the more specific and wins, so the loop ends on approval or on a cancel.? | The more specific rule (I36) wins: the report ends "abandoned when the requester cancels at the outline or at the final approval". The outline loop therefore ends on approval or on a cancel, with no limit on the number of revisions. | fact | expert |

No question is left open.

### Assumptions

- `states:condition:ReviewSection`: The reviewer checks it once more; what they still list is kept as the remaining notes. The text does not spell out this last check, but it keeps the reviewer's "remaining notes", and only a check after the second fix can tell which notes remain rather than listing points already fixed. This last check never leads to a third round of fixes: the section is accepted either way.

## Outside resources

None: the source names no outside system, so there are no fakes.

## Ambiguities of the source and the decisions taken

- "asks for changes to named sections" does not say what to change: the requester gives the section names and a comment on each.
- "After two rounds of fixes the section is accepted as it is" does not say whether it is checked once more: the reviewer checks once more, and what is still listed is kept as the remaining notes.
- No limit is given for an agent result that fails its form check: 3 tries in all for each step.
- "the writer revises" against the two-round limit: the limit wins.
- "revises it until it is approved" against the cancel at the outline: the cancel wins; the number of revisions has no limit.

## Coverage

`logs/coverage.json` lists no `untaken` pair (`untaken` is empty) and no untraced path.

### Untested

The paths' `state:event` pairs do not include these routes, although `untaken` does not list them:

- `revise` and `checkFailed` in `DraftSection`, `ReviewSection` and `WriteIntroductionAndConclusion`: only the outline's check bound is run (`bound-propose-outline`).
- The `failed` end from any agent state other than through a section's child (`section-failed` runs `DraftSection:failed`, which ends the root on `childFailed`), so the root's own `failed` end is not run.
- Every `timedOut` end: it needs a real agent running out of time.
- Real agents' outputs: whether the prompts produce results that pass the checks.

## Code

Style: tables

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort | triggers | handlers | coded stand-ins |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TechnicalReport` | 8 | 14 | 7 | 1 | 2 | normal 2 | medium 2 | 0 | 0 | 0 |
| `SectionWriting` | 3 | 5 | 0 | 0 | 1 | normal 2 | medium 2 | 0 | 0 | 0 |

In all: 0 lines of code left (triggers, handlers, coded stand-ins), 7 `${}`, 1 `spawn`, 3 `write`. There is no residue.

## Next step

Run a path with the real agent: `check.sh <work> claude real-straight` (then `real-outline-sent-back`).
