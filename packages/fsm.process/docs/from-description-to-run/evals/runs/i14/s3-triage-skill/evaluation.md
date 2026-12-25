# Evaluation: i14 / s3-triage-skill

Evaluator: a fresh sub-agent. Everything below was rerun on copies with a frozen copy of the skill's scripts
(`scratchpad/eval-i14/s3-triage-skill/scripts`, `FSM_CLI` = the repository's `cli.mjs`): copies `a` and `b`
(all scripted paths, one after the other) and `c` (the real-agent path with `claude`).

| Id | Score | Evidence |
| --- | --- | --- |
| C1 | 3 | `validate`: `valid: Triage`, no warning (`a/logs/check/validate.txt`); `build`: `Triage 3a784f6d…` (`build.txt`). |
| C2 | 3 | 19/19 PASS on `a` and on `b`, no `AMBIGUOUS` line. Every expected end has a path: ready-for-agent with brief (`bug-ready-agent`, `override-brief`), ready-for-human (`pr-ready-human`, a PR), wontfix (`enh-implemented`, `enh-rejected`, `bug-rejected`), needs-info (`bug-needs-info`, which also is the resume of the reporter loop: prior notes on #14 parsed, `!Which export format` not re-asked). Every MAPPING loop has one: Pick asked-until-given (`attention-pick`, Pick visits 3), FlagMove reject → Direction (`unusual-move`), Draft check once/bound (`draft-once`, `draft-bound`), Grill `ask` round (`bug-ready-agent`). |
| C3 | 2 | MAPPING.md checked against every paragraph of the source (rows 1–20 plus "Sentences moved"): no omission found; the PR delta is a branch (Fetch `kind`, NeedVerify, Draft's PR wording, path `pr-ready-human`); the external-PR filter is tested (`attention-shown` `!#31`); the tracker and the disclaimer are modelled as fake CLI + `comment.md` and recorded in RESULT.md:55–65. One invention: the source says only "If not, tell the user to run `/setup-matt-pocock-skills`"; AskLabels (MAPPING.md:12) instead collects seven label strings and goes on (`mapped`), a capability the source does not give. Smaller readings (Reconfirm as a second decision form, Interpret ending `failed` on an unreadable request) are recorded in RESULT.md:67–85. The triage roles are the maintainer's choice in Direction/ConfirmPlan (a decision), all ending `applied` with `targetState`: fits expectations' first bullet, though its last bullet ("Ends: at least …") reads as four ends (see scenario finding). Cast: every role the source names is in `Cast` (MAPPING.md:109), the reporter as out of run. |
| C4 | 3 | People are `asks` (9 forms, all `addressee.roles: ["maintainer"]`); routing is code (11 decision leaves); agent work has prompts and stand-ins with `Write`/`Bash`/`Read` (Interpret only `read_data`, it writes no file); Grill talks to the maintainer through `ask` (stand-in `scripted/triage.ts` Grill uses `call.tools`). No per-item or simultaneous work in the source, so no children; no waits inside a run (the reporter's reply is a new run, MAPPING.md:37). |
| C5 | 2 | Descriptions are imperatives, outcomes checkable (e.g. Verify: "verify.md has a line 'Result: confirmed' …"). Events mostly name their sender ("The triager listed the queue.", "The maintainer declined to pick an item."). But the engine's `failed` carries domain wording in all seven agent states that route it, against SKILL.md:39 ("give `failed`/`timedOut` no domain wording"): process.fsm.json:394 `"failed": "The request names no known mode or lacks its item or target."` (a story failure folded into the engine event), :588, :730, :909, :1099, :1367. Draft's and Post's events name no sender (:1741 "The draft meets its kind's checks.", :1823 "The tracker holds every planned change."). The root's outcome is produced by the leaves (MAPPING.md:128 checked against every transition into `""`). |
| C6 | 3 | Every trigger reads only its `watch` keys (checked all 28 in `triggers/triage.ts`) and returns one event; the one loop without a person (Draft) is bounded (`draftTries`, `checkFailed` on the third, triggers/triage.ts:296–297) with an unchanged-file check (:293); handlers set values only; the only import is `@statewalker/fsm.process/triggers` (triggers/triage.ts:3). |
| C7 | 3 | The 19 trace files of `a` and `b` are identical once the home path is normalised (same end, steps, visits, vars, forms, files; no children in this process). |
| C8 | 3 | LOG.md: 4 direct validate runs, of which `01` is the step-2 run (P1 + A3 only, not counted) → 3; 5 check.sh runs (2 full scripted, 1 real path scripted, 2 real); ~23 min (LOG.md:33). No dead end: one trigger fix after the first real run (LOG.md:18). |
| C9 | pass | `check.sh c claude real-enh-implemented` → `PASS real-enh-implemented (applied)`, Interpret, Fetch, Assess, Draft (once), Post run by claude. Files read against the outcomes: `assessment.md` has the five sections, says where it looked, names `toCsv` in `src/export.js`, finds no resembling out-of-scope entry; `comment.md` line 1 is the disclaimer and points to `src/export.js`; the fake tracker's `log.jsonl` holds two label additions, the comment (disclaimer first) and the close; `git status` of the repo is empty (no `.out-of-scope/` write). Not run by a real agent: Grill, ListQueue, Verify; no agent loop was taken by the real agent. |

**Total: 22 / 24.**

## The path checks

Strong. Each path pins what makes it distinct: route segments with events and `!` absences (`!Verify` on
`enh-implemented`, `!Assess !Grill !Verify` on `override-brief`), visit counts on every loop, form texts on
re-asks (`pick#2: "#999 is not in the queue"`, `direction#2: "was not confirmed: Keep it with a human"`), the
`posted.*` label pairs per target, and the files of each comment kind (`## Triage Notes` with `@kim`,
`### Why this needs a human` + `ready for a human to merge`, the out-of-scope entry and its link). No
`AMBIGUOUS` line on either copy. Weak spots:

- On scripted paths `posted.*` is the Post stand-in's own computation from `tracker.json`
  (`scripted/triage.ts` Post), not what the fake tracker holds: the fake `fixtures/bin/tracker` is exercised
  only by the real path (which checks `fixtures/tracker/log.jsonl`, a good check). `post-locked`'s refusal
  is likewise simulated by the stand-in reading `tracker.server.locked`.
- `draft-once` checks the disclaimer and `posted.commented`, both true of every commenting path; it is kept
  distinct only by `visits.Draft: 2` and the route `Draft:redraft` (enough).
- Untested (listed in RESULT.md:79–80): the declines of AskConflict, Reconfirm, FlagMove, ConfirmPlan, the
  AskBrief decline, five of the six agent `failed` routes and every `timedOut`.

## Cast

`MAPPING.md` has a `Cast` section (MAPPING.md:107–116): roles `maintainer` (person), `triager` (agent),
`tracker` (service), `reporter` (out of run), with participants per state and initiators per event group
(forms: maintainer; agent events: triager; decisions and `failed`/`timedOut`: engine). The chart names roles
only (`roles` on the root: maintainer, triager, tracker; no person's name anywhere); every form's
`addressee.roles` is `maintainer`, the role whose answer ends the state. Event descriptions name the sender
for forms and most agent states, not for Draft and Post. The rule the session did not follow is the engine
one: `failed` carries domain wording in seven states, and Interpret's `failed` stands for a story outcome
(an unreadable request). The cast rules cost the session little: the Cast table is ten lines and LOG.md has
no `FRICTION:` line about it; the related friction is about `failed` (LOG.md:22).

## Findings

1. **skill, high**: `reference/code.md:136` and `:140` let a trigger "send `failed`" when an agent's output
   fails its check, while SKILL.md:39 says `failed` is a failure *of* the run with no domain wording and
   patterns.md:51 calls `failed` "the engine's agent failure". The session followed code.md and wrote check
   wording into seven `failed` descriptions (process.fsm.json:394, 588, 730, 909, 1099, 1367), and used
   `failed` for a story outcome (Interpret: "The request names no known mode"). LOG.md:22: "FRICTION: for an
   agent check, code.md allows "send the work back (bounded loop) or send `failed`" without saying when to
   prefer which". **Fix**: in code.md:136 say that a check that fails at once sends `failed` with the
   engine's fixed description (give it, e.g. "The agent's work failed its check.") and that a failure the
   source names, or a request the run cannot act on, is an event of its own; add "prefer the bounded loop
   when another try can do better, `failed` when it reads the same input" (the session's own reasoning).
2. **skill, medium**: SKILL.md:56 says step 2 is done "when `$FSM validate` reports only P1 errors", but the
   validator now also reports A3 (agent block without prompt) at that point, and chart.md:62's list lacks
   A3 and P11 (a handler reads a variable its state does not declare). LOG.md:8 "FRICTION: … the validator
   now also reports A3 … Treated A3 like P1"; LOG.md:11 "FRICTION: P11 … is not listed in chart.md's
   'Validator findings'". **Fix**: SKILL.md:56 "only P1 and A3 errors"; add A3 and P11 (with the fix:
   declare the variable in the state's `inputs`) to chart.md:62.
3. **skill, medium**: the stand-in API for agents that ask a person is undocumented: code.md's `Call` type has
   no `tools`, and nothing says how a stand-in answers through `ask`. LOG.md:21 "FRICTION: code.md's stand-in
   `Call` type has no `tools` … learned it from examples/processes/Triage/scripted/classify.ts". **Fix**: add
   `tools?: Tool[]` to the `Call` type in code.md's Stand-in section, with three lines showing
   `call.tools.find(t => t.name === "ask").run({ message, schema }, { signal })` and the path answer it takes.
4. **skill, low**: the real-agent coverage rule (check.sh: "real paths together pass through each one that
   changes an outside system") was met for the tracker but not for Grill, which edits `GLOSSARY.md`/ADRs in the
   repository (an outside system) and never ran with a real agent; and scripted stand-ins compute
   `posted` from `tracker.json` instead of calling the fake, so the fake is tested by one path only. **Fix**:
   testing.md: name every state that writes into a parameter's folder (`repo`) as outside-changing, and say
   stand-ins of outside effects call the fake they stand in front of (so its log can be checked on scripted
   paths).
5. **scenario, low**: expectations.md's first bullet asks for the triage roles as "the ends or the decisions",
   its last bullet for "Ends: at least ready-for-agent …, needs-info". The session chose decisions with one
   `applied` end, which the first bullet allows and the second seems not to. **Fix**: say "ends or values of
   one end, each with its own path".
