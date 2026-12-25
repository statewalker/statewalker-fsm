# RESULT — s5-report-generation (skill variant a)

Processes: `processes/Report` (root) and `processes/Section` (one child per section). Mapping: `MAPPING.md`.

## Scripted paths — `logs/check/summary.txt`

```
PASS       brief-unusable (approved)
PASS       cancel-brief (abandoned)
PASS       cancel-final (abandoned)
PASS       cancel-outline (abandoned)
PASS       draft-bound (abandoned)
PASS       final-changes (approved)
PASS       frame-bound (checkFailed)
PASS       happy (approved)
PASS       outline-bound (checkFailed)
PASS       outline-revise (approved)
PASS       review-bound (abandoned)
PASS       section-loops (approved)
```

12/12 PASS, no AMBIGUOUS.

## Real agent — `logs/check/summary-claude-real-outline-revise.txt`

```
PASS       real-outline-revise (approved)
  agent    Outline.1, Outline.2, Frame.1, and per section Draft.1, Review.1: claude
```

- Path `paths/real-outline-revise.json`. The brief is "Moving the API to HTTP/3" for platform engineers, with 2 questions. The requester sends the outline back with "Add a bullet about the rollback plan to section 2.", then approves the outline and the report. It ended `approved`.
- Loop taken: the outline send-back, driven by the requester. The assistant's second outline adds to section 2 "Rollback plan: stop advertising HTTP/3 by sending Alt-Svc: clear …" (outline.md). The report's section 2 has a `### Rollback plan` subsection.
- No reviewer loop: both reviewers returned `{"verdict":"accept"}` at once. The section fix loop and its two-round bound are tested only with stand-ins.
- What the files showed: report.md has `# <title>`, `## Introduction`, both sections under `## <heading>` in outline order (`### ` subheads only, as the prompt asked), `## Conclusion`, and `## Appendix: remaining reviewer notes` → "No remaining reviewer notes."
- Where it differed from the stand-in: the agent wrote much longer text. Its headings are its own ("Case for HTTP/3"), not the question. The introduction says that the report "contains no measurements of our own traffic", which honestly marks the assumption. No fake mechanics leaked to the requester's views.
- Scripted run of the same path: it failed only on `Rollback`, because the stand-in does not model free-text comments (testing.md allows this).

## Runs it took

- `validate`: 3 standalone runs (chart-only, code, after the fix), plus one inside each check.sh.
- `check.sh`: 4 runs: all paths ×2, the real path scripted ×1, the real path with claude ×1.

## Outside resources

None. The source names no repository, tracker or URL. The agents work from the brief and their own knowledge. There are no fixtures.

## Ambiguities and decisions (notes)

- **Brief decline.** The source is silent on it. It goes to `abandoned` with `cancelledAt: "brief"`. All three cancel points set `cancelledAt` (brief, outline, final), not `status: "withdrawn"`.
- **A section that cannot be written** (its checks fail three times, or its agent times out). `Section` → `Broken` → `failed`. The parent then gets `childFailed` → `Incomplete` → `abandoned` with `missing: [<spawn keys>]`. This follows patterns.md fan-out 6: "the source's non-success end". The source defines `abandoned` only as the requester cancelling.
- **Loops with no person.** They are bounded at 3 tries (`recheck` twice, then `checkFailed`):
  - Outline and Frame end the root `checkFailed`, an added end.
  - Draft and Review count invalid verdicts and unchanged files in `bounces`, and the third ends at `Broken`.
- **"After two rounds of fixes"** means 2 fix requests. A third `fix` verdict is accepted as it stands, and its notes become `finalNotes` → `shared/notes/<n>.json` → appendix. A clean accept keeps no notes.
- **"Asks for changes to named sections".** There is one comments field for all the named sections. Sections are named by number or heading, comma-separated, and an unknown name or empty comments re-asks (`unclear`). A redone section is a new child (`section-<n>-r<visit>`) that gets `change` and `previous` (its accepted text). Its reviewer rounds start again.
- **"Sections are joined"** is assigned to no one, so code does it (`Gather`, `Assemble`) (assumed). The intro and conclusion are the assistant's (`Frame`). On a re-assembly `Frame` runs again over the new body.
- **Up to eight questions.** 0 or more than 8 re-asks the brief (`unusable`), with no bound (a person).
- **Outline send-back.** Its loop is unbounded ("until it is approved"). A send-back without comments re-asks (`unclear`).
- **Roles.** The assistant is one agent role, used for both Outline and Frame. Writer and reviewer are per section. Code steps have no role.

## Untested

- An agent `failed` or `timedOut` of Outline/Frame: these go to root ends `failed`/`timedOut`. No honest input fails them, so there is no path.
- Section `timedOut` → `Broken`: no path (an agent `timedOut`).
- The Frame check's wrong-once is covered in section-loops. With four checks, the wrong-once paths are Outline, Draft and Review, plus Frame in the same path. All 4 bounds have their own path.
- Real agent: the section reviewer's fix loop and its bound, the final-approval changes loop, and the checks' wrong-once paths ran with stand-ins only.
- `cancelledAt` for a decline that passes through a re-ask (`unclear`) is not separately tested. It goes through the same trigger.
