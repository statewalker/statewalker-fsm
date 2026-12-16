# Evaluation: s5-report-generation, iteration 12

Rerun by the evaluator on copies, with a frozen copy of the skill's scripts (`/tmp/claude-0/s/095379950585/scratchpad/eval-i12/s5-report-generation/{scripts,a,b}`), `FSM_CLI=packages/fsm.process/scripts/cli.mjs`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `a/logs/check/validate.txt`: `valid: Report, Section`, no `error`/`warning` lines. Build succeeded: `build.txt` gives hashes for Report and Section. Every agent state has a prompt (no `MISSING PROMPT`). |
| C2 | 3 | `check.sh a` and `check.sh b` both gave 8/8 PASS. Every expected path is covered and passes: happy (`happy`, approved); outline sent back (`loops` twice, `outline-recheck` once); a section with two fix rounds (`loops`: `root.2/Review:fix ×2 → accepted`, notes in the appendix); final changes to one section (`loops`: `redo: [1]`, 4th child `section-1-r2`, `root.4/Review: 1`); cancel at the outline (`cancel-outline`) and at the final approval (`outline-recheck`, `status: cancelledAtFinal`). Extra paths: checkFailed, failed, childFailed, cancel at the brief. No `AMBIGUOUS` line. One gap: no scripted path pins a section accepted after a single fix. |
| C3 | 3 | MAPPING.md rows 1–5b quote every sentence of the source. Brief, outline plus approval loop, parallel sections with a writer/reviewer loop bounded at two fix rounds, notes kept, assembly in outline order, intro and conclusion, appendix, final approval re-running only the named sections, ends approved/abandoned: all are in `Report/process.fsm.json` and `Section/process.fsm.json`. Engine-only ends (`checkFailed`, `failed`, `childFailed`) and the brief decline sent to `abandoned` are marked as such in MAPPING.md ("Sentences moved or left out"). Nothing is invented. |
| C4 | 3 | Requester steps are `asks` (brief, outlineReview, final). Data decisions are triggers (`Report/triggers/report.ts`). Sections are spawned children, one per section, all at once (`handlers/main/report.ts:42-64`, keys `section-<n>-r<round>`). Results reach the parent through shared `sections/<n>.md` and `sections/<n>.json` (`Section/handlers/main/section.ts:58-64`), read by `Collect`. Agents have prompts, stand-ins and `Write` where they write files (WriteFrame, Section/Draft); the reviewer has `Read` only. The source has no waits. |
| C5 | 2 | Descriptions are imperatives and outcomes are checkable. Two minor issues. (1) The root outcome says report.md holds "an appendix of remaining reviewer notes", but `Assemble`'s outcome and code (`report.ts:89`) write it only when notes remain, so the root outcome is false on the happy path. (2) Some event descriptions join two facts: `Review.accepted` ("accepted, or two rounds ... spent") and `FinalApproval.unusable` ("not in the outline, or no change is given"). Each composite's outcome is produced by its children (Section: Publish writes the shared files). |
| C6 | 3 | Triggers read only the keys they watch (for example `DraftOutline` watches `var:outline`, `var:brief` and `var:outlineTries`, `report.ts:69`) and return one event at a time. Spawn keys are fixed per section and round. `assembled = ctx.visit` sets a value rather than incrementing one. The outline check is bounded at 3 and the review at 2 fix rounds. The only import is `@statewalker/fsm.process/triggers`. One point to note, not marked down because the skill is unclear here (first finding): the writer's revision after a `fix` is not checked for an unchanged file (code.md:136). |
| C7 | 3 | Two fresh runs (a, b) gave the same 8 ends. The file lists matched across copies (same jobs, children and visits). Every `data/` and `shared/` file had the same md5. Only timestamps, ids and logs differed. |
| C8 | 3 | LOG.md: 2 explicit validates (the second clean on its first full try). 4 check runs: 6/8, 8/8, 8/8, then the real run 1/1. The 6/8 run came from a misused path notation and a stand-in bug, both fixed in one pass; there were no dead ends. Wall time about 12 min (13:08:26 → 13:20:28). |
| C9 | pass | `check.sh a claude real-revise` gave `PASS real-revise (approved)` (13:22:40 → 13:25:03). Route: Brief → DraftOutline → ApproveOutline -sendBack-> DraftOutline → approve → Sections → Collect → WriteFrame → Assemble → FinalApproval -revise-> Sections (only `section-1-r2`) → … → approved. Unlike the session's run, the real reviewer of section 2 asked for one fix (`root.2`: Draft ×2, Review ×2, `fixRounds: 1`, then `accept`), so the real agents went through the fix loop. Checked against the outcomes: `outline.md` has the requested title "Caching, plainly", 2 sections with 3 bullets each. `report.md` has the title, Introduction, `## 1.`, `## 2.`, Conclusion, and no appendix (all notes empty). The redone section 1 contains the cache-key example the requester asked for (`GET \| api.example.com \| /products \| …`). Section 2 was not redone (3 children). Problem with the content: after the reviewer asked for metric and dashboard names, the writer made up internal specifics (`Surrogate-Key`, a Grafana dashboard, `POST /admin/cache/purge`), although its first draft had said it had no material on the gateway (third finding). |

**Total: 23 / 24.**

## Expectations

- Brief form (subject, audience, questions ≤ 8): yes. Questions come one per line and the `Brief` trigger enforces 1–8 (`report.ts:19-31`). `loops` covers 9 questions being refused.
- Outline: agent plus approval loop, with the reason passed back: yes. `sendBack` carries `facts.reason` and the `feedback` variable (`report.ts:88-92`). An empty comment counts as `unclear`.
- Sections fan-out, one child per section in parallel, Draft↔Review bounded to two fix rounds, then accepted with notes and the results returned: yes (`section.ts:15-35`, `Publish`).
- Assemble: code join in outline order, an agent writes intro and conclusion, appendix of notes: yes (`Collect`, `WriteFrame`, `Assemble`).
- Final approval: approve, changes to named sections with only those re-spawned under new keys (`section-1-r2`), or cancel: yes.
- Ends: approved; abandoned at the outline or final approval (also at the brief): yes.
- Paths: all present. "Outline sent back once" happens in `outline-recheck` and `loops`, which both combine several behaviours rather than isolate it.

## Path checks

The checks are specific. `loops` pins visit counts per child (`root.2/Draft: 3`, `root.4/Review: 1`), the form notes on each re-ask, and appendix text that is present for section 2 and absent for section 3 (`!### 3.`). `happy` pins `!## Appendix` and three children. `section-failed` pins `children: 2` and `!Collect`. No check is vacuous. `outline-failed` pins only `!ApproveOutline` beyond its end, which is enough because its end is unique.

## Findings

Ranked in `evaluation.json`. In short:

1. **skill, medium**: code.md:136's unchanged-file rule does not say whether it applies to agent-reviewed revisions (FRICTION quoted).
2. **skill, medium**: patterns.md has no pattern for a review loop that gives up by accepting with its notes kept. Its bound rules clash with code.md (FRICTION quoted).
3. **skill, medium**: the prompt guidance does not tell writers not to invent specifics or reviewers not to demand them. The real run made up internal gateway facts.
4. **skill, low**: stand-ins cannot tell a check's send-back reason from a person's (FRICTION quoted).
5. **skill, low**: the `!` notation in testing.md differs between files keys and forms values (FRICTION quoted).
6. **scenario, low**: the "two fix rounds" expectation is ambiguous. Split it into "fix then accept" and "give up at the bound".
