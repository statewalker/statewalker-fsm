# Evaluation: s3-triage-skill, run n2 (Formalize3)

**Total 21 / 24. C9: pass.** Everything below was rerun on fresh copies of the work folder with a frozen copy of the scripts. Recompiling `model.json` with the compiler as it stands gives the same `processes/`, `paths/` and `MAPPING.md`.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `cli validate processes` and `validate --strict`: `valid: Triage`, no warning. `cli build` succeeds (`Triage 2d19abf7…`). `routes: ok (130 pairs)`, `cases: ok (45 table leaves, 30514 cases)`. |
| C2 | 3 | `check.sh` exits 0: 81 of 81 scripted paths PASS. All expected ends are covered: `forAgent` (with brief: `answer-replied-brief-wanted`), `forHuman`, `closed`, `askedReporter`, `inTriage`; so are the grilling loop (two rounds) and the reconsider loop. Gap: 13 of 130 pairs are on no path, among them `Find:prFound`, `SettleRoles:rolesSettled` and `Move:heldBack`. My own probes for these three (stand-ins changed in a copy) end as they should, so the gap is in the tests, not the chart. |
| C3 | 2 | Every section of the source has its place, and the departures are declared. One omission: "flag transitions that look unusual and ask before proceeding" holds only for the quick move (`Mode` sets `unusual`, `Confirm` shows it). On the triage route neither `Direct` nor `Redirect` reads `currentState` or `unusual`. Probe: a closed `wontfix` item directed to `ready-for-agent` at `Direct` ends `forAgent`; the form says it will be reopened, not that the move is unusual. RESULT.md lists this as open, but it is not in the departures. Smaller: a remark in the request ("move #42 to wontfix, we will not support Windows") is dropped by `Interpret`; GLOSSARY/ADR edits are listed only in `settled.md`, which is no output of the run. |
| C4 | 2 | People are `asks`, data decisions are tables, agents have scripted stand-ins and fitting tools, and the tracker is reached with `gh` and faked. No children are needed. Tiers fit (below). Lost point: the hierarchy after the assessment. The model has phases `Draft` and `Apply`; the compiler dissolved both, so the root has 25 direct states and the four drafting states, `Move` and `Close` see only the root as context (below). 14 `<State>Stopped` states only copy a reason. `DraftRejection` writes `.out-of-scope/` before `Close` looks at the item, so a held-back close leaves the record behind. |
| C5 | 3 | Descriptions are imperatives, outcomes are facts about named cells or files, and each event states one fact. Composite outcomes are produced by their leaves. Minor: on code states `goal` repeats `outcome`. |
| C6 | 3 | Rules are CEL tables, checked for purity and gaps by the `cases` layer. Agent loops are bounded (`rounds.max` 3; `Question` 50, declared as a departure). `Move`, `Close` and the drafts are told to look for what an earlier call did. The only TypeScript is the generated stand-in player. |
| C7 | 3 | Two fresh copies: identical `check.sh` output, and all 81 traces equal (ends, routes, visits, files, variables) once ids, times and folder names are removed. No path has children. |
| C8 | 2 | From `LOG.md`: 4 `Compile` (validate attempts), 3 `Check`, no dead end; 954 s machine time, $5.956, 11 agent calls, 2 question rounds. |
| C9 | pass | `check.sh <copy> claude real-as-given`: `PASS real-as-given (forAgent)` in 1 min 40 s, every agent state at its first visit. |

## Expectations

- Roles as ends or decisions, not label states: met (`forAgent`, `forHuman`, `askedReporter`, `inTriage`, `closed`).
- Agent work and people: met. The reporter's reply is a later run, as the expert answered (r1, i6).
- Outside system: met, with the disclaimer enforced by a check on `comment.md` (`startsWith`).
- PR branch: met in the chart (`Find:prFound`, `kind` read by later prompts), but no delivered path takes it.
- Ends: met.

## C4: agent states, tier and effort

| state | tier / effort | fits |
| --- | --- | --- |
| Interpret, Buckets, Ready, Find | small / low | yes: classify, list, look up |
| Gather, Recommend, Try | normal / medium | yes |
| Question | big / high | yes: grilling and domain modelling |
| DraftBrief, DraftNotes, DraftRejection, DraftClosing | normal / medium | yes: writing |
| Move, Close | small / low | acceptable: mechanical, though each also judges whether a new comment "changes the picture" |

No state has a vendor's `agent.model`.

"Where this state sits", `Question` (C9 run):

> - Process Triage — Take a maintainer's triage request to its outcome: a list, or an item in the state the maintainer directed. Expected outcome: […]
> - Inside Triage › Grill — Grill the request into shape, a round of questions at a time, where it needs it. Expected outcome: settled.md holds everything resolved.

The same section, `DraftNotes` (path `draft-notes-revised`), has the root line only. The dissolved `Draft` phase said: "Draft the comment the outcome calls for."

## C9: what the agents wrote

- `context.md`: item, code, glossary, ADR, prior rejections, and where an implementation was looked for (branches, log, tracker).
- `verification.md`: reproduced in temporary clones; `Verdict: confirmed`, `Code path: src/total.js`.
- `settled.md`: no round of questions needed, with the reason.
- `comment.md`: starts with the disclaimer; brief with current and desired behavior, interface, acceptance criteria, out of scope.
- `record`: labels `bug, ready-for-agent`, `needs-triage` removed, comment link, `State: open`.

Not run by a real agent: `Buckets`, `Ready`, `DraftNotes`, `DraftRejection`, `DraftClosing`, `Close`, and an answered round of grilling.

## The path checks

Each scripted path pins its full `route`, visits, form texts and final variables, and check.sh prints no `AMBIGUOUS` line. The file checks are weak: `comment.md` is checked only for the disclaimer, so a brief and triage notes pass alike, and other files only for their headings. The route tells the paths apart, not the content.

## What the model could not express

Declared departures:

- The reporter's reply does not itself move `needs-info` to `needs-triage` (the run starts only when invoked).
- An unlabeled item is not first labeled `needs-triage` (the owner wants no label changed without direction).
- Grilling has a ceiling of 50 calls, because a step's bound counts accepted and refused answers together. This one is a limit of the model language; the other two are choices.

Not declared: the unusual-move flag on the triage route. The model language can express it.

## Findings

There are no `FRICTION:` lines: this folder was not made by a session.

1. **skill (Formalize3), high: a path is lost when it strays twice.** In `formalize3/compiler/compile.ts`, `follow` marks a way as seen when it makes the stray route, before that route is known to run. `find-pr-found` strays at `CommentKind`; its replacement strays at `Placed`; the way then counts as seen and nothing is tried. `logs/compile.json` shows both drops. **Fix:** mark ways as seen only from paths `playAll` keeps. I tried this in a scratch copy: 85 paths instead of 81, with `find-pr-found-…` and `settle-roles-roles-settled-…` made (compiled and simulated, not run through `check.sh`). `Move:heldBack` stays uncovered.
2. **skill (Formalize3), high: phases dissolved by a cell count.** `prunePhases` in `formalize3/compiler/chart.ts` dissolves a phase whose contract is over twice its shared cells: `Triage/Draft … shares 2 cell(s) inside while 13 cross it`. Drafting steps read much by nature, so the agents lose their stage. **Fix:** keep a phase that has a `src`, a goal and at least two agent steps, and report the count as a note.
3. **skill (Formalize3), medium: a source rule applied on one route only.** **Fix:** in `formalize3/writer/GUIDE.md`, under "Rules the checks hold you to", add: a rule about an act (flag, confirm, limit) holds on every route to that act; compute it at each form that decides it.
4. **skill (Formalize3), medium: RESULT.md lists repaired findings as open.** It says neither `Confirm` nor `Move` mentions reopening, and that `DraftNotes` does not read `recommendation.md`; the delivered prompts do both. **Fix:** check open findings against the final model, or mark them "as of round 1", in `formalize3/compiler/review.ts` or where the report is written.
5. **skill (Formalize3), medium: stand-ins ignore what was directed.** `Move`'s sample always says `appliedCategory: bug`, so the recovered PR path (an enhancement) ends `workStopped`. **Fix:** let an outcome's `example` refer to a cell (`"appliedCategory": "${vars.agreedCategory}"`) in `formalize3/model.schema.json` and `compiler/simulate.ts`.
6. **skill (Formalize3), low: one `<State>Stopped` state per agent state.** 14 of 45 leaves. **Fix:** in `formalize3/compiler/chart.ts`, let the failing state's rule set `stopped` and route to `Tell` directly, if the engine allows a `set` there.

## Top three changes to Formalize3

1. `formalize3/compiler/compile.ts`: mark a way as seen only once a kept path takes it (finding 1).
2. `formalize3/compiler/chart.ts`: keep sourced phases with several agent steps (finding 2). This would have raised C4.
3. `formalize3/writer/GUIDE.md`: a rule about an act holds on every route to it (finding 3). This would have raised C3.
