# Evaluation: fz4 / s3-triage-skill (Formalize export)

The evaluator reran everything on two fresh copies, `a` and `b`, in `/tmp/claude-0/s/095379950585/scratchpad/fzi/fz4/s3-triage-skill/eval/s3-triage-skill/`, with a frozen copy of the skill's scripts (`check.sh` as committed in eef84632, the version the run used). `FSM_CLI` was set. There is no `LOG.md`: this is a Formalize export. C8 is scored from `logs/metrics.json`, `logs/formalize-history.txt` and the run home (`scratchpad/fzi/fz4/s3-triage-skill/home/runs/ca353599…`, whose `jobs/agent.*.json` hold each agent call's tool events).

This is the first s3 run where the library uses the engine's declarative event tables (CEL): 47 table leaves, 86 rules, **no trigger code**; code is left only in 7 form handlers (122 lines), and the stand-ins are data (188 rows in `scripted/standins.json`, played by the fixed `lib/standins.ts`).

**Scores:** C1 3 · C2 3 · C3 3 · C4 3 · C5 3 · C6 3 · C7 3 · C8 3. **Total 24/24.** C9 is a **pass on both real paths**: `real-agent-brief` (8 real agent calls, 129 s) and the agent loop `real-grilling` (10 calls, 3 Grill rounds, 212 s). fz3 was 22/24 and its agent loop did not end.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `check.sh a`: `validate: ok; build: ok`; `a/logs/check/validate.txt` is the single line `valid: Triage`; build `Triage 88d5ec8e…`. |
| C2 | 3 | **68/68 PASS** on both copies (`a.out`, `b.out`, 3 min 16 s and 3 min 17 s), `MAPPING.md: ok`, no AMBIGUOUS line. The 3 `real-*` files are agent-only (check.sh skips them scripted). Expected ends: **ready-for-agent with brief** `agent-brief`, `grilled`, `override-with-brief`, `reporter-answered`, `pr-of-a-collaborator`, `sendback-triage` (and `override-without-brief` for the waived brief); **ready-for-human** `conflict-resolved`, `pick-unlisted-twice`, `unconfirmed-kept`, `sendback-human-brief`; **wontfix**, one per reason: `already-implemented`, `bug-rejected`, `enhancement-rejected`, `prior-rejection`, `grill-ends-in-rejection`; **needs-info** `grill-left-to-reporter`, `grill-same-question`, `reporter-same-question`, `reporter-second-round`, `unconfirmed-needs-info`. Loops: grilling (`grilled` Grill×3/AnswerRound×2, `grill-same-question` ×3), the reporter loop across runs (`reporter-*`, ResumeNotes), re-asked forms (`pick-unlisted-twice` PickItem×3, `conflict-resolved` ResolveConflict×3, `override-reason-missing-twice` ConfirmOverride×3), every agent `rounds` loop (17 `bound-*` to `checkFailed` at 3, 9 `sendback-*`). |
| C3 | 3 | MAPPING quotes every stage, decision, person and conflict of the source and maps it (`MAPPING.md:9-50`); chart and MAPPING agree (`check.sh`: `MAPPING.md: ok`). Roles are ends (`ReadyForAgent`…`NeedsTriage`, `Wontfix`) and decisions (`RouteOutcome`, `RouteWontfix`), not a copy of the label list. PR branch: the tracker config puts PRs in scope; `ListAttention`'s rule demands `[PR]` tags and external authors only, `ReadItem` a `## Diff`, `Verify` a command run for a PR; `pr-of-a-collaborator` triages a named collaborator PR. The disclaimer is in every posting state's rule (`trim(files[…]).startsWith(trim(params.disclaimer))`). Outside gaps are in RESULT.md ("Outside resources and fakes", `:195`; "Also untested … the real issue tracker", `:269`). Out-of-scope lines have their reason (`MAPPING.md:51`). `TellSetup`, `Redirect`, `ConfirmOverride`'s single confirmation rest on expert answers, so they are not inventions. |
| C4 | 3 | The maintainer's 7 steps are `asks`; every decision is a table (`CheckMapping`, `RouteRequest`, `CheckConflict`, `RouteOverride`, `CheckBrief`, `RouteStart`, `CheckNotes`, `CheckShape`, `CheckTransition`, `RouteOutcome`, `RouteWontfix`); 19 agent states each have a prompt, a stand-in row set and the tools they need (`Write` where they write a file; `Bash` for the tracker; `Skill` and `Edit` in `Grill`). No per-item or simultaneous work and no timed wait in the source; the reporter's reply lies between runs (MAPPING `:83`). The grilling skills are still unreachable by the real agent (C9; finding 3), which is the fixture's fault, not the primitive's. |
| C5 | 3 | Descriptions are imperatives ("Route on…", "Post the agent brief…"), outcomes are checkable facts, each composite's outcome is produced by its children (MAPPING Goals `:114-123`). Agent rules check evidence, not the claim: headings in the written file, every searched place named in `recommendation.md`, roles read back (`finalStateRoles == ["ready-for-agent"]`). fz3's lost point is fixed: a PR's `ReadItem` needs only a `## Diff` heading, so an empty diff is a value Verify reports, not a `checkFailed`. Every expert answer is honoured (list below). |
| C6 | 3 | No trigger code at all. `handlers/main/triage.ts` (141 lines, 122 code) only reads variables and run files and opens one form each; it imports nothing. Loops without a person are bounded by `rounds` (max 3, `checkFailed`), person loops are unbounded by design. The stand-in player imports only its JSON. |
| C7 | 3 | Both copies printed the same 68 lines. For every path the `instances/*` data trees are identical (`diff -rq -x log -x jobs -x snapshot.json -x blobs` empty) and so is every `world/` except `.server/origin-locked.git/config`, which holds the copy's absolute path (`url = …/a/.home/…` vs `…/b/.home/…`). One instance per path, no children. |
| C8 | 3 | `metrics.json`: wall 2314 s, expert 60 s, **machine 2254 s (37.6 min)**, **$11.29**, 18 agent calls, 2 rework calls, 1 question round (16 questions). The two reworks are format refusals of a question list (`formalize-history.txt:433` ListSystems, `:482` ListStates: "a question lacks id, about or question"). **Verify ran once** (237 s, $0.12, `CHECK_LIMIT=60`, verdict `verified`, `formalize-history.txt:313`). No send-back between Build stages, no hung path, one world. Not a dead end but duplicated work: Paths ran the full check itself in parallel shards (`agent.WritePaths.1.json`, text "The first full run passed 66 of 69 scripted paths…"), and Chart ran its own smoke runs with throwaway stand-ins (`agent.Chart.1.json`, "All 31 cases now end where they should"). |
| C9 | pass | **`check.sh a claude real-agent-brief`: `PASS real-agent-brief (readyForAgent)`**, 129 s, real agents Interpret, ReadItem, StartTriage, Gather, Recommend, Verify ×2, PostAgentBrief. The fake tracker's `log.jsonl`: show, label `status/triage`, show, comment, label `status/agent`+`type/bug`, show (read-back). `verification.md` reproduces #42 in a scratch clone with a table of commands and finds the 30-day loop (`src/schedule.js:6-18`); it also found February and `export` affected. `agent-brief.md` starts with the disclaimer, has 11 acceptance criteria and an out-of-scope list. **`check.sh b claude real-grilling` (agent loop): `PASS real-grilling (readyForAgent)`**, 212 s, Grill ×3: round 1 asked three questions with recommendations, round 2 recorded the maintainer's answers as decisions (`GLOSSARY.md` gained **Group**, new `docs/adr/0003-saved-groups.md`, both uncommitted as the expert asked), round 3 `shaped`. Two blemishes: every `Skill` call got `Unknown skill: grilling` / `Unknown skill: domain-modeling` (the prompt's fallback carried it, as in fz3); and **Verify was sent back once in both runs**, because the rule `files["verification.md"].contains(outputs.codePath)` is an exact match and the agent's first `codePath` (`src/cli.js:5 (single plant argument) -> …`) was worded differently in the file; the second call shortened it. |

## Path checks

- Every path pins what makes it distinct: a route with `!State` negatives where it matters (`bound-verify`: `!CheckShape`), `visits` on 54 of 71 paths (every loop), `forms` texts on the 11 paths whose form content matters, and `files` on 31. check.sh printed no AMBIGUOUS line.
- Weak checks: the `vars` check `itemNumber` on most `bound-*` paths and `directionState: ready-for-agent` beside an end `readyForAgent` repeat what the route shows; harmless beside the routes. `real-*` file checks are good: the fake tracker's state file (`"status/agent"`, `!"status/triage"`) and its log (`!"op":"create"`, `!"op":"close"`).
- 26 of 68 paths (17 `bound-*`, 9 `sendback-*`) exercise the engine's `rounds` mechanism one agent state at a time. They are correct, but they test the engine more than this library, and they cost Paths time (finding 2).
- `logs/coverage.json` is empty (`"paths": {}`, 86 pairs "untaken"). RESULT.md reports it honestly as a measurement gap (`RESULT.md:219`). This is fz4/s1's finding 1; the working tree's `Measure` already fails a run with an untraced passing path (`formalize.ts:674`, uncommitted).

## The tables: correct and readable?

**Correct.** Every rule I traced matches the source and the expert answers: `CheckTransition`'s usual set (from needs-triage, the same role, needs-info to needs-triage), `RouteStart`'s `markDue` (unlabeled, or needs-info with a reply), `RouteWontfix` (implemented, then bug, then enhancement), `CheckBrief`, and the posting rules' read-backs. The agent rules hold the agent to evidence in its files, and the `rounds` send-back messages say exactly what to fix (C9 shows a real agent fixing a send-back in one call).

**Readable, with two exceptions.**
- `ListAttention`'s two rules are one 749-character expression each, identical but for the first two conjuncts (`itemsListed`/`nothingListed`). Nobody can review that by eye. A shared check (a `constants` entry or a first rule that sends back on the shared condition) would halve it.
- The `unusual`-transition logic exists twice: in `CheckTransition`'s rule and again in the `ConfirmOverride` handler (`isUnusual`, `handlers/main/triage.ts:55-60`), in two different formulations. They agree today, but nothing keeps them so.

**Exact-match evidence checks are brittle for real agents**: `contains(outputs.codePath)`, `contains(i.line)`, `commandsRun.all(c, contains(c))`. The scripted stand-ins write exactly what the rule wants; a real agent paraphrases (C9's Verify send-back). `containsLoose` exists for this.

## Could the residue have been a table?

Yes, all of it, with commit eba767fa (form texts with `${}`, `defaults`), merged after this run. `logs/residue.json` gives the same reason for all 7 leaves: "The form shows the run's data". That is exactly what eba767fa added:

- **ConfirmTransition, Redirect**: I converted both in a scratch copy (`eval/.../t`): `${}` message (Redirect's includes `${files["verification.md"]}`), `defaults` `{ direction: vars.directionState, category: vars.directionCategory }`, handler removed. `validate` reported `valid: Triage`, and `transition-declined`, `unconfirmed-kept`, `redirect-declined` passed.
- **ResolveConflict, PickItem, ConfirmOverride** re-ask with the previous visit's reason (`ctx.previousReason`). `${}` has no access to it, so my converted `ResolveConflict` failed `conflict-resolved` ("nothing containing 'The item does not carry wontfix.'"). They can become tables if the re-ask rule `set`s a declared variable with the reason and the message shows `${vars.<x>}`, or if the engine exposes the reason (finding 1, engine part).
- **Direct**: the regex on `recommendation.md` is CEL's `matches`, the proposed default a ternary in `defaults`.
- **ConfirmOverride**: `announcedActions` and `isUnusual` become a ternary chain or a `constants` map in `${}`; the unusual flag could reuse `CheckTransition`'s expression and remove the duplicate.
- **AnswerRound**: `join(vars.openQuestions, "\n")` and `join(vars.decisions.map(d, d.question + " " + d.decision), "\n")`.

So the library could have had zero code lines (122 now). The working tree's `Chart.md:32` already says "A form showing the run's data words it with `${<cel>}` … Never a handler for that." (uncommitted).

## The stand-ins (188 rows): sound?

**Sound, and one world.** fz3's two-worlds fault is gone: Paths wrote both the fixtures and the stand-in rows. For each of the 29 items `ReadItem` reads, the row's `itemType`, `stateRoles`, `categoryRoles` and title agree with `fixtures/.server/items.json` through the label mapping (`status/triage` → needs-triage, `type/feature` → enhancement, #49's `status/waiting`+`status/agent` → the conflict). The `attempt: 1` rows that write a bad result for the `sendback-*` paths, and the `fail` rows for `failed` ends, are what those paths need.

**Weak spots:**
- **Catch-all rows** (13 states end with a row without `when`): generic results not tied to the item. `Verify`'s catch-all always confirms with `node src/cli.js next basil …` for any item; `Gather`'s always names the same files. They keep paths running when a path forgets an item-specific row, and so they can hide a routing mistake. Better: no catch-all for a state whose result decides a branch (Verify, Recommend, Gather), so a missing row fails loudly.
- **`Interpret` has 49 rows, one per request text** (`when: { request: … }`), and `Recommend` 23 keyed by `file:item.md` contents: the stand-ins script each path rather than model the agent. It works, and it is data, but it is a second copy of each path's intent.
- Stand-ins do not change the fake tracker; only real agents do. So a scripted path's `files` check on `fixtures/.server/state/*.json` would be vacuous; the scripted paths rightly check none, and only the `real-*` paths do.

## Expert answers: honoured or not

All 16 are honoured:

- `cast:who-is-grilled`: maintainer (`AnswerRound` is the maintainer's form; reporter questions go to `questionsForReporter`).
- `outside-tracker`: repository and config are parameters, the agent uses the tool the config names (every tracker prompt's first paragraph); missing mapping → `TellSetup`, no label guessed.
- `outside-guides`: `agentBriefGuide`/`outOfScopeGuide` parameters, skill folder first; missing → `guideMissing` end, nothing invented (`agent-guide-missing`, `rejection-guide-missing`).
- `outside-skills`: `Grill.md` uses the skills if present, else the text's own method (observed in C9).
- `outside-repo-writes`: only the `.out-of-scope/` entry is committed and pushed (`RecordRejection`: `committedFiles == [rejectionPath]`), named beforehand (`PUSH_NOTE` in the Direct/Redirect/AnswerRound forms); not pushed → `rejectionNotPushed`, no broken link; GLOSSARY/ADR edits uncommitted (`Grill.md` step 3, observed in C9).
- `outside-reply-label`: `RouteStart`/`StartTriage` move needs-info → needs-triage when triage resumes and a reply is seen; listing changes no label.
- `outside-new-issues`: "Never create an issue" in every posting prompt; `real-*` check `!"op":"create"`.
- `S2`: unlabeled straight to anything but needs-triage is unusual (`isUnusual`; in triage the unlabeled item is already needs-triage by `StartTriage`); in an override the flag is inside the one confirmation.
- `S3`: needs-triage as soon as triage starts, after the conflict check, not on an override.
- `S4`: verification only for ready-for-agent, ready-for-human, needs-info (`Direct` transitions).
- `S5`: `Redirect`.
- `S6`: `listRole` lists the items of the role asked for.
- `S7`: `rounds.max` 3; prompts check what already took effect before repeating.
- The three `gap:conflict` answers: recommend wontfix and close only on direction; `ReadyWithoutBrief`; one `ConfirmOverride`, then apply.

## Time and cost against fz3/s3

| | fz3/s3 | fz4/s3 | change |
| --- | --- | --- | --- |
| machine time | 4303 s (71.7 min) | **2254 s (37.6 min)** | −48 % |
| cost | $13.48 | **$11.29** | −16 % |
| agent calls / reworks | 20 / 3 | 18 / 2 | |
| Verify | 2 rounds, 2479 s, $0.56 | **1 round, 237 s, $0.12** | −2242 s |
| Code (WriteCode) | 643 s, $2.96 | **60 s, $0.58** | −583 s |
| Chart | 228 s, $1.67 | 577 s, $2.79 | +349 s (writes the tables, smoke-runs them) |
| Paths (WritePaths) | 2 calls, 709 s, $3.69 | 1 call, 804 s, $3.14 | +95 s (also writes 188 stand-in rows and runs the full check itself) |
| States (ListStates) | 317 s, $2.07 | 363 s, $2.26 | |
| result | 22/24, agent loop not ended | **24/24, both real paths pass** | |

The time went where fz3's findings 1 and 2 pointed: one world (no Paths round trip), no hung path (check.sh's early quit, `CHECK_LIMIT=60`), and Code reduced to the residue. Opus now holds $8.77 of $11.29 (78 %): Paths $3.14, Chart $2.79, ListStates $2.26. Paths and Chart are the next cuts.

## Findings

1. **skill (Formalize Chart/Code) and engine, high.** The whole residue (7 form handlers, 122 lines) is "the form shows the run's data", which eba767fa makes declarative; three of the forms also need the previous visit's reason, which `${}` cannot read. **Fix:** in `formalize/processes/Formalize/prompts/Chart.md` (the working tree's line 32 already forbids a handler for this) add: a re-asked form keeps its reason in a declared variable the re-ask rule `set`s, shown as `${vars.<x>}`; and in `formalize/processes/Formalize/handlers/main/formalize.ts` refuse a residue entry whose reason is that a form shows run data (send Chart back). In the engine, expose the previous visit's reason to `${}` and `defaults` (`state.reason`), and document it in `packages/fsm.process/docs/authoring.md` "Form states". Then Code is skipped and the library has no code.
2. **skill (Formalize Paths), medium, recurring.** Paths is the most expensive stage (804 s, $3.14) and still runs the full check itself, in parallel shards (fz3 finding 5), while Verify runs it next. Of its 68 paths, 26 are mechanical `bound-*`/`sendback-*` paths of the engine's `rounds`. **Fix:** in `formalize/processes/Paths/prompts/WritePaths.md`, run only `check.sh <copy> <path>` for the paths written or changed, never all; generate the `bound-*` and `sendback-*` paths (and their `attempt` stand-in rows) in Paths' handler (`formalize/processes/Paths/handlers/main/paths.ts`) from the chart's `rounds`, instead of having the agent write them. Also drop catch-all stand-in rows for states whose result picks a branch.
3. **skill (fixtures) and Chart rules, medium, recurring.** (a) The real `Grill` still gets `Unknown skill: grilling` / `domain-modeling` (fz2 finding 4, fz3 finding 3): `fixtures/repo/.claude/skills/` is not in the agent's skill path. **Fix:** have the stand-in harness or `fixtures/setup.sh` install the stubs where the agent's Skill tool looks, or name the stub's path in `Grill.md` for a `Read` fallback (`.claude/skills/fsm-process-from-description/reference/outside.md`, "skills the source names"). (b) Exact `contains` checks of an agent's own wording sent the real Verify back in both C9 runs. **Fix:** in `.claude/skills/fsm-process-from-description/reference/tables.md` and `Chart.md`, use `containsLoose` for any agent-written phrase checked in an agent-written file; keep `contains` for fixed literals (the disclaimer, a path).
4. **skill (Formalize Measure), low.** `logs/coverage.json` is empty (86 pairs listed untaken although all 68 paths pass). The working tree's `Measure` already fails such a run (`formalize.ts:674`, uncommitted): verify it in the next run.
5. **skill (Chart), low.** Readability: `ListAttention`'s two 749-character rules repeat one check, and `isUnusual` (handler) duplicates `CheckTransition`'s rule. **Fix:** in `Chart.md`, put a condition shared by several rules in one place (a first send-back rule, or a `constants` text), and never restate a decision's rule in a form text: show the decision's outcome (`vars.unusual`) instead.
