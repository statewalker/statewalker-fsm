# Evaluation: i5 / s3-triage-skill

The evaluator reran everything on copies, using a frozen copy of the skill's scripts
(`scratchpad/eval-i5/s3-triage-skill/{scripts,a,b}`, `FSM_CLI` set to the repository's CLI). It trusted no claim in
`RESULT.md` that it did not reproduce.

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `logs/check/validate.txt` in copy b reads `valid: Triage` and nothing else. The build prints `Triage 3b0b4ec1…`. Both copies print `validate: ok; build: ok`. |
| C2 | 3 | `check.sh a` and `check.sh b` both print 23/23 PASS, with no AMBIGUOUS or VACUOUS lines and exit 0 (about 34 s each). Every expected end is covered: readyForAgent with a brief (`attention-pick-brief`, `grill-loop`, `override-brief`, `disclaimer-loop`), readyForHuman (`pr-human`), wontfix ×3 (implemented, bug, enhancement), and needsInfo (`bug-insufficient`, `grill-enough-notes`). The paths also cover shown, needsTriage, noMapping, cancelled (once per form) and failed. Both loops are covered: the grill loop (`grill-loop`, which repeats the same answer and ends on `Questions:4, Answer:3`) and the disclaimer loop (`disclaimer-loop`, `Draft:2`). |
| C3 | 2 | The chart is faithful to MAPPING.md. All 46 rows trace to quoted sentences, and the engine rows are marked `(engine)`. The PR branch is a variable (`kind`) with its own path (`pr-human`). The missing label mapping is an end (`noMapping`). The `Reconsider` form is a small invention, grounded in "Report what happened". **One omission:** the reporter is not a person in the chart. "`needs-info` returns to `needs-triage` once the reporter replies" (MAPPING.md:52) is mapped only to Assess's `unusual` judgment. The reporter's reply arrives only in a later run, through the "Prior triage" section (`resume-progress`). That is a defensible design, but neither MAPPING.md (Ends, Outside resources) nor RESULT.md (its 16 ambiguity decisions) records the reporter as outside the run. The expectations ask for "the reporter's answers (needs-info loop)". |
| C4 | 3 | The maintainer's steps are `asks` (Request, Pick, Direct, Reconsider, Answer, ConfirmOverride). Data decisions are triggers (Route, NeedVerify, NeedGrill, Outcome, CheckDraft). The 8 agent states have prompts, stand-ins and `Write`. The tracker is reached through a folder parameter with a fake, and Publish edits `issues/<n>.json`, which the real run confirmed. The grilling skills are named in the Questions prompt. Nothing needs spawned children. |
| C5 | 2 | Descriptions are imperatives, and most outcomes are checkable. For example, Assess's outcome names the sections of `context.md` and `recommendation.md`, and Apply's outcome reads "a comment that starts with the disclaimer; a wontfix is closed". Two pass-through outcomes say nothing checkable: `Decided` "The decision is final." and `NeedVerify` "Verification is chosen or skipped." The Goals in MAPPING.md give every composite's outcome to its children. |
| C6 | 3 | Every trigger in `triggers/triage.ts` reads only keys it watches. I checked each one, including the five keys read by `Outcome` and the two forms read by `ConfirmOverride`. The triggers return one event each. Counters are assigned from data (`tries + 1`, `round + 1`), and handlers do no increments. The agent-only loop is bounded (`MAX_DRAFTS = 3`, which sends `failed`, declared in CheckDraft's events). The only import is `@statewalker/fsm-process.core/triggers`. |
| C7 | 3 | Copies a and b give the same 23 ends. With the copy prefix replaced, all 23 `logs/check/*.trace.json` files are identical (route, visits, children, files). The fixtures directories match. `children: {}` on every path. |
| C8 | 3 | According to LOG.md, the session took 2 direct validates and 4 check.sh runs (one path count wrong, which `inspect` fixed, plus one rerun to pin `visits`) over about 15 minutes, with no dead end. |
| **Total** | **22 / 24** | |
| C9 | pass | `check.sh a claude real-grill-notes` prints `PASS real-grill-notes (needsInfo)`. Route: `Questions -asked-> Answer -answered-> Questions -asked-> Answer -enough->`, then `Outcome -notes-> … Publish -needsInfo->`. The real agents wrote: `recommendation.md` (`Category: enhancement / State: needs-info / Already implemented: no`, with reasoning); `comment.md`, which starts with the disclaimer, follows the Needs-info template exactly and asks @sam four specific questions; and `actions.md`. In the fake tracker, `issues/43.json` now has labels `['type: enhancement', 'status: needs info']`, stays open and has one comment. The repository shows `M GLOSSARY.md` and `?? docs/adr/0002-report-view-follows-os-colour-scheme.md`, so "updating GLOSSARY.md/ADRs inline" really happened. Round 2 did not re-ask the answered scope question. The run matches the outcomes. |

## Expectations

- **Triage roles as ends or decisions, not label states:** met. The ends are `readyForAgent`, `readyForHuman`, `needsInfo`, `wontfix` and `needsTriage`, sent by `Publish` from `finalState`. The labels appear only in form enums and in the tracker mapping.
- **Agent work (categorise, verify, brief) and people (maintainer, reporter):**
  - Agents: Assess, Verify and Draft, as expected.
  - Maintainer: present.
  - Reporter: **missing as a person**. See C3.
- **Outside systems modelled, the gap recorded:** met. Publish is an agent on the fake tracker folder. The disclaimer is checked in code (`CheckDraft`). The fakes are listed in RESULT.md under "Outside resources and their fakes".
- **PR branch:** met. `kind` = `pr`, PR-specific Verify and Draft instructions, external-PR filtering in Query, and the `pr-human` path.
- **Ends ready-for-agent (with brief), ready-for-human, wontfix, needs-info:** all present and passing.

## Path checks

- No AMBIGUOUS or VACUOUS lines. Every path pins its distinguishing inner states, for example `Verify:insufficient`, `Outcome:rejectEnhancement`, `CheckDraft:missing`, and `!Assess` on override paths. Every path also pins `visits` of the looping states.
- **Weakness:** no scripted path checks the tracker side of Apply's outcome. Publish's stand-in writes `actions.md` with `- closed`, labels and `- comment:`. Yet `wontfix-*` never checks `actions.md` for `- closed`, and `override-no-brief` / `conflict-role-only` never check `- comment: none`. A Publish that forgot to close a wontfix would still pass.
- `answer-declined`, `override-declined` and `request-declined` are minimal but distinct.

## Findings

1. **skill, high:** the session dropped a person who replies outside the run (the reporter) without recording it.
   - SKILL.md step 1 says "every outside resource", but nothing tells the author to list every *person* the source names. The skill also gives no pattern for a reply that comes later, in another session.
   - **Fix:**
     - In SKILL.md step 1, add: "list every person the source names; each gets an `asks` state, or a row marked `out of run` with the end the run stops at (the next run resumes from the tracker)".
     - In `reference/patterns.md`, add a pattern "a reply from someone outside the run": either an `asks` addressed to that role with an `after` timer, or an end plus resume-on-next-run, recorded in RESULT.md.
2. **skill, medium:** `visits` pinning is easy to miss, and check.sh does not catch it.
   - LOG.md: "FRICTION: testing.md: 'Pin `visits` of every looping state on every path' is easy to miss (it sits in the middle of the 'Tell paths apart' paragraph, and `check.sh` does not warn when it is missing)". The session spent an extra check.sh run on it.
   - LOG.md also notes `visits: { "X": 0 }` is undocumented.
   - **Fix:**
     - In `scripts/trace.mjs` `ambiguous`, print a `LOOSE` line for a path that lacks `visits` of a state that some path visits more than once.
     - Move the rule in `reference/testing.md` into its own bullet, showing `0` for states the path never enters.
3. **skill, medium:** stand-ins whose input exists only in the fake resorted to hacks.
   - LOG.md: "FRICTION: … whether the tracker's label mapping exists is only in the fake's `config.json`. Decided: the `Interpret` stand-in … treats a folder named `tracker-unmapped` as having no mapping". Also: "code.md is silent on how much of a 'careful agent's conclusion' a stand-in may hard-code. Decided: a table `ASSESS` keyed by issue number".
   - **Fix:** in `reference/testing.md` (stand-ins), state the sanctioned way:
     - The stand-in imports the JSON that `fixtures/setup.sh` builds the fake from. Give a variant its own JSON, named by a parameter the real agent also receives.
     - Judgments go in a table keyed by fixture id, next to that JSON.
     - Never decide from a path's spelling.
4. **skill, low:** `reference/chart.md` names the engine's `ask` tool and points to `examples/processes/Triage`, a toy whose name collides with this scenario. `reference/patterns.md` never says when to use `ask` and when to use an agent-and-form loop (LOG.md FRICTION). **Fix:** add one line to patterns.md: use an explicit agent ↔ form loop when the person must be able to end the loop or the rounds must be testable path by path; use `ask` for a single mid-turn clarification. Rename the example (for example `AskDemo`).
5. **skill, low:** SKILL.md rule 5 says to route `timedOut` but gives no default target, which LOG.md records as FRICTION. **Fix:** add "with no word in the source, route an agent's `timedOut` to the state that would follow a failed or empty attempt (the person's step of the loop, or the check that counts tries)".
6. **scenario, low:** "people: … the reporter's answers (needs-info loop)" in `expectations.md` does not say whether the reporter must answer inside the run or may answer across runs. **Fix:** state which is acceptable (an end plus resume is fine if recorded).
