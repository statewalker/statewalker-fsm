# Evaluation: i4 / s5-report-generation

Evaluator reruns used a frozen copy of the skill scripts (`$S/scripts`, with `FSM_CLI` set) on two fresh copies of the work folder (`$S/a`, `$S/b`) plus a third copy for the real-agent run (`$S/c`), where `$S=/tmp/claude-0/s/095379950585/scratchpad/eval-i4/s5-report-generation`.

## Scores

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `logs/check/validate.txt`: `valid: Report, Section`, with no warning lines. `build.txt` hashes both processes. Same result on copies a and b. |
| C2 Every path runs | 3 | `check.sh $S/a` gives 13/13 PASS and no AMBIGUOUS line, in 23.5 s. Every expected path is covered and ends as expected: happy (`approved`); outline sent back once (`outline-revise`); a section with fix rounds (`section-fix` has one fix, `section-limit` has fix, fix, limit); final changes to one section (`final-changes`, children 3, `redo [2]`); cancel at the outline (`outline-cancel`) and at the final approval (`final-cancel`). One shape is missing: two fixes and then accepted by the reviewer. It is not required. |
| C3 Fidelity | 3 | Every row of the source appears in MAPPING.md:7-24 and in the chart. Brief is a form. Outline is Propose (agent) plus Approve (form) with a revise loop, and the reason reaches the agent: the rerun's `outline.md` holds "Revised (round 1) for: Lead with the cost of a cache miss". Write spawns one `Section` per slot. Inside each, Draft and Check loop with at most two fixes, then `limit` publishes the notes. Assemble is Gather (code, outline order, appendix), Frame (agent: intro and conclusion) and Join. Final offers approve, changes or decline. Additions are disclosed in MAPPING.md "Ends" and "Decisions": declining the brief abandons, a failure ends `childFailed`/`failed`, and Brief and Final have `unusable` re-asks. These are reasonable and invent nothing in the domain. |
| C4 Right primitives | 2 | People are `asks`. Decisions are made in triggers. Sections are spawned children whose results go to the parent through shared data (`Section/handlers/main/section.ts`, `Report/handlers/main/report.ts` Gather). Agents have prompts, stand-ins and `Write`. A redone section gets a new spawn key: the rerun shows `section-2-r2` and `section-2-r3`. **Gap:** `Section/process.fsm.json:64-65` declares `fixes` and `keepNotes`, which the trigger owns, as outputs of the agent state `Check`. The real reviewer then sets them itself, and that broke the run in C9. |
| C5 Goals and events | 3 | Descriptions are imperatives ("Give the subject…", "Propose an outline…", "Approve the outline, or send it back…"). Outcomes are checkable facts on files and variables. Each composite outcome (Outline, Assemble, Report) is produced by its children (MAPPING.md "Goals"). The `fix` and `limit` events (Section:56-57) state the condition together with the fact, which is acceptable. |
| C6 Code | 3 | Each trigger reads only its `watch` keys. `Write` reads `job:<k>` under `job:*`. Each trigger returns one event. Handlers are idempotent: spawn keys are `section-<slot>-r<visit>`, `Publish` compares content before it writes, and Gather and Join are deterministic. The only loop without a person, Draft and Check, is bounded by `MAX_FIXES = 2`. The only import is `@statewalker/fsm-process.core/triggers`. Increments happen in trigger `assign` from the read value, never in handlers. Weakness: the Check trigger's guard `checkedRound !== fixes` depends on a variable the agent can also write (see C9). |
| C7 Reproducible | 3 | On copies a and b, the 13 traces (end, root steps, visits, children, every root and shared file, child instance steps) are identical, compared field by field: all `SAME`. |
| C8 Effort | 3 | LOG.md "Totals": 2 direct validates (the first was the expected P1-only run after step 2), 3 check.sh runs, about 9.5 min, no dead end. |
| C9 Real agent | **fail** | See below. |

Total C1-C8: **23 / 24**.

## C9: real agent

`check.sh $S/c claude section-limit` printed `FAIL section-limit (expected approved, got childFailed)`. The trace shows:

```
route: Report > Brief -briefed-> Outline > Propose -proposed-> Approve -outlined-> Write -childFailed-> (end)
root.1: Section > Draft -drafted-> Check -failed-> (end)
root.2: Section > Draft -drafted-> Check -accepted-> Publish -published-> (end)
```

The cause, from `inspect --history` (root.1 log):

```
write review.md … "variables":{"set":{"verdict":"fix","checkedRound":0,"fixes":1,"keepNotes":true}}
step 8 event failed facts {"check":"timeout","message":"Check timed out"}   (10 minutes later)
```

The real reviewer wrote a sound review (`review.md` gives 5 concrete fixes; copied to `$S/claude-evidence/`). It also set `fixes: 1` and `keepNotes: true` itself, because Check declares both as its outputs. Once the agent has set `fixes = 1` next to `checkedRound = 0`, the trigger's guard `checkedRound !== fixes` (Section/triggers/section.ts) never passes. No event fires, Check times out after 10m, the unrouted timeout fails the child, and the root ends `childFailed`.

The scripted stand-in returns only `verdict` and `checkedRound`, so the scripted runs cannot show this. The session's own real run (`section-fix`, logs/04-check-claude-section-fix.txt) happened not to set `fixes`. It ended `approved` by fix, fix, limit, which is a different route from the path. So this agent loop is non-deterministic under real agents.

Files against the outcomes (my run):
- `outline.md` meets its outcome: a title and two sections, each with three bullets that keep the question's words.
- Child 2's section and review meet theirs.
- No `report.md` was produced.

## Expectations

| Expectation | Met | Evidence |
| --- | --- | --- |
| Brief form (subject, audience, ≤ 8 questions) | yes | Report process.fsm.json `asks.brief`. The trigger enforces 1-8 questions. `brief-unusable` (9 questions) shows Brief visited twice. |
| Outline agent + approval loop, reason passed back | yes | `Approve` gives `revise` with `facts.reason`. The outline from the rerun holds the comment. |
| Sections: one child per section, in parallel; Draft and Review loop bounded to 2 fixes, then accepted with notes; results to the parent, notes kept | yes | children 2 per run. `section-limit` child: fix, fix, limit; `shared/notes/1.md` and the report's appendix hold the note. |
| Assemble: code join in outline order + agent intro/conclusion + appendix | yes | Gather / Frame / Join. `report.md` has the sections as `## 1.`, `## 2.`. |
| Final: approve / changes to named sections (only those respawned, new keys) / cancel | yes | `final-changes-same`: keys `section-1-r1, section-2-r1, section-2-r2, section-2-r3`. Only slot 2 is redone. |
| Ends approved, abandoned (outline or final) | yes | `outline-cancel` and `final-cancel` end `abandoned`. |
| Paths: happy, outline once, two fix rounds, final changes to one, cancel | yes | All 13 PASS. |

## The path checks themselves

What the checks pin well:
- Every looping state is pinned by root `visits`: Brief 2, Propose and Approve 2 or 3, Write and Final 2 or 3.
- Respawns are pinned by `children` (3 and 4) and `vars.redo`.
- The outline round is pinned by `vars.outlineRound`.
- Declines are pinned by `children: {Section: 0}` with `!Propose` or `!Write`.
- `section-limit` pins fix, fix, limit and the notes file.

Problems:

1. **Three negated steps are vacuous.**
   - `section-fix.json:8` has `!root.1/Check:limit` and `section-fix.json:10` has `!root.2/Check:fix`.
   - `final-unusable.json:7` has `!Final:changes`.
   - `trace.mjs` treats `!X` as "state X never entered" and compares the whole string `Check:limit` with state names. That never matches, so the check always passes.
   - Mutation test: a path with `["!root.1/Check:fix","!root.1/Check:limit","!Final:approved"]` passes on the `section-limit` trace, where all three happened (exit 0). By contrast `!root.1/Draft` is caught.
   - testing.md:21 documents this very form (`"!root.2/Review:fix"`), so the skill taught it.
2. **`approved` does not pin the children.** Its checks also pass on the `section-fix` trace (cross-check of every path against every trace: the only hit). The AMBIGUOUS pass misses this because `trace.mjs ambiguous` skips pairs whose root route (`describe`) is the same and ignores child instances. A `root.1/Check:accepted` right after the first Draft (or a child visit count) would tell them apart.
3. **`section-fix` does not pin "exactly one fix".** A run of fix, fix, accepted also passes. The only check that would fail it is the vacuous negation, and `visits` covers only the root. The `files` check (`Measured: 1.8x`, no notes) does tell it apart from `section-limit`.
4. **`outline-revise` checks the round but not that the reason reached the agent.** It checks `outline.md` contains "revision 1", not the comment text.
5. **`section-failed` does not pin which child failed or how.** `root.1/Draft:failed` is not checked.

## Findings

1. **skill, high.** code.md:73 says to "Declare each one [a variable assigned with the event] as an output of the state". On an agent state, that hands the trigger's loop counter (`fixes`) and flags (`keepNotes`) to the real agent as outputs to set. The agent set `fixes: 1`, the round stamp never matched, and the run timed out (C9 fail). patterns.md:32 adds to this ("count rounds in a variable the looping trigger assigns").
   - **Fix (code.md:73 and patterns.md:32):** on an agent state, do not list trigger-assigned variables among its outputs, or keep the counter on a code state. Never let a trigger's guard compare against a variable the agent may write. Say this in the "agent loop" pattern with a short example.
   - **Engine fix:** the validator should warn when an agent state's outputs include a variable its own trigger assigns, or the agent adapter should not offer trigger-assigned outputs to the agent.
2. **skill + engine, high.** testing.md:21 documents `"!root.2/Review:fix"`, but `trace.mjs` evaluates `!X:event` as "state named `X:event` never entered", which is always true. Three of this session's checks are vacuous because of it.
   - **Fix (scripts/trace.mjs `mismatches`):** support `!X:e` as "no step with event e left X", and reject any route item whose state is unknown.
   - **Fix (testing.md:21):** describe the negation semantics exactly.
3. **engine (scripts/trace.mjs), medium.** `ambiguous` skips pairs with the same root route and so ignores child instances. `approved`'s checks pass on `section-fix` unnoticed. Also, `visits` counts only root states, so a child loop's count cannot be pinned.
   - **Fix:** include child instance routes in `describe` for the ambiguity check, and let `visits` take `root.1/Check` keys. Then the skill can ask paths to pin a child loop's visits.
4. **skill, medium.** testing.md (real-agent step) should tell the session to also run its real agent through the loop's *bound* path, and that a passing real run on one path does not show the loop is robust. Session FRICTION: "the real run went to the loop's limit instead (end OK, route differs)". My rerun of `section-limit` failed outright.
5. **skill, low** (quoting session FRICTION):
   - "chart.md lists the leaf `timeout` key but never gives its value format". Fix: add `"timeout": "10m"` (parseDuration: 30s, 5m, 1h30m) to chart.md.
   - "the skill gives no shape for a *code* state's trigger". Fix: add the `var:<stamp> === state:visit` pattern for code states to code.md.
   - "rule 5 … silent about an unrouted `timedOut` in a child". Fix: SKILL.md rule 5 should say that an unrouted `timedOut` fails the child like `failed`. My C9 run confirms this.
6. **engine (scripts/check.sh), low.** `check.sh <work> claude <path>` overwrites `logs/check/summary.txt` from the full run (session FRICTION). Fix: write the summary of a named-path run to `summary-<agent>-<path>.txt`.
7. **scenario, low.** expectations.md "a section that needs two fix rounds (scripted reviewer rejects first)" is ambiguous between fix, fix, accepted and fix, fix, limit. Fix: name both, or say which one.
