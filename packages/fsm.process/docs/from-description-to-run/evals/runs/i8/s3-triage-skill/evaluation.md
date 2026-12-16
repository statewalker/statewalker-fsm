# Evaluation — i8 / s3-triage-skill

Evaluator reruns (frozen scripts copy, `FSM_CLI=packages/fsm.process/scripts/cli.mjs`), all under
`/tmp/claude-0/s/095379950585/scratchpad/eval-i8/s3-triage-skill/`: copies `a`, `b` (scripted, one after the other), `c` (real agent).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 Valid and built | 3 | `a/logs/check/validate.txt`: `valid: Triage`, no `error`/`warning` lines; `check.sh` printed `validate: ok; build: ok` on a, b and c. |
| C2 Every path runs | 3 | `check.sh a` and `check.sh b`: 21/21 `PASS`, no `AMBIGUOUS`, no `NOT ENDED` (≈48 s). Every end in expectations.md is covered: readyForAgent (bug-agent, attention-pick, enh-grill, resume, draft-retry, override-brief, override-nobrief), readyForHuman (pr-human), wontfix (×3 whys + override-wontfix), needsInfo (needs-info); plus needsTriage, shown, listed, notConfigured, unchanged, failed. Loops: Draft retry (draft-retry, `visits Draft: 2`), Pick unusable repeated with the same answer (attention-pick, `Pick: 3`), Grill `ask` round (enh-grill); needs-info → reporter reply declared out of run and covered by `resume` (`priorNotes: answered`, `## Updated picture`). |
| C3 Fidelity | 2 | MAPPING.md has 29 stage rows covering every section of the source (roles, invocation, buckets incl. external-PR filter and `[PR]/[issue]` tags, gather with redundancy and prior rejection, conflict-before-anything, recommend, wait for direction, verify, grill with both skills, the five outcomes incl. three wontfix whys, quick override with unusual-transition flag and brief question, needs-info template, resume, disclaimer). Chart matches MAPPING.md (`process.fsm.json`). Deduction: "Verify the claim … Report what happened … insufficient detail (a strong needs-info signal)" — Verify runs after `Direction` (process.fsm.json:165,169) and `verify.md` is shown to no person, so the report cannot change the maintainer's choice; "flag transitions that look unusual" is applied only on overrides (RESULT.md says so). The added end `unchanged` and mode `ready`/`ListReady` are declared interpretations, not inventions. |
| C4 Right primitives | 3 | Maintainer decisions are forms (`AskLabels`, `Pick`, `AskConflict`, `Direction`, `AskBrief`, `Confirm`); grilling is an agent with `ask` + `Skill`; data decisions (`Labels`, `Route`, `Conflict`, `NeedVerify`, `NeedGrill`, `BriefWanted`, `ToDraft`) are triggers; agent states have prompts, scripted stand-ins and the tools their outputs need (`Write` on file writers, `Bash` on Verify/Post). No waits or parallel work in the source. The tracker is a fake folder parameter; the reporter's reply is out of run. |
| C5 Goals and events | 3 | Descriptions are imperatives ("Answer the maintainer's triage request", "Route on whether …"); outcomes name checkable files/variables (`context.md has ## Item …`); MAPPING.md "Goals" maps each part of the root and composite outcomes to the child producing it. Minor: a few `failed` events join two causes with "or" (Interpret, Gather). |
| C6 Code | 3 | `triggers/triage.ts`: every trigger reads only its `watch` keys (Draft watches an unused `var:kind`, harmless); one event per return; the only loop without a person (Draft) is bounded (`MAX_TRIES = 3`, `tries` reset in `ToDraft`/`Confirm`); handlers only open forms and compute `unusual` from variables (idempotent, no spawns); imports: only `@statewalker/fsm.process/triggers` (triggers) and the stand-in's own `./tracker.json`. |
| C7 Reproducible | 3 | Traces of copies a and b, with the copy's path replaced, are byte-identical for all 21 paths (`diff` per `logs/check/*.trace.json`: 21 same); no children in any path. |
| C8 Effort | 3 | LOG.md: 2 standalone validates (01 the expected P1-only step-2 run, 02 valid first time), 3 `check.sh` runs (19/21 because of a wrong ready count in two path files, then 21/21, then the real agent 1/1), ≈17 min wall time (10:10:32 → 10:27:24), no dead end. |
| C9 Real agent | pass | `check.sh c claude real-bug-agent` → `PASS real-bug-agent (readyForAgent)`, route Labels → Interpret → Route → TriageItem(Gather, Conflict, Recommend, Direction, NeedVerify, Verify, NeedGrill, ToDraft) → Draft → Post. Files read: `context.md` has all five sections and says where it looked; `recommendation.md` bug/ready-for-agent with "Already implemented? No."; `verify.md` "Outcome: confirmed", ran a scratch script (20 vs 18), names `src/invoice.js:9-12`; `comment.md` starts with the disclaimer and follows the fake AGENT-BRIEF.md; the fake tracker `items/41.json` now holds `type: bug`, `triage: ready-for-agent` and the comment; the fake repo is unchanged (`git status` empty, one commit). As in the session, the real Interpret wrote `item: 41` as a number. No agent loop was taken (Draft passed first time). |

Total C1–C8: **23 / 24**.

## Expectations

- Roles as ends/decisions, not a label list as states: met — ends are `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix`, `needsTriage`; the five states are enum values of `Direction`/`AskConflict`, not chart states.
- Agent work (categorise, verify, brief) and people (maintainer, reporter loop): met — `Recommend`, `Verify`, `Draft` agents; maintainer forms; reporter out of run with the `resume` path.
- Outside systems modelled, gap recorded: met — tracker as a `tracker` parameter with a fake (`fixtures/setup.sh` from `scripted/tracker.json`), comment with the disclaimer as `comment.md`, checked by Draft's trigger; RESULT.md records that scripted `Post` cannot change the fake.
- PR branch: met — `kind: pr` from Gather; Verify checks the diff; Draft's PR wording; pr-human path (`context.md` contains `Diff:`).
- Ends at least ready-for-agent (brief), ready-for-human, wontfix, needs-info: met.

## Path checks

Every path pins what makes it distinct (route steps with events, `!State` exclusions, `visits`, and `vars` such as `why`, `verification`, `wantBrief`, `unusual`, `status`); `check.sh` printed no `AMBIGUOUS`. Weak spots: the scripted `files` checks on agent outputs (`verify.md: "confirmed"`) check the stand-in's own text; `wontfix-rejected-bug`'s only file check (the disclaimer) every wontfix path passes, the distinguishing check is `vars.why`; `attention-pick`'s `visits Grill: 0` adds nothing. The tracker change is checked only on the real path (`fixtures/tracker/items/41.json`).

Untested and declared in RESULT.md: the Draft loop's bound (failed after 3 drafts), Direction decline, AskBrief decline.

## Findings

1. **skill, medium** — `reference/testing.md` contradicts itself: the stand-in should change the fake "through a file the run's fixtures copy holds" but "cannot read files outside the run" (FRICTION LOG.md:51: "a stand-in gets no path to the fixtures copy"). Fix: drop that branch; stand-ins write a file describing the change, scripted paths check it, one real-agent path checks `fixtures/<fake>`.
2. **skill, medium** — `reference/testing.md` "Paths to write" makes reaching a loop's bound optional, so an unattended loop's stop condition goes untested (FRICTION LOG.md:55: "the loop's bound is untested"). Fix: require a path reaching the bound of every loop with no person in it, checked with `visits`.
3. **skill, medium** — no pattern for an agent "reporting" to a person after that person decided: `verify.md`'s "insufficient (a strong needs-info signal)" reaches no one. Fix: `reference/patterns.md` "Report to the person": display the report in that person's next form, or add a confirm form after the agent with the earlier choice pre-filled.
4. **skill, low** — agent value types drift (real `item: 41` number vs. the prompt's digit string; FRICTION LOG.md:63). Fix: `reference/code.md` — triggers normalise agent values and assign the normalised value.
5. **skill, low** — decline rule in `reference/patterns.md` gives no answer when the source has no non-success end (FRICTION LOG.md:24). Fix: allow one `cancelled` end, or the source's "leave as is" state.
6. **skill, low** — `examples/processes/Triage` name clash with this source (FRICTION LOG.md:20). Fix: rename the example or label it a mechanics example in SKILL.md.
7. **scenario, low** — AGENT-BRIEF.md / OUT-OF-SCOPE.md are linked but not supplied, so each session invents them (FRICTION LOG.md:26). Fix: add them to the scenario folder or say inventing them is expected.
